import { reactive, watch } from 'vue';

import {
  watchAuth,
  signInWithGoogle,
  signOutUser,
  readDocMeta,
  writeDoc,
  getUsername,
  getProfile,
  saveProfile,
  saveProfileTheme,
  saveProfileChatFrom,
  saveProfileVisibility,
  createOrders,
  watchOrders,
  setOrderStatus,
} from 'data/firebase.js';
import { loadLocal, saveLocal, hasPending, setPending, newId } from 'data/storage.js';
import {
  COLLECTION_DOC, emptyCollection, sanitizeCollection, toEntry, withGroups, qtyIn,
  makeGroup as makeCollectionGroup, NO_GROUP, DEFAULT_IMPORT_NAME,
} from 'data/collection.js';
import { SALE_DOC, emptySale, sanitizeSale, toItem, sanitizeItem, makeGroup, forMoney } from 'data/sale.js';
import { CART_DOC, emptyCart, sanitizeCart, offerOf, toPrice } from 'data/cart.js';
import { WANTED_DOC, emptyWanted, sanitizeWanted, makeList, newListId, toWantedItem } from 'data/wanted.js';
import { loadMarket } from 'data/market.js';
import { buildOrder, orderNotice } from 'data/orders.js';
import { notifyStore, setAttention } from 'data/notify.js';
import { socialStore } from 'data/social.js';

export { socialStore };
import { sanitizeProfile, isPrivate, defaultVisibility } from 'data/profile.js';
import { THEMES, THEME_KEYS, THEME_GROUPS } from 'data/themes.js';
import { loadPublicDoc, forgetUser } from 'data/public.js';
import { migrateLegacy } from 'data/migrate.js';
import { isAdmin } from 'data/admin.js';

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
  // the site owner (see data/admin.js)
  get isAdmin() {
    return isAdmin(this.user);
  },
  async init() {
    setTimeout(() => {
      if (this.status === 'checking') this.status = '';
    }, 10000);

    try {
      await watchAuth(async user => {
        this.user = user
          ? { uid: user.uid, email: user.email ?? '', emailVerified: !!user.emailVerified, displayName: user.displayName ?? '', photoURL: user.photoURL ?? '' }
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
// `onSaved` runs after every successful push.
// `privacy`: the profile section it belongs to (#/profile/:username can make it private).
function syncedDoc({ path, cacheKey, pendingKey, onSaved, privacy }, empty, sanitize, extra) {
  let uid = null;
  let pushTimer = null;
  const cache = () => `${cacheKey}:${uid}`;
  const pending = () => `${pendingKey}:${uid}`;
  let remoteKind = null; // the saved doc's kind (null: not saved yet)
  // 'private' when the owner made this section private; while the profile is loading, whatever
  // the saved doc says (so a private doc never turns public by accident)
  const kindFor = forUid => {
    const name = path(forUid).at(-1);
    if (!privacy) return name;
    const priv = profileStore.status === 'ready' ? isPrivate(profileStore.profile, privacy) : remoteKind === 'private';
    return priv ? 'private' : name;
  };

  const base = {
    privacy: privacy || null,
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
      remoteKind = null;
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
        const remote = await readDocMeta(path(loadingUid));
        if (loadingUid !== uid) return; // signed out / switched meanwhile
        remoteKind = remote.exists ? remote.kind || '' : null; // '': saved before the Market (no kind)
        if (hasPending(pending())) {
          this.flush(); // local edits made offline win
        } else {
          this.data = sanitize(remote.value);
          saveLocal(cache(), this.data);
          // docs saved before the Market existed (no `kind`), or a section made public / private
          this.ensureKind();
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
        const kind = kindFor(pushingUid);
        await writeDoc(path(pushingUid), this.data, kind);
        if (pushingUid !== uid) return;
        setPending(pending(), false);
        remoteKind = kind;
        this.saveStatus = 'saved';
        onSaved?.();
      } catch (error) {
        console.warn('[sync] push failed, will retry', error);
        this.saveStatus = error?.code === 'permission-denied' ? 'denied' : 'error';
      }
    },

    // the saved doc has the wrong kind (old doc, or the section was made public / private):
    // save it again as it is
    ensureKind() {
      if (!uid || remoteKind === null || remoteKind === kindFor(uid)) return;
      setPending(pending(), true);
      this.saveStatus = 'pending';
      this.flush();
    },
  };

  // copy getters as getters (Object.assign would freeze them into values)
  Object.defineProperties(base, Object.getOwnPropertyDescriptors(extra));
  return reactive(base);
}

const ADD_TO_KEY = 'optcg-add-to-group';
function readAddTo() {
  try {
    return localStorage.getItem(ADD_TO_KEY) || NO_GROUP;
  } catch {
    return NO_GROUP;
  }
}

// my collection
export const collectionStore = syncedDoc({ ...COLLECTION_DOC, privacy: 'collection' }, emptyCollection, sanitizeCollection, {
  get cards() {
    return this.data.cards;
  },
  get sets() {
    return this.data.sets;
  },
  qty(id) {
    return this.data.cards[id]?.q || 0;
  },
  // groupId (optional): added copies go to that group, removed ones leave it first.
  // NO_GROUP / none: added copies are in "No group", removed ones leave "No group" first.
  setQty(card, qty, groupId = NO_GROUP) {
    const q = Math.max(0, Math.min(999, Math.round(Number(qty) || 0)));
    const cards = { ...this.data.cards };
    const before = cards[card.id];
    if (q === 0) delete cards[card.id];
    else if (groupId !== NO_GROUP && this.groups[groupId]) {
      const g = { ...(before?.g || {}) };
      const delta = q - (before?.q || 0);
      if (delta > 0) g[groupId] = (g[groupId] || 0) + delta;
      else g[groupId] = (g[groupId] || 0) - Math.min(g[groupId] || 0, -delta);
      cards[card.id] = this.entryWith(card, q, before, g);
    } else cards[card.id] = this.entryWith(card, q, before);
    this.data = { ...this.data, cards };
    this.rememberSet(card.setId, card.setName);
    this.changed();
  },
  // n more copies of the card, in that group (Wanted → "Got it")
  addCopies(card, n, groupId = NO_GROUP) {
    const add = Math.max(0, Math.round(Number(n) || 0));
    if (add) this.setQty(card, this.qty(card.id) + add, groupId);
  },
  // "Adding to" group (Manage, Wanted → "Got it"), remembered on this device
  addTo: readAddTo(),
  get addToGroup() {
    return this.groups[this.addTo] ? this.addTo : NO_GROUP;
  },
  setAddTo(groupId) {
    this.addTo = groupId || NO_GROUP;
    try {
      localStorage.setItem(ADD_TO_KEY, this.addTo);
    } catch {
      // private mode: just for this visit
    }
  },
  // a fresh entry for the card that keeps its groups (fewer copies leave "No group" first)
  entryWith(card, q, before, g = before?.g) {
    return withGroups({ ...toEntry(card, q, before?.a), g }, this.groups);
  },

  // --- groups (folders). "No group" (NO_GROUP) is every copy not in a named group ---
  get groups() {
    return this.data.groups || {};
  },
  addGroup(name) {
    const id = newId();
    this.data = { ...this.data, groups: { ...this.groups, [id]: makeCollectionGroup(name) } };
    this.changed();
    return id;
  },
  renameGroup(id, name) {
    const group = this.groups[id];
    if (!group) return;
    const next = makeCollectionGroup(name, group.createdAt);
    if (next.name === group.name) return;
    this.data = { ...this.data, groups: { ...this.groups, [id]: next } };
    this.changed();
  },
  // its copies go back to "No group": no card is lost
  deleteGroup(id) {
    if (!this.groups[id]) return;
    const groups = { ...this.groups };
    delete groups[id];
    const cards = {};
    for (const [cardId, entry] of Object.entries(this.data.cards)) {
      if (!entry.g?.[id]) {
        cards[cardId] = entry;
        continue;
      }
      const g = { ...entry.g };
      delete g[id];
      cards[cardId] = withGroups({ ...entry, g }, groups);
    }
    this.data = { ...this.data, groups, cards };
    this.changed();
  },
  // n copies of a card from one group to another (group ids or NO_GROUP); returns how many moved
  moveCopies(cardId, from, to, n = Infinity) {
    const entry = this.data.cards[cardId];
    if (!entry || from === to) return 0;
    if ((from !== NO_GROUP && !this.groups[from]) || (to !== NO_GROUP && !this.groups[to])) return 0;
    const count = Math.min(qtyIn(entry, from), Math.max(0, Math.floor(n)));
    if (!count) return 0;
    const g = { ...(entry.g || {}) };
    if (from !== NO_GROUP) g[from] -= count;
    if (to !== NO_GROUP) g[to] = (g[to] || 0) + count;
    this.data = { ...this.data, cards: { ...this.data.cards, [cardId]: withGroups({ ...entry, g }, this.groups) } };
    this.changed();
    return count;
  },
  // items: [{ card, qty }] (full cards). Adds the copies, all in a new group. One save. Returns its id.
  importCards(items, groupName, sets = []) {
    const id = newId();
    const groups = { ...this.groups, [id]: makeCollectionGroup(groupName || DEFAULT_IMPORT_NAME) };
    const cards = { ...this.data.cards };
    for (const { card, qty } of items) {
      const add = Math.max(0, Math.round(Number(qty) || 0));
      if (!add) continue;
      const before = cards[card.id];
      const q = Math.min(999, (before?.q || 0) + add);
      const g = { ...(before?.g || {}), [id]: Math.min(q, add) };
      cards[card.id] = withGroups({ ...toEntry(card, q, before?.a), g }, groups);
    }
    this.data = { ...this.data, groups, cards };
    // set names (+ sizes when the importer knows them) for the set chips
    for (const set of sets) this.rememberSet(set.id, set.name, set.size);
    for (const { card } of items) this.rememberSet(card.setId, card.setName);
    this.changed();
    return id;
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
export const saleStore = syncedDoc({ ...SALE_DOC, privacy: 'sale', onSaved: () => marketStore.markStale() }, emptySale, sanitizeSale, {
  get items() {
    return this.data.items;
  },
  item(id) {
    return this.data.items[id] || null;
  },
  // values: { q, mode, price, cond, note, group }; q = 0 removes the listing
  list(card, values) {
    const items = { ...this.data.items };
    const item = toItem(card, values, items[card.id]?.listedAt);
    if (item) items[card.id] = item;
    else delete items[card.id];
    this.data = { ...this.data, items };
    this.changed();
  },
  unlist(id) {
    this.unlistMany([id]);
  },
  unlistMany(ids) {
    const items = { ...this.data.items };
    const gone = ids.filter(id => items[id]);
    if (!gone.length) return 0;
    for (const id of gone) delete items[id];
    this.data = { ...this.data, items };
    this.changed();
    return gone.length;
  },
  // bulk edit (Sale page selection): patch { mode?, group?, cond? } on many listings, one save.
  // Returns how many changed. Trade only drops the price (sanitizeItem).
  updateMany(ids, patch) {
    const items = { ...this.data.items };
    let changed = 0;
    for (const id of ids) {
      if (!items[id]) continue;
      const next = sanitizeItem({ ...items[id], ...patch }, this.groups);
      if (!next || JSON.stringify(next) === JSON.stringify(items[id])) continue;
      items[id] = next;
      changed++;
    }
    if (!changed) return 0;
    this.data = { ...this.data, items };
    this.changed();
    return changed;
  },
  // --- groups (optional, each has its own page #/sale/:username/:groupId + QR) ---
  get groups() {
    return this.data.groups || {};
  },
  addGroup(name, note) {
    const id = newId();
    this.data = { ...this.data, groups: { ...this.groups, [id]: makeGroup(name, note) } };
    this.changed();
    return id;
  },
  updateGroup(groupId, { name, note }) {
    const group = this.groups[groupId];
    if (!group) return;
    const next = makeGroup(name ?? group.name, note ?? group.note);
    this.data = { ...this.data, groups: { ...this.groups, [groupId]: { ...group, name: next.name, note: next.note } } };
    this.changed();
  },
  // the cards stay listed, just without a group
  removeGroup(groupId) {
    if (!this.groups[groupId]) return;
    const groups = { ...this.groups };
    delete groups[groupId];
    const items = Object.fromEntries(Object.entries(this.data.items)
      .map(([id, item]) => [id, item.group === groupId ? { ...item, group: '' } : item]));
    this.data = { ...this.data, groups, items };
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
      const mode = card.mode || 'sale';
      entry.items[card.id] = {
        q,
        mode,
        price: forMoney(mode) ? (card.ask ?? null) : null,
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
  // --- trade offer: my cards (from my collection) + cash for one seller ---
  giveQty(sellerUid, cardId) {
    return this.data.sellers[sellerUid]?.give?.[cardId]?.q || 0;
  },
  // card: my collection card (data/cards.js shape); q is capped at the copies I own
  setGive(sellerUid, card, qty) {
    const seller = this.data.sellers[sellerUid];
    if (!seller) return;
    const owned = collectionStore.qty(card.id);
    const q = Math.max(0, Math.min(owned, Math.round(Number(qty) || 0)));
    const give = { ...(seller.give || {}) };
    if (q) give[card.id] = { q, name: card.name, code: card.code || card.id, rarity: card.rarity || '' };
    else delete give[card.id];
    this.data = { ...this.data, sellers: { ...this.data.sellers, [sellerUid]: { ...seller, give } } };
    this.changed();
  },
  // '' = offer the subtotal of the priced cards
  setCash(sellerUid, value) {
    const seller = this.data.sellers[sellerUid];
    if (!seller) return;
    this.data = { ...this.data, sellers: { ...this.data.sellers, [sellerUid]: { ...seller, cash: toPrice(value) } } };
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
      const give = { ...(seller.give || {}) };

      for (const [id, item] of Object.entries(items)) {
        const listed = sale.items[id];
        if (!listed) {
          messages.push(`${item.name} is no longer listed (removed from the cart).`);
          delete items[id];
          continue;
        }
        if (item.q > listed.q) {
          messages.push(`${item.name}: only ${listed.q} left (quantity updated).`);
          items[id] = { ...items[id], q: listed.q };
        }
        if ((listed.mode || 'sale') !== item.mode) {
          messages.push(`${item.name}: now ${listed.mode === 'trade' ? 'trade only' : listed.mode === 'both' ? 'for sale or trade' : 'for sale only'} (updated).`);
          items[id] = { ...items[id], mode: listed.mode, price: listed.price ?? null };
        } else if ((listed.price ?? null) !== (item.price ?? null)) {
          messages.push(`${item.name}: the price changed (updated).`);
          items[id] = { ...items[id], price: listed.price ?? null };
        }
      }
      // the cards I offer must still be in my collection
      for (const [id, item] of Object.entries(give)) {
        const owned = collectionStore.qty(id);
        if (!owned) {
          messages.push(`${item.name} is no longer in your collection (removed from your offer).`);
          delete give[id];
        } else if (item.q > owned) {
          messages.push(`${item.name}: you only have ${owned} (offer updated).`);
          give[id] = { ...item, q: owned };
        }
      }

      const fixed = { ...seller, items, give };
      const offer = offerOf(fixed);
      if (Object.keys(items).length && offer.problem && !messages.length) messages.push(offer.problem);

      if (messages.length) {
        problems[sellerUid] = messages;
        if (Object.keys(items).length) sellers[sellerUid] = fixed;
        else delete sellers[sellerUid];
        continue;
      }
      orders.push(buildOrder(
        buyer,
        { uid: sellerUid, username: seller.username, displayName: seller.displayName },
        offer.items,
        offer.trading ? { give: offer.give, cash: offer.cash } : null,
      ));
    }

    if (orders.length) {
      await createOrders(orders);
      orders.forEach(order => delete sellers[order.sellerUid]);
    }
    this.data = { ...this.data, sellers };
    this.changed();
    return { placed: orders.map(order => order.sellerUid), problems };
  },
});

// my "looking for" lists
export const wantedStore = syncedDoc({ ...WANTED_DOC, privacy: 'wanted', onSaved: () => marketStore.markStale() }, emptyWanted, sanitizeWanted, {
  get lists() {
    return this.data.lists;
  },
  // [{ listId, name, q }] of the lists that have this card
  listsWith(cardId) {
    return Object.entries(this.data.lists)
      .filter(([, list]) => list.items[cardId])
      .map(([listId, list]) => ({ listId, name: list.name, q: list.items[cardId].q }));
  },
  // highest quantity wanted in any list (0 = not wanted)
  wantedQty(cardId) {
    return Math.max(0, ...this.listsWith(cardId).map(entry => entry.q));
  },
  addList(name, note) {
    const id = newListId();
    this.data = { ...this.data, lists: { ...this.data.lists, [id]: makeList(name, note) } };
    this.changed();
    return id;
  },
  updateList(listId, { name, note }) {
    const list = this.data.lists[listId];
    if (!list) return;
    const next = makeList(name ?? list.name, note ?? list.note);
    this.data = {
      ...this.data,
      lists: { ...this.data.lists, [listId]: { ...list, name: next.name, note: next.note } },
    };
    this.changed();
  },
  removeList(listId) {
    const lists = { ...this.data.lists };
    delete lists[listId];
    this.data = { ...this.data, lists };
    this.changed();
  },
  // q = 0 removes the card from that list
  setItem(listId, card, qty) {
    const list = this.data.lists[listId];
    if (!list) return;
    const q = Math.max(0, Math.min(99, Math.round(Number(qty) || 0)));
    const items = { ...list.items };
    if (q) items[card.id] = toWantedItem(card, q, items[card.id]?.addedAt);
    else delete items[card.id];
    this.data = { ...this.data, lists: { ...this.data.lists, [listId]: { ...list, items } } };
    this.changed();
  },
});

const STORES = [collectionStore, saleStore, cartStore, wantedStore];
const PRIVACY_STORES = [collectionStore, saleStore, wantedStore];
const flushAll = () => Promise.all(STORES.map(store => store.flush()));

// ---------------------------------------------------------------------------
// My friends on my public profile (#/profile/:username). Friendships are only readable by their
// two members, so my app publishes the list: profiles/{uid}/optcg/friends { list: [{ uid,
// username, displayName }] }, kind 'private' when I hide it. Updated while the app is open.
// ---------------------------------------------------------------------------

const FRIENDS_PUBLISHED_KEY = 'optcg-friends-published';
let friendsTimer = null;

function publishFriends(now = false) {
  clearTimeout(friendsTimer);
  friendsTimer = setTimeout(writeFriends, now ? 0 : 2000);
}

async function writeFriends() {
  const uid = authStore.uid;
  if (!uid || socialStore.uid !== uid || socialStore.status !== 'ready') return;
  if (profileStore.status !== 'ready' || !profileStore.profile) return;
  const ids = socialStore.friends;
  const people = ids.map(id => socialStore.person(id));
  if (people.some(person => person === undefined)) return; // still loading: the watch below runs again
  const list = ids
    .map((id, i) => people[i] && { uid: id, username: people[i].username, displayName: people[i].displayName })
    .filter(Boolean)
    .sort((a, b) => a.username.localeCompare(b.username));
  const kind = isPrivate(profileStore.profile, 'friends') ? 'private' : 'friends';
  const stamp = JSON.stringify({ kind, list });
  const key = `${FRIENDS_PUBLISHED_KEY}:${uid}`;
  try {
    if (localStorage.getItem(key) === stamp) return;
  } catch {
    // no storage: just write
  }
  try {
    await writeDoc(['profiles', uid, 'optcg', 'friends'], { list }, kind);
    try { localStorage.setItem(key, stamp); } catch { /* fine */ }
  } catch (error) {
    console.warn('[friends] could not publish the list', error);
  }
}

// worst save status of all docs, for the header
const SAVE_ORDER = ['denied', 'error', 'saving', 'pending', 'saved', ''];
export const saveStatus = () =>
  SAVE_ORDER.find(status => STORES.some(store => store.saveStatus === status)) ?? '';

// ---------------------------------------------------------------------------
// Profile (username + display name)
// ---------------------------------------------------------------------------

export const profileStore = reactive({
  profile: null, // { username, displayName, theme } or null when not set yet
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
      PRIVACY_STORES.forEach(store => store.ensureKind()); // saved docs follow the profile's privacy
      // the theme follows the account: the saved one wins, or this browser's one is published
      if (profile?.theme) displayStore.setTheme(profile.theme, { sync: false });
      else if (profile) this.saveTheme(displayStore.theme);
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
    const theme = displayStore.theme;
    const chatFrom = this.profile?.chatFrom || 'everyone';
    const visibility = this.profile?.visibility || defaultVisibility();
    await saveProfile(uid, { username, displayName, theme, chatFrom, visibility }, old);
    if (old) forgetUser(old);
    forgetUser(username);
    this.profile = { username, displayName, theme, chatFrom, visibility };
  },

  // #/profile/:username: a section ('collection' | 'sale' | 'wanted' | 'friends') public or private.
  // Its saved doc is written again with the matching kind (the rules hide private ones).
  async setVisibility(section, value) {
    const uid = authStore.uid;
    if (!uid || !this.profile || this.profile.visibility?.[section] === value) return;
    const visibility = { ...(this.profile.visibility || defaultVisibility()), [section]: value };
    await saveProfileVisibility(uid, visibility);
    this.profile = { ...this.profile, visibility };
    forgetUser(this.profile.username);
    if (section === 'friends') publishFriends(true);
    else PRIVACY_STORES.find(store => store.privacy === section)?.ensureKind();
  },

  // Profile → Messages: 'everyone' | 'friends' (needs a profile: the rules check the username)
  async saveChatFrom(chatFrom) {
    const uid = authStore.uid;
    if (!uid || !this.profile || this.profile.chatFrom === chatFrom) return;
    await saveProfileChatFrom(uid, chatFrom);
    this.profile = { ...this.profile, chatFrom };
    forgetUser(this.profile.username);
  },

  // my theme on my public pages (needs a profile: the rules check the username)
  async saveTheme(theme) {
    const uid = authStore.uid;
    if (!uid || !this.profile || this.profile.theme === theme) return;
    try {
      await saveProfileTheme(uid, theme);
      this.profile = { ...this.profile, theme };
      forgetUser(this.profile.username); // my own cached public profile
    } catch (error) {
      console.warn('[profile] could not save the theme', error);
    }
  },
});

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

// Live: Firestore listeners on my orders (as seller and as buyer). Every change after the first
// snapshot is compared with the status I knew, and new orders / answers become notifications.
const orderWatch = {
  token: null, // the current subscription (late callbacks of older ones are ignored)
  stops: [],
  known: { received: null, placed: null }, // list -> Map(id -> status); null until the first snapshot
};

function stopOrderWatch() {
  orderWatch.stops.forEach(stop => stop());
  orderWatch.stops = [];
  orderWatch.token = null;
  orderWatch.known = { received: null, placed: null };
}

export const ordersStore = reactive({
  received: [], // I'm the seller
  placed: [], // I'm the buyer
  status: 'idle',
  error: '',
  fresh: {}, // id -> true: received orders that arrived while the app was open (Orders clears it)

  get pendingReceived() {
    return this.received.filter(order => order.status === 'pending').length;
  },
  watch() {
    stopOrderWatch();
    const uid = authStore.uid;
    this.error = '';
    if (!uid) {
      this.received = [];
      this.placed = [];
      this.fresh = {};
      this.status = 'idle';
      return;
    }
    this.status = 'loading';
    const token = {};
    orderWatch.token = token;
    const onError = error => {
      if (orderWatch.token !== token) return;
      console.warn('[orders] could not load', error);
      this.error = error?.code === 'permission-denied'
        ? 'Firestore refused to list the orders (check the rules).'
        : 'Could not load the orders. Are you offline?';
      this.status = 'error';
    };
    for (const [list, field] of [['received', 'sellerUid'], ['placed', 'buyerUid']]) {
      watchOrders(field, uid, orders => {
        if (orderWatch.token === token) this.apply(list, orders);
      }, onError)
        .then(stop => (orderWatch.token === token ? orderWatch.stops.push(stop) : stop()))
        .catch(onError);
    }
  },
  // the Refresh button: subscribe again
  load() {
    this.watch();
  },
  // list: 'received' | 'placed', orders: the whole list from the listener
  apply(list, orders) {
    const known = orderWatch.known[list];
    if (known) {
      for (const order of orders) {
        const notice = orderNotice(list, order, known.get(order.id));
        if (!notice) continue;
        notifyStore.push(notice);
        if (list === 'received' && !known.has(order.id)) this.fresh = { ...this.fresh, [order.id]: true };
      }
    }
    orderWatch.known[list] = new Map(orders.map(order => [order.id, order.status]));
    this[list] = orders;
    if (orderWatch.known.received && orderWatch.known.placed) this.status = 'ready';
    this.error = '';
  },
  async setStatus(order, status) {
    // my own change must not notify me: the listener sees it right away (local write)
    const lists = Object.values(orderWatch.known).filter(known => known?.has(order.id));
    lists.forEach(known => known.set(order.id, status));
    try {
      await setOrderStatus(order.id, status);
    } catch (error) {
      lists.forEach(known => known.set(order.id, order.status));
      throw error;
    }
    const update = list => list.map(item => (item.id === order.id ? { ...item, status, updatedAt: new Date() } : item));
    this.received = update(this.received);
    this.placed = update(this.placed);
    // delivered: those copies are no longer for sale
    if (status === 'completed' && order.sellerUid === authStore.uid) saleStore.reduce(order.items);
  },
});

// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Market: everyone's sale + wanted docs, joined by card (see data/market.js)
// ---------------------------------------------------------------------------

const MARKET_MAX_AGE = 5 * 60 * 1000;

export const marketStore = reactive({
  index: {},
  status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
  error: '',
  indexUrl: '', // Firestore console link when the collection-group index is missing
  loadedAt: 0,
  stale: false,

  offers(cardId) {
    return (this.index[cardId]?.offers || []).filter(offer => !socialStore.hides(offer.uid)); // not people blocked either way
  },
  demand(cardId) {
    return (this.index[cardId]?.wantedBy || []).filter(person => !socialStore.hides(person.uid));
  },
  // others looking for it (not me)
  demandFromOthers(cardId) {
    return this.demand(cardId).filter(person => person.uid !== authStore.uid);
  },
  offersFromOthers(cardId) {
    return this.offers(cardId).filter(offer => offer.uid !== authStore.uid);
  },
  markStale() {
    this.stale = true;
  },
  // loads when never loaded, stale or older than 5 minutes (force: always)
  async load(force = false) {
    if (this.status === 'loading') return;
    const fresh = this.status === 'ready' && !this.stale && Date.now() - this.loadedAt < MARKET_MAX_AGE;
    if (fresh && !force) return;
    this.status = 'loading';
    this.error = '';
    this.indexUrl = '';
    try {
      this.index = await loadMarket();
      this.loadedAt = Date.now();
      this.stale = false;
      this.status = 'ready';
    } catch (error) {
      console.warn('[market] could not load', error);
      const link = String(error?.message || '').match(/https:\/\/console\.firebase\.google\.com\S+/);
      if (error?.code === 'failed-precondition' && link) {
        this.indexUrl = link[0];
        this.error = 'The Market needs a Firestore index. Create it once from the Firebase console, then wait a minute.';
      } else if (error?.code === 'permission-denied') {
        this.error = 'The Market isn’t public yet (Firestore rules).';
      } else {
        this.error = 'Could not load the Market. Are you offline?';
      }
      this.status = 'error';
    }
  },
});

// ---------------------------------------------------------------------------
// Display preferences (this browser only)
// ---------------------------------------------------------------------------

const QTY_VIEW_KEY = 'optcg-qty-view';
const QTY_VIEWS = ['badge', 'stack'];

function loadQtyView() {
  try {
    const value = localStorage.getItem(QTY_VIEW_KEY);
    return QTY_VIEWS.includes(value) ? value : 'badge';
  } catch {
    return 'badge';
  }
}

// Themes (data/themes.js): 'dark' is the default; all but dark / light are manga ones.
//  - my theme: this browser + my profile, so visitors of my public pages see it
//  - on someone else's public page (collection / sale / looking for): their theme by default;
//    I can pick another one there, remembered per user in this browser
// index.html applies the same choice before the page draws (same keys), so nothing flashes.
const THEME_KEY = 'optcg-theme';
const OWNER_THEMES_KEY = 'optcg-owner-themes'; // username -> their theme (last seen)
const VISIT_THEMES_KEY = 'optcg-visit-themes'; // username -> the theme I picked on their pages
export { THEMES, THEME_GROUPS };
const isTheme = key => THEME_KEYS.includes(key);

function loadTheme() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return isTheme(value) ? value : 'dark';
  } catch {
    return 'dark';
  }
}

function loadMap(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}');
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

function saveMap(key, map) {
  try {
    localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // private mode: just for this visit
  }
}

function applyTheme(key) {
  const theme = THEMES.find(item => item.key === key) || THEMES[0];
  document.documentElement.dataset.theme = theme.key;
  document.documentElement.dataset.family = theme.family;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.color);
}

// how copies show on a tile: 'badge' (×3) or 'stack' (cards piled diagonally), and the theme
export const displayStore = reactive({
  qtyView: loadQtyView(),
  theme: loadTheme(), // mine
  visit: null, // { id, username, ownerTheme } while on someone else's public page
  visitThemes: loadMap(VISIT_THEMES_KEY),

  // the theme on screen
  get activeTheme() {
    if (!this.visit) return this.theme;
    return this.visitThemes[this.visit.username] || this.visit.ownerTheme || this.theme;
  },
  // on someone else's page: 'owner' (their theme) or the one I picked
  get visitChoice() {
    return this.visit ? this.visitThemes[this.visit.username] || 'owner' : '';
  },

  setQtyView(view) {
    if (!QTY_VIEWS.includes(view)) return;
    this.qtyView = view;
    try {
      localStorage.setItem(QTY_VIEW_KEY, view);
    } catch {
      // private mode: just for this visit
    }
  },
  // my theme (Profile); sync: also publish it on my profile
  setTheme(key, { sync = true } = {}) {
    if (!isTheme(key)) return;
    this.theme = key;
    try {
      localStorage.setItem(THEME_KEY, key);
    } catch {
      // private mode: just for this visit
    }
    if (sync) profileStore.saveTheme(key);
  },

  // public pages (views/publicPage.js): id = the page instance, so a page that is leaving
  // can't clear the theme of the one that just opened
  // ownerTheme: undefined = their profile isn't loaded yet (use the one seen last time),
  // '' = they never chose one (mine applies)
  startVisit(id, username, ownerTheme) {
    const known = loadMap(OWNER_THEMES_KEY);
    if (ownerTheme === undefined) ownerTheme = known[username] || '';
    else if ((known[username] || '') !== ownerTheme) {
      const next = { ...known, [username]: ownerTheme };
      if (!ownerTheme) delete next[username];
      saveMap(OWNER_THEMES_KEY, next);
    }
    this.visit = { id, username, ownerTheme: isTheme(ownerTheme) ? ownerTheme : '' };
  },
  endVisit(id) {
    if (this.visit?.id === id) this.visit = null;
  },
  // 'owner' = back to their theme
  setVisitTheme(key) {
    if (!this.visit) return;
    const visitThemes = { ...this.visitThemes };
    if (isTheme(key)) visitThemes[this.visit.username] = key;
    else delete visitThemes[this.visit.username];
    this.visitThemes = visitThemes;
    saveMap(VISIT_THEMES_KEY, visitThemes);
  },
});
watch(() => displayStore.activeTheme, applyTheme, { immediate: true });

// ---------------------------------------------------------------------------

function bindUser(uid) {
  STORES.forEach(store => store.bind(uid));
  profileStore.load();
  ordersStore.watch();
  socialStore.bind(uid);
}

// my friends on my public profile: publish the list when it (or its privacy) changes
watch(
  () => [
    authStore.uid, socialStore.status, profileStore.status, profileStore.profile?.visibility?.friends,
    socialStore.friends.map(id => id + ':' + (socialStore.people[id]?.username ?? '')).join(),
  ].join('|'),
  () => publishFriends(),
);

// pending orders, unread chats and friend requests: on the tab title and the installed app's icon
watch(
  () => ordersStore.pendingReceived + socialStore.unreadCount + socialStore.requestCount,
  count => setAttention(count),
  { immediate: true },
);

window.addEventListener('online', flushAll);
window.addEventListener('beforeunload', event => {
  if (authStore.uid && STORES.some(store => store.saveStatus === 'pending' || store.saveStatus === 'saving')) {
    event.preventDefault();
  }
});

authStore.init();
