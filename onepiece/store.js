import { reactive } from 'vue';

import {
  watchAuth,
  signInWithGoogle,
  signOutUser,
  readDoc,
  writeDoc,
  getUsername,
  getProfile,
  saveProfile,
  createOrders,
  listOrders,
  setOrderStatus,
} from 'data/firebase.js';
import { loadLocal, saveLocal, hasPending, setPending } from 'data/storage.js';
import { COLLECTION_DOC, emptyCollection, sanitizeCollection, toEntry } from 'data/collection.js';
import { SALE_DOC, emptySale, sanitizeSale, toItem } from 'data/sale.js';
import { CART_DOC, emptyCart, sanitizeCart } from 'data/cart.js';
import { buildOrder } from 'data/orders.js';
import { sanitizeProfile } from 'data/profile.js';
import { loadPublicDoc, forgetUser } from 'data/public.js';
import { migrateLegacy } from 'data/migrate.js';

const SILENT_AUTH_ERRORS = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];
const AUTH_ERRORS = {
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.',
  'auth/unauthorized-domain': 'This domain is not authorized in the Firebase console yet.',
  'auth/network-request-failed': 'Could not reach Google. Check your connection and try again.',
};

// ---------------------------------------------------------------------------
// Auth: anyone can sign in with Google and gets their own collection, sale list and cart.
// ---------------------------------------------------------------------------

export const authStore = reactive({
  user: null,
  status: 'checking', // '' | 'checking' | 'signing-in' | 'signing-out'
  error: '',

  get uid() {
    return this.user?.uid || null;
  },
  async init() {
    setTimeout(() => {
      if (this.status === 'checking') this.status = '';
    }, 10000);

    try {
      await watchAuth(async user => {
        this.user = user
          ? { uid: user.uid, email: user.email ?? '', displayName: user.displayName ?? '', photoURL: user.photoURL ?? '' }
          : null;
        if (user) {
          try {
            await migrateLegacy(user);
          } catch (error) {
            console.warn('[migrate] could not move the old data', error);
          }
        }
        bindUser(this.uid);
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
      }
    }
  },
  async signOut() {
    this.status = 'signing-out';
    try {
      await flushAll();
      await signOutUser();
    } catch {
      this.error = 'Could not sign out right now.';
    } finally {
      this.status = '';
    }
  },
});

// ---------------------------------------------------------------------------
// Synced docs of the signed-in user
//  - Firestore is the source of truth.
//  - localStorage keeps a copy per uid, for offline use and for edits not pushed yet.
// ---------------------------------------------------------------------------

const PUSH_DELAY = 1500;

// Shared load / save logic. `extra` adds the doc's own getters and methods.
function syncedDoc({ path, cacheKey, pendingKey }, empty, sanitize, extra) {
  let uid = null;
  let pushTimer = null;
  const cache = () => `${cacheKey}:${uid}`;
  const pending = () => `${pendingKey}:${uid}`;

  const base = {
    data: empty(),
    status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
    error: '',
    fromCache: false, // showing the local copy because Firestore could not be reached
    saveStatus: '', // '' | 'pending' | 'saving' | 'saved' | 'error' | 'denied'

    // switch to another user (or null when signed out)
    bind(nextUid) {
      if (nextUid === uid) return;
      clearTimeout(pushTimer);
      uid = nextUid;
      this.data = (uid && loadLocal(cache(), sanitize)) || empty();
      this.saveStatus = uid && hasPending(pending()) ? 'pending' : '';
      this.status = 'idle';
      this.error = '';
      this.fromCache = false;
      if (uid) this.load();
    },

    async load() {
      if (!uid) return;
      const loadingUid = uid;
      this.status = 'loading';
      try {
        const remote = await readDoc(path(loadingUid));
        if (loadingUid !== uid) return; // signed out / switched meanwhile
        if (hasPending(pending())) {
          this.flush(); // local edits made offline win
        } else {
          this.data = sanitize(remote);
          saveLocal(cache(), this.data);
        }
        this.fromCache = false;
        this.status = 'ready';
      } catch (error) {
        if (loadingUid !== uid) return;
        console.warn('[sync] could not load', path(loadingUid).join('/'), error);
        this.fromCache = true;
        this.status = 'ready'; // keep working with the local copy
      }
    },

    // call after every local change
    changed() {
      if (!uid) return;
      this.data.updatedAt = new Date().toISOString();
      saveLocal(cache(), this.data);
      setPending(pending(), true);
      this.saveStatus = 'pending';
      clearTimeout(pushTimer);
      pushTimer = setTimeout(() => this.flush(), PUSH_DELAY);
    },

    async flush() {
      clearTimeout(pushTimer);
      if (!uid || !hasPending(pending())) return;
      const pushingUid = uid;
      this.saveStatus = 'saving';
      try {
        await writeDoc(path(pushingUid), this.data);
        if (pushingUid !== uid) return;
        setPending(pending(), false);
        this.saveStatus = 'saved';
      } catch (error) {
        console.warn('[sync] push failed, will retry', error);
        this.saveStatus = error?.code === 'permission-denied' ? 'denied' : 'error';
      }
    },
  };

  // copy getters as getters (Object.assign would freeze them into values)
  Object.defineProperties(base, Object.getOwnPropertyDescriptors(extra));
  return reactive(base);
}

// my collection
export const collectionStore = syncedDoc(COLLECTION_DOC, emptyCollection, sanitizeCollection, {
  get cards() {
    return this.data.cards;
  },
  get sets() {
    return this.data.sets;
  },
  qty(id) {
    return this.data.cards[id]?.q || 0;
  },
  setQty(card, qty) {
    const q = Math.max(0, Math.min(999, Math.round(Number(qty) || 0)));
    const cards = { ...this.data.cards };
    if (q === 0) delete cards[card.id];
    else cards[card.id] = toEntry(card, q, cards[card.id]?.a);
    this.data = { ...this.data, cards };
    this.rememberSet(card.setId, card.setName);
    this.changed();
  },
  // Keeps set name + size in the doc, so the public page can show completion without the API.
  rememberSet(id, name, size) {
    if (!id) return;
    const current = this.data.sets[id];
    const next = { name: name || current?.name || id, size: size ?? current?.size ?? 0 };
    if (current && current.name === next.name && current.size === next.size) return;
    this.data = { ...this.data, sets: { ...this.data.sets, [id]: next } };
    this.changed();
  },
});

// my cards for sale
export const saleStore = syncedDoc(SALE_DOC, emptySale, sanitizeSale, {
  get items() {
    return this.data.items;
  },
  item(id) {
    return this.data.items[id] || null;
  },
  // values: { q, price, cond, note }; q = 0 removes the listing
  list(card, values) {
    const items = { ...this.data.items };
    const item = toItem(card, values, items[card.id]?.listedAt);
    if (item) items[card.id] = item;
    else delete items[card.id];
    this.data = { ...this.data, items };
    this.changed();
  },
  unlist(id) {
    if (!this.data.items[id]) return;
    const items = { ...this.data.items };
    delete items[id];
    this.data = { ...this.data, items };
    this.changed();
  },
  // sold copies leave the listing (order delivered)
  reduce(soldItems) {
    const items = { ...this.data.items };
    let touched = false;
    for (const { id, q } of soldItems) {
      if (!items[id]) continue;
      const left = items[id].q - q;
      if (left > 0) items[id] = { ...items[id], q: left };
      else delete items[id];
      touched = true;
    }
    if (!touched) return;
    this.data = { ...this.data, items };
    this.changed();
  },
});

// my cart
export const cartStore = syncedDoc(CART_DOC, emptyCart, sanitizeCart, {
  get sellers() {
    return this.data.sellers;
  },
  get count() {
    return Object.values(this.data.sellers)
      .reduce((sum, seller) => sum + Object.values(seller.items).reduce((s, item) => s + item.q, 0), 0);
  },
  qtyOf(sellerUid, cardId) {
    return this.data.sellers[sellerUid]?.items[cardId]?.q || 0;
  },

  // seller: { uid, username, displayName }; card: sale card (fromItem) with `forSale` copies and `ask` price
  add(seller, card, q = 1) {
    const current = this.qtyOf(seller.uid, card.id);
    this.setQty(seller, card, current + q);
  },
  setQty(seller, card, qty) {
    const max = card.forSale ?? 999;
    const q = Math.max(0, Math.min(max, Math.round(Number(qty) || 0)));
    const sellers = { ...this.data.sellers };
    const entry = sellers[seller.uid]
      ? { ...sellers[seller.uid], items: { ...sellers[seller.uid].items } }
      : { username: seller.username, displayName: seller.displayName || '', items: {} };
    if (q) {
      entry.items[card.id] = {
        q,
        price: card.ask ?? card.price ?? null,
        name: card.name,
        code: card.code || card.id,
        rarity: card.rarity || '',
        addedAt: entry.items[card.id]?.addedAt || new Date().toISOString(),
      };
    } else {
      delete entry.items[card.id];
    }
    if (Object.keys(entry.items).length) sellers[seller.uid] = entry;
    else delete sellers[seller.uid];
    this.data = { ...this.data, sellers };
    this.changed();
  },
  removeSeller(sellerUid) {
    const sellers = { ...this.data.sellers };
    delete sellers[sellerUid];
    this.data = { ...this.data, sellers };
    this.changed();
  },

  // Checks every seller against their current sale list, then places one order per seller.
  // Sellers with problems (sold out, fewer copies, new price) are fixed in the cart and
  // NOT ordered, so the buyer can review them first.
  // -> { placed: [sellerUid], problems: { [sellerUid]: [message] } }
  async checkout(sellerUids = Object.keys(this.data.sellers)) {
    const buyer = {
      uid: authStore.uid,
      username: profileStore.profile?.username || '',
      displayName: profileStore.profile?.displayName || authStore.user?.displayName || '',
    };
    const problems = {};
    const orders = [];
    const sellers = { ...this.data.sellers };

    for (const sellerUid of sellerUids) {
      const seller = sellers[sellerUid];
      if (!seller) continue;
      const sale = sanitizeSale(await loadPublicDoc(sellerUid, 'sale'));
      const messages = [];
      const items = { ...seller.items };

      for (const [id, item] of Object.entries(items)) {
        const listed = sale.items[id];
        if (!listed) {
          messages.push(`${item.name} is no longer for sale (removed from the cart).`);
          delete items[id];
          continue;
        }
        if (item.q > listed.q) {
          messages.push(`${item.name}: only ${listed.q} left (quantity updated).`);
          items[id] = { ...items[id], q: listed.q };
        }
        if ((listed.price ?? null) !== (item.price ?? null)) {
          messages.push(`${item.name}: the price changed (updated).`);
          items[id] = { ...items[id], price: listed.price ?? null };
        }
      }

      if (messages.length) {
        problems[sellerUid] = messages;
        if (Object.keys(items).length) sellers[sellerUid] = { ...seller, items };
        else delete sellers[sellerUid];
        continue;
      }
      const list = Object.entries(items).map(([id, item]) => ({ id, ...item }));
      orders.push(buildOrder(buyer, { uid: sellerUid, username: seller.username, displayName: seller.displayName }, list));
    }

    if (orders.length) {
      await createOrders(orders);
      orders.forEach(order => delete sellers[order.sellerUid]);
      ordersStore.load();
    }
    this.data = { ...this.data, sellers };
    this.changed();
    return { placed: orders.map(order => order.sellerUid), problems };
  },
});

const STORES = [collectionStore, saleStore, cartStore];
const flushAll = () => Promise.all(STORES.map(store => store.flush()));

// worst save status of all docs, for the header
const SAVE_ORDER = ['denied', 'error', 'saving', 'pending', 'saved', ''];
export const saveStatus = () =>
  SAVE_ORDER.find(status => STORES.some(store => store.saveStatus === status)) ?? '';

// ---------------------------------------------------------------------------
// Profile (username + display name)
// ---------------------------------------------------------------------------

export const profileStore = reactive({
  profile: null, // { username, displayName } or null when not set yet
  status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'

  async load() {
    const uid = authStore.uid;
    if (!uid) {
      this.profile = null;
      this.status = 'idle';
      return;
    }
    this.status = 'loading';
    try {
      const profile = sanitizeProfile(await getProfile(uid));
      if (authStore.uid !== uid) return;
      this.profile = profile;
      this.status = 'ready';
    } catch (error) {
      console.warn('[profile] could not load', error);
      this.status = 'error';
    }
  },

  // true when nobody else has the username
  async isAvailable(username) {
    const owner = await getUsername(username);
    return !owner || owner === authStore.uid;
  },

  async save({ username, displayName }) {
    const uid = authStore.uid;
    if (!uid) throw new Error('Not signed in');
    const old = this.profile?.username || '';
    await saveProfile(uid, { username, displayName }, old);
    if (old) forgetUser(old);
    forgetUser(username);
    this.profile = { username, displayName };
  },
});

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export const ordersStore = reactive({
  received: [], // I'm the seller
  placed: [], // I'm the buyer
  status: 'idle',
  error: '',

  get pendingReceived() {
    return this.received.filter(order => order.status === 'pending').length;
  },
  async load() {
    const uid = authStore.uid;
    if (!uid) {
      this.received = [];
      this.placed = [];
      this.status = 'idle';
      return;
    }
    this.status = 'loading';
    this.error = '';
    try {
      const [received, placed] = await Promise.all([listOrders('sellerUid', uid), listOrders('buyerUid', uid)]);
      if (authStore.uid !== uid) return;
      this.received = received;
      this.placed = placed;
      this.status = 'ready';
    } catch (error) {
      console.warn('[orders] could not load', error);
      this.error = error?.code === 'permission-denied'
        ? 'Firestore refused to list the orders (check the rules).'
        : 'Could not load the orders. Are you offline?';
      this.status = 'error';
    }
  },
  async setStatus(order, status) {
    await setOrderStatus(order.id, status);
    const update = list => list.map(item => (item.id === order.id ? { ...item, status, updatedAt: new Date() } : item));
    this.received = update(this.received);
    this.placed = update(this.placed);
    // delivered: those copies are no longer for sale
    if (status === 'completed' && order.sellerUid === authStore.uid) saleStore.reduce(order.items);
  },
});

// ---------------------------------------------------------------------------

function bindUser(uid) {
  STORES.forEach(store => store.bind(uid));
  profileStore.load();
  ordersStore.load();
}

window.addEventListener('online', flushAll);
window.addEventListener('beforeunload', event => {
  if (authStore.uid && STORES.some(store => store.saveStatus === 'pending' || store.saveStatus === 'saving')) {
    event.preventDefault();
  }
});

authStore.init();
