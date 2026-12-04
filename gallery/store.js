import { reactive, watch } from 'vue';

import {
  watchAuth, signInWithGoogle, signOutUser,
  createOrder, watchMyOrders, watchAllOrders, setOrderStatus,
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

  async placeOrder({ name, contact, note }) {
    const user = authStore.user;
    const lines = cartStore.lines;
    if (!user || !lines.length) return null;
    this.saving = true;
    this.error = '';
    try {
      const id = await createOrder({
        buyerUid: user.uid,
        buyerEmail: user.email,
        buyerName: clip(name, 80) || user.displayName || '',
        contact: clip(contact, 120),
        note: clip(note, 500),
        items: lines.map(({ id, title, show, qty }) => ({ id, title, show, qty })),
        totalItems: lines.reduce((sum, line) => sum + line.qty, 0),
      });
      cartStore.clear();
      return id;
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

  async setStatus(id, status) {
    if (!ORDER_STATUSES.includes(status)) return false;
    try {
      await setOrderStatus(id, status);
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

// the signed-in customer's orders follow the session
watch(() => authStore.user?.uid, uid => {
  ordersStore.watchMine(uid);
  if (!authStore.isOwner) ordersStore.stopAll();
});
