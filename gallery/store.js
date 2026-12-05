import { reactive, watch } from 'vue';

import {
  watchAuth, signInWithGoogle, signOutUser,
  placeOrder, watchMyOrders, watchAllOrders, setOrderStatus,
  sendMessage, watchChat, watchChats, watchMessages, loadOlderMessages, CHAT_LIMITS,
} from 'data/firebase.js';
import { isOwner } from 'data/admin.js';
import { byId, parseSelection, formatSelection } from 'data/scenes.js';

export const SHARE_BASE_URL = 'https://www.fromprototype.com/gallery/#/';

// ---------------------------------------------------------------------------
// Toasts
// ---------------------------------------------------------------------------

export const toastStore = reactive({
  current: null, // { title, message, error }
  timer: null,
  show(title, message, error = false) {
    clearTimeout(this.timer);
    this.current = { title, message, error };
    this.timer = setTimeout(() => { this.current = null; }, error ? 6000 : 3000);
  },
  close() {
    clearTimeout(this.timer);
    this.current = null;
  },
});

// ---------------------------------------------------------------------------
// Auth: only needed to place an order (and for the owner, to manage them).
// ---------------------------------------------------------------------------

const SILENT_AUTH_ERRORS = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];
const AUTH_ERRORS = {
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.',
  'auth/unauthorized-domain': 'This domain is not authorized in the Firebase console yet.',
  'auth/network-request-failed': 'Could not reach Google. Check your connection and try again.',
  'app/not-configured': 'Ordering is not available yet. Please try again later.',
};

export const authStore = reactive({
  user: null,
  status: 'checking', // '' | 'checking' | 'signing-in' | 'signing-out'
  error: '',

  get isOwner() {
    return isOwner(this.user);
  },
  async init() {
    setTimeout(() => {
      if (this.status === 'checking') this.status = '';
    }, 10000);
    try {
      await watchAuth(user => {
        this.user = user
          ? { uid: user.uid, email: user.email ?? '', emailVerified: !!user.emailVerified, displayName: user.displayName ?? '', photoURL: user.photoURL ?? '' }
          : null;
        this.status = '';
      });
    } catch (error) {
      console.warn('[auth] Firebase unavailable (offline?)', error);
      this.status = '';
    }
  },
  async signIn() {
    this.error = '';
    this.status = 'signing-in';
    try {
      await signInWithGoogle(); // watchAuth clears the status
    } catch (error) {
      this.status = '';
      if (!SILENT_AUTH_ERRORS.includes(error?.code)) {
        this.error = AUTH_ERRORS[error?.code] || 'Could not sign in right now. Are you offline?';
        toastStore.show('Sign-in failed', this.error, true);
      }
    }
  },
  async signOut() {
    this.status = 'signing-out';
    try {
      await signOutUser();
    } finally {
      this.status = '';
    }
  },
});

// ---------------------------------------------------------------------------
// Cart: { sceneId: qty }, kept in localStorage
// ---------------------------------------------------------------------------

const CART_KEY = 'datsin-cart-v1';
const MAX_QTY = 99;

const readCart = () => {
  try {
    return parseSelection(formatSelection(JSON.parse(localStorage.getItem(CART_KEY)) || {}));
  } catch {
    return {};
  }
};

export const cartStore = reactive({
  items: readCart(),

  qty(id) {
    return this.items[id] || 0;
  },
  setQty(id, qty) {
    if (!byId[id]) return;
    const next = { ...this.items };
    const n = Math.max(0, Math.min(MAX_QTY, Math.floor(qty)));
    if (n) next[id] = n;
    else delete next[id];
    this.items = next;
  },
  add(id) {
    this.setQty(id, this.qty(id) + 1);
  },
  remove(id) {
    this.setQty(id, this.qty(id) - 1);
  },
  removeAll(id) {
    this.setQty(id, 0);
  },
  clear() {
    this.items = {};
  },
  // merge a share link's selection; returns how many scenes were added
  merge(selection) {
    const next = { ...this.items };
    Object.entries(selection).forEach(([id, qty]) => {
      next[id] = Math.min(MAX_QTY, Math.max(next[id] || 0, qty));
    });
    const added = Object.keys(selection).length;
    this.items = next;
    return added;
  },

  get count() {
    return Object.values(this.items).reduce((sum, qty) => sum + qty, 0);
  },
  get lines() {
    return Object.entries(this.items)
      .filter(([id, qty]) => qty > 0 && byId[id])
      .map(([id, qty]) => ({ ...byId[id], qty }));
  },
  get shareUrl() {
    return SHARE_BASE_URL + formatSelection(this.items);
  },
});

watch(() => cartStore.items, items => {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch { /* private mode / full: not important */ }
});

// ---------------------------------------------------------------------------
// Chats: one per customer. The limits live in data/firebase.js (CHAT_LIMITS) and are
// enforced by /gallery/firestore.rules; the checks here only explain them in the UI.
// ---------------------------------------------------------------------------

const READ_KEY = 'datsin-chat-read-v1';
const COOLDOWN_MARGIN_MS = 1500; // the device clock may be a bit ahead of the server's

const readMarks = () => {
  try {
    return JSON.parse(localStorage.getItem(READ_KEY)) || {};
  } catch {
    return {};
  }
};

let unwatchMyChat = null;
let unwatchList = null;
let unwatchCurrent = null;
let unwatchMessages = null;
let ticker = null;

export const chatStore = reactive({
  mine: null,          // the signed-in customer's chat doc (null: no order yet)
  list: [],            // admin: latest chats
  listStatus: 'idle',  // 'idle' | 'loading' | 'ready' | 'error'
  readAt: readMarks(), // { uid: ms } last message seen, per chat

  // the chat open on screen
  openFor: '',         // uid
  role: 'buyer',       // who is writing: 'buyer' | 'admin'
  orderId: '',         // the order the chat was opened from (tagged on messages)
  current: null,       // its chat doc
  live: [],            // the last messages (listener)
  older: [],           // pages loaded with "load older"
  mayHaveOlder: false,
  loading: false,
  loadingOlder: false,
  sending: false,
  error: '',
  now: Date.now(),     // ticks while a chat is open (cooldown countdown)

  get messages() {
    const seen = new Set();
    return [...this.older, ...this.live].filter(m => !seen.has(m.id) && seen.add(m.id));
  },

  // --- the limits, as the rules see them --------------------------------
  isOpen(chat) {
    if (!chat) return false;
    if (chat.openOrders > 0) return true;
    return !!chat.closedAt && this.now < chat.closedAt.getTime() + CHAT_LIMITS.WINDOW_MS;
  },
  allowance(chat) {
    return (chat?.orderCount || 0) * CHAT_LIMITS.PER_ORDER;
  },
  remaining(chat) {
    return Math.max(0, this.allowance(chat) - (chat?.buyerMessages || 0));
  },
  cooldownLeft(chat) {
    const last = chat?.lastBuyerMessageAt?.getTime();
    if (!last) return 0;
    return Math.max(0, last + CHAT_LIMITS.COOLDOWN_MS + COOLDOWN_MARGIN_MS - this.now);
  },
  // why the customer can't write right now ('' = they can)
  blockedReason(chat) {
    if (!chat) return 'Place an order to start a chat.';
    if (!this.isOpen(chat)) return 'This chat is closed. Place a new order to reopen it.';
    if (!this.remaining(chat)) return 'You have used all your messages for now. A new order adds more.';
    const wait = this.cooldownLeft(chat);
    if (wait) return `You can send another message in ${Math.ceil(wait / 1000)}s.`;
    return '';
  },
  unread(chat, role) {
    if (!chat?.lastMessageAt || !chat.lastMessageFrom || chat.lastMessageFrom === role) return false;
    return chat.lastMessageAt.getTime() > (this.readAt[chat.id] || 0);
  },
  get unreadCount() {
    return this.list.filter(chat => this.unread(chat, 'admin')).length;
  },
  markRead(chat) {
    if (!chat?.lastMessageAt) return;
    const at = chat.lastMessageAt.getTime();
    if ((this.readAt[chat.id] || 0) >= at) return;
    this.readAt = { ...this.readAt, [chat.id]: at };
    try {
      localStorage.setItem(READ_KEY, JSON.stringify(this.readAt));
    } catch { /* not important */ }
  },

  // --- listeners ----------------------------------------------------------
  async watchMine(uid) {
    unwatchMyChat?.();
    unwatchMyChat = null;
    this.mine = null;
    if (!uid) return;
    try {
      unwatchMyChat = await watchChat(uid, chat => { this.mine = chat; }, error => {
        console.error('[chat] watch mine failed', error);
      });
    } catch (error) {
      console.error('[chat] watch mine failed', error);
    }
  },

  async watchList() {
    if (unwatchList) return;
    this.listStatus = 'loading';
    try {
      unwatchList = await watchChats(list => {
        this.list = list;
        this.listStatus = 'ready';
      }, error => {
        console.error('[chat] watch list failed', error);
        this.listStatus = 'error';
        unwatchList = null;
      });
    } catch (error) {
      console.error('[chat] watch list failed', error);
      this.listStatus = 'error';
    }
  },
  stopList() {
    unwatchList?.();
    unwatchList = null;
    this.list = [];
    this.listStatus = 'idle';
  },

  // Opens a chat on screen: the only time messages are read.
  async open(uid, role = 'buyer', orderId = '') {
    if (!uid) return;
    if (this.openFor !== uid) this.close();
    this.openFor = uid;
    this.role = role;
    this.orderId = orderId;
    if (unwatchMessages) return; // already listening
    this.loading = true;
    this.error = '';
    this.now = Date.now();
    clearInterval(ticker);
    ticker = setInterval(() => { this.now = Date.now(); }, 1000);
    try {
      unwatchCurrent = await watchChat(uid, chat => {
        this.current = chat;
        if (this.openFor === uid) this.markRead(chat);
      }, error => console.error('[chat] watch chat failed', error));
      unwatchMessages = await watchMessages(uid, (messages, mayHaveOlder) => {
        this.live = messages;
        if (!this.older.length) this.mayHaveOlder = mayHaveOlder;
        this.loading = false;
      }, error => {
        console.error('[chat] watch messages failed', error);
        this.error = 'Could not load the messages.';
        this.loading = false;
      });
    } catch (error) {
      console.error('[chat] open failed', error);
      this.error = 'Could not open the chat. Are you offline?';
      this.loading = false;
    }
  },

  close() {
    unwatchCurrent?.();
    unwatchMessages?.();
    unwatchCurrent = unwatchMessages = null;
    clearInterval(ticker);
    ticker = null;
    Object.assign(this, {
      openFor: '', orderId: '', current: null, live: [], older: [],
      mayHaveOlder: false, loading: false, loadingOlder: false, error: '',
    });
  },

  async loadOlder() {
    const first = this.messages[0];
    if (!this.openFor || !first?.createdAt || this.loadingOlder) return;
    this.loadingOlder = true;
    try {
      const { messages, mayHaveOlder } = await loadOlderMessages(this.openFor, first.createdAt);
      this.older = [...messages, ...this.older];
      this.mayHaveOlder = mayHaveOlder;
    } catch (error) {
      console.error('[chat] load older failed', error);
      toastStore.show('Not loaded', 'Could not load older messages.', true);
    } finally {
      this.loadingOlder = false;
    }
  },

  async send(rawText) {
    const text = String(rawText ?? '').trim().slice(0, CHAT_LIMITS.TEXT);
    if (!text || !this.openFor || this.sending) return false;
    if (this.role === 'buyer') {
      const reason = this.blockedReason(this.current);
      if (reason) {
        this.error = reason;
        return false;
      }
    }
    this.sending = true;
    this.error = '';
    try {
      await sendMessage(this.openFor, this.role, text, this.orderId);
      return true;
    } catch (error) {
      console.error('[chat] send failed', error);
      this.error = error?.code === 'permission-denied'
        ? 'Not sent: the chat is closed, or you are sending too fast.'
        : 'Not sent. Check your connection and try again.';
      return false;
    } finally {
      this.sending = false;
    }
  },
});

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export const ORDER_STATUSES = ['pending', 'accepted', 'printed', 'delivered', 'cancelled'];

const clip = (value, max) => String(value ?? '').trim().slice(0, max);

let unwatchMine = null;
let unwatchAll = null;

export const ordersStore = reactive({
  mine: [],
  mineStatus: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
  all: [],
  allStatus: 'idle',
  saving: false,
  error: '',

  // note: also the first chat message, when the chat can take it right now.
  // Returns { id, chatted } or null.
  async placeOrder({ name, contact, note }) {
    const user = authStore.user;
    const lines = cartStore.lines;
    if (!user || !lines.length) return null;
    this.saving = true;
    this.error = '';
    const message = clip(note, CHAT_LIMITS.TEXT);
    // this order adds 50 messages and reopens the chat; only the cooldown can block it
    const chat = chatStore.mine;
    const chatted = !!message && !chatStore.cooldownLeft(chat)
      && (chat?.buyerMessages || 0) < ((chat?.orderCount || 0) + 1) * CHAT_LIMITS.PER_ORDER;
    try {
      const id = await placeOrder({
        order: {
          buyerUid: user.uid,
          buyerEmail: user.email,
          buyerName: clip(name, 80) || clip(user.displayName, 80),
          contact: clip(contact, 120),
          note: message,
          items: lines.map(({ id, title, show, qty }) => ({ id, title, show, qty })),
          totalItems: lines.reduce((sum, line) => sum + line.qty, 0),
        },
        message: chatted ? message : '',
      });
      cartStore.clear();
      return { id, chatted };
    } catch (error) {
      console.error('[orders] create failed', error);
      this.error = error?.code === 'permission-denied'
        ? 'The order was rejected. Please sign in again and retry.'
        : 'Could not send the order. Check your connection and try again.';
      return null;
    } finally {
      this.saving = false;
    }
  },

  async watchMine(uid) {
    unwatchMine?.();
    unwatchMine = null;
    this.mine = [];
    if (!uid) {
      this.mineStatus = 'idle';
      return;
    }
    this.mineStatus = 'loading';
    try {
      unwatchMine = await watchMyOrders(uid, list => {
        this.mine = list;
        this.mineStatus = 'ready';
      }, error => {
        console.error('[orders] watch mine failed', error);
        this.mineStatus = 'error';
      });
    } catch (error) {
      console.error('[orders] watch mine failed', error);
      this.mineStatus = 'error';
    }
  },

  async watchAll() {
    if (unwatchAll) return;
    this.allStatus = 'loading';
    try {
      unwatchAll = await watchAllOrders(list => {
        this.all = list;
        this.allStatus = 'ready';
      }, error => {
        console.error('[orders] watch all failed', error);
        this.allStatus = 'error';
        unwatchAll = null;
      });
    } catch (error) {
      console.error('[orders] watch all failed', error);
      this.allStatus = 'error';
    }
  },
  stopAll() {
    unwatchAll?.();
    unwatchAll = null;
    this.all = [];
    this.allStatus = 'idle';
  },

  // order: the whole order (its buyer's chat counts the open orders)
  async setStatus(order, status) {
    if (!ORDER_STATUSES.includes(status)) return false;
    try {
      await setOrderStatus(order, status);
      return true;
    } catch (error) {
      console.error('[orders] status change failed', error);
      toastStore.show('Not saved', error?.code === 'permission-denied'
        ? 'You are not allowed to change this order.'
        : 'Could not update the order. Check your connection.', true);
      return false;
    }
  },
});

// the signed-in customer's orders and chat follow the session
watch(() => authStore.user?.uid, uid => {
  ordersStore.watchMine(uid);
  chatStore.watchMine(uid);
  chatStore.close();
  if (!authStore.isOwner) {
    ordersStore.stopAll();
    chatStore.stopList();
  }
});
