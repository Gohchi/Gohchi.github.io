import { reactive } from 'vue';

import { watchAuth, signInWithGoogle, signOutUser, readCollection, writeCollection } from 'data/firebase.js';
import { loadLocal, saveLocal, hasPending, setPending, newId } from 'data/storage.js';
import { isOwner } from 'data/admin.js';
import { getSets, getAllCards, getJumpstartDecks } from 'data/db.js';
import { sortDecks } from 'data/jumpstart.js';
import { withSet } from 'data/cards.js';
import {
  emptyCollection, sanitizeCollection, withGroups, qtyIn, makeGroup, entryKey, clampQty, countsByCard,
  NO_GROUP, DEFAULT_IMPORT_NAME, MAX_QTY,
} from 'data/collection.js';

const SILENT_AUTH_ERRORS = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];
const AUTH_ERRORS = {
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.',
  'auth/unauthorized-domain': 'This domain is not authorized in the Firebase console yet.',
  'auth/network-request-failed': 'Could not reach Google. Check your connection and try again.',
};

// ---------------------------------------------------------------------------
// Auth: only the owner signs in (to edit). Everyone else just looks.
// ---------------------------------------------------------------------------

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
        if (this.isOwner) collectionStore.flush(); // edits made while signed out / offline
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
      await collectionStore.flush();
      await signOutUser();
    } catch {
      this.error = 'Could not sign out right now.';
    } finally {
      this.status = '';
    }
  },
});

// ---------------------------------------------------------------------------
// Card data: every Avatar card, loaded once (data/db.js)
// ---------------------------------------------------------------------------

export const cardsStore = reactive({
  status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
  list: [], // sorted by set + number
  byId: {},
  sets: [], // [{ code, name, kind, count, size }]
  updatedAt: null,
  failed: [],
  decks: [], // Jumpstart packs (data/jumpstart.js), sorted by color
  deckIndex: {}, // card id -> [deck id]: which packs a card comes in

  deck(id) {
    return this.decks.find(deck => deck.id === id) || null;
  },
  decksOf(cardId) {
    return this.deckIndex[cardId] || [];
  },

  async load() {
    if (this.status === 'loading' || this.status === 'ready') return;
    this.status = 'loading';
    try {
      const [{ sets, updatedAt }, { cards, failed }, decks] = await Promise.all([getSets(), getAllCards(), getJumpstartDecks()]);
      this.decks = sortDecks(decks);
      const index = {};
      for (const deck of this.decks) {
        for (const id of [deck.front, ...deck.cards.map(item => item.id)]) {
          if (id && !(index[id] ||= []).includes(deck.id)) index[id].push(deck.id);
        }
      }
      this.deckIndex = index;
      const list = cards.map(withSet).sort((a, b) =>
        a.setOrder - b.setOrder || a.number.localeCompare(b.number, 'en', { numeric: true }));
      const size = {};
      for (const card of list) size[card.set] = (size[card.set] || 0) + 1;
      this.list = list;
      this.byId = Object.fromEntries(list.map(card => [card.id, card]));
      this.sets = sets.map(set => ({ ...set, size: size[set.code] || 0 })).filter(set => set.size);
      this.updatedAt = updatedAt;
      this.failed = failed;
      this.status = list.length ? 'ready' : 'error';
    } catch (error) {
      console.error('[cards] could not load', error);
      this.status = 'error';
    }
  },
  retry() {
    this.status = 'idle';
    return this.load();
  },
});

// ---------------------------------------------------------------------------
// My collection (one doc, public)
//  - Firestore is the source of truth; anyone can read it.
//  - localStorage keeps a copy, for offline use and for the owner's edits not pushed yet.
// ---------------------------------------------------------------------------

const CACHE_KEY = 'mtg-avatar-collection';
const PENDING_KEY = 'mtg-avatar-collection-pending';
const PUSH_DELAY = 1500;
let pushTimer = null;

export const collectionStore = reactive({
  data: loadLocal(CACHE_KEY, sanitizeCollection) || emptyCollection(),
  status: 'idle', // 'idle' | 'loading' | 'ready'
  fromCache: false, // Firestore could not be reached: showing the local copy
  saveStatus: hasPending(PENDING_KEY) ? 'pending' : '', // '' | 'pending' | 'saving' | 'saved' | 'error' | 'denied'

  get cards() {
    return this.data.cards;
  },
  get groups() {
    return this.data.groups || {};
  },
  // { [cardId]: { nonfoil, foil, etched } }
  get counts() {
    return countsByCard(this.data.cards);
  },
  get canEdit() {
    return authStore.isOwner;
  },

  async load() {
    this.status = 'loading';
    try {
      const remote = await readCollection();
      if (hasPending(PENDING_KEY)) {
        this.flush(); // my edits made offline win
      } else {
        this.data = sanitizeCollection(remote);
        saveLocal(CACHE_KEY, this.data);
      }
      this.fromCache = false;
    } catch (error) {
      // permission-denied: the rule for mtg/ isn't deployed yet (same as nothing saved)
      console.warn('[collection] could not load, using the local copy', error);
      this.fromCache = error?.code !== 'permission-denied';
    } finally {
      this.status = 'ready';
    }
  },

  // call after every local change
  changed() {
    this.data.updatedAt = new Date().toISOString();
    saveLocal(CACHE_KEY, this.data);
    setPending(PENDING_KEY, true);
    this.saveStatus = 'pending';
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => this.flush(), PUSH_DELAY);
  },

  async flush() {
    clearTimeout(pushTimer);
    if (!hasPending(PENDING_KEY) || !authStore.isOwner) return;
    this.saveStatus = 'saving';
    try {
      await writeCollection(this.data);
      setPending(PENDING_KEY, false);
      this.saveStatus = 'saved';
    } catch (error) {
      console.warn('[collection] save failed, will retry', error);
      this.saveStatus = error?.code === 'permission-denied' ? 'denied' : 'error';
    }
  },

  // --- copies ---
  qty(id, finish = 'nonfoil') {
    return this.data.cards[entryKey(id, finish)]?.q || 0;
  },
  total(id) {
    const q = this.counts[id];
    return q ? q.nonfoil + q.foil + q.etched : 0;
  },
  setQty(card, finish, qty) {
    if (!this.canEdit) return;
    const key = entryKey(card.id, finish);
    const q = clampQty(qty);
    const cards = { ...this.data.cards };
    const before = cards[key];
    if (q === 0) delete cards[key];
    else cards[key] = withGroups({ q, a: before?.a || new Date().toISOString(), g: before?.g }, this.groups);
    this.data = { ...this.data, cards };
    this.changed();
  },

  // copies of one finish in a group (NO_GROUP: the ones in no named group)
  qtyInGroup(id, finish, groupId) {
    return qtyIn(this.data.cards[entryKey(id, finish)], groupId);
  },
  // +1 / −1 (delta) in a chosen group. groupId '' = automatic: added to "No group",
  // removed from "No group" first, then the newest groups (setQty). Returns copies changed.
  stepCopies(card, finish, delta, groupId = '') {
    if (!this.canEdit || !delta) return 0;
    const known = groupId === NO_GROUP || this.groups[groupId];
    const before = this.qty(card.id, finish);
    if (!groupId || !known) {
      this.setQty(card, finish, before + delta);
      return Math.abs(this.qty(card.id, finish) - before);
    }
    const key = entryKey(card.id, finish);
    const entry = this.data.cards[key];
    const inGroup = qtyIn(entry, groupId);
    const n = delta > 0 ? Math.min(delta, MAX_QTY - before) : -Math.min(-delta, inGroup);
    if (!n) return 0;
    const q = before + n;
    const cards = { ...this.data.cards };
    if (q <= 0) delete cards[key];
    else {
      const g = { ...(entry?.g || {}) };
      if (groupId !== NO_GROUP) g[groupId] = (g[groupId] || 0) + n;
      cards[key] = withGroups({ q, a: entry?.a || new Date().toISOString(), g }, this.groups);
    }
    this.data = { ...this.data, cards };
    this.changed();
    return Math.abs(n);
  },

  // --- groups (folders). "No group" (NO_GROUP) is every copy not in a named group ---
  addGroup(name) {
    if (!this.canEdit) return '';
    const id = newId();
    this.data = { ...this.data, groups: { ...this.groups, [id]: makeGroup(name) } };
    this.changed();
    return id;
  },
  renameGroup(id, name) {
    const group = this.groups[id];
    if (!this.canEdit || !group) return;
    const next = makeGroup(name, group.createdAt, group.cover);
    if (next.name === group.name) return;
    this.data = { ...this.data, groups: { ...this.groups, [id]: next } };
    this.changed();
  },
  // the group's preview cards (up to 3 card ids, in order); [] = picked automatically
  setGroupCover(id, cardIds) {
    const group = this.groups[id];
    if (!this.canEdit || !group) return;
    const next = makeGroup(group.name, group.createdAt, cardIds);
    if (JSON.stringify(next.cover || []) === JSON.stringify(group.cover || [])) return;
    this.data = { ...this.data, groups: { ...this.groups, [id]: next } };
    this.changed();
  },
  // its copies go back to "No group": no card is lost
  deleteGroup(id) {
    if (!this.canEdit || !this.groups[id]) return;
    const groups = { ...this.groups };
    delete groups[id];
    const cards = {};
    for (const [key, entry] of Object.entries(this.data.cards)) {
      cards[key] = entry.g?.[id] ? withGroups(entry, groups) : entry;
    }
    this.data = { ...this.data, groups, cards };
    this.changed();
  },
  // n copies of an entry from one group to another (group ids or NO_GROUP); returns how many moved
  moveCopies(key, from, to, n = Infinity) {
    const entry = this.data.cards[key];
    if (!this.canEdit || !entry || from === to) return 0;
    if ((from !== NO_GROUP && !this.groups[from]) || (to !== NO_GROUP && !this.groups[to])) return 0;
    const count = Math.min(qtyIn(entry, from), Math.max(0, Math.floor(n)));
    if (!count) return 0;
    const g = { ...(entry.g || {}) };
    if (from !== NO_GROUP) g[from] -= count;
    if (to !== NO_GROUP) g[to] = (g[to] || 0) + count;
    this.data = { ...this.data, cards: { ...this.data.cards, [key]: withGroups({ ...entry, g }, this.groups) } };
    this.changed();
    return count;
  },
  // moves: [{ key, n }] from one group to another (group ids or NO_GROUP), one save; returns copies moved
  moveMany(moves, from, to) {
    if (!this.canEdit || from === to) return 0;
    if ((from !== NO_GROUP && !this.groups[from]) || (to !== NO_GROUP && !this.groups[to])) return 0;
    const cards = { ...this.data.cards };
    let moved = 0;
    for (const { key, n = Infinity } of moves) {
      const entry = cards[key];
      const count = Math.min(qtyIn(entry, from), Math.max(0, Math.floor(n)));
      if (!count) continue;
      const g = { ...(entry.g || {}) };
      if (from !== NO_GROUP) g[from] -= count;
      if (to !== NO_GROUP) g[to] = (g[to] || 0) + count;
      cards[key] = withGroups({ ...entry, g }, this.groups);
      moved += count;
    }
    if (!moved) return 0;
    this.data = { ...this.data, cards };
    this.changed();
    return moved;
  },
  // items: [{ card, finish, qty }]. Adds the copies, all in a new group. One save. Returns its id.
  importCards(items, groupName) {
    if (!this.canEdit) return '';
    const id = newId();
    const groups = { ...this.groups, [id]: makeGroup(groupName || DEFAULT_IMPORT_NAME) };
    const cards = { ...this.data.cards };
    const now = new Date().toISOString();
    for (const { card, finish, qty } of items) {
      const add = clampQty(qty);
      if (!add) continue;
      const key = entryKey(card.id, finish);
      const before = cards[key];
      const q = clampQty((before?.q || 0) + add);
      const g = { ...(before?.g || {}), [id]: Math.min(q, add) };
      cards[key] = withGroups({ q, a: before?.a || now, g }, groups);
    }
    this.data = { ...this.data, groups, cards };
    this.changed();
    return id;
  },
});

// ---------------------------------------------------------------------------
// Display: how copies show on a tile, 'badge' (×3) or 'stack' (cards piled diagonally)
// ---------------------------------------------------------------------------

const QTY_VIEW_KEY = 'mtg-avatar-qty-view';
const QTY_VIEWS = ['badge', 'stack'];

const loadQtyView = () => {
  try {
    const view = localStorage.getItem(QTY_VIEW_KEY);
    return QTY_VIEWS.includes(view) ? view : 'badge';
  } catch {
    return 'badge';
  }
};

const EDIT_GROUP_KEY = 'mtg-avatar-edit-group';
const loadEditGroup = () => {
  try {
    return localStorage.getItem(EDIT_GROUP_KEY) || '';
  } catch {
    return '';
  }
};

export const displayStore = reactive({
  qtyView: loadQtyView(),
  setQtyView(view) {
    if (!QTY_VIEWS.includes(view)) return;
    this.qtyView = view;
    try {
      localStorage.setItem(QTY_VIEW_KEY, view);
    } catch {
      // private mode: just for this visit
    }
  },
  // where the −/+ buttons add and remove copies: '' automatic, NO_GROUP or a group id
  editGroup: loadEditGroup(),
  setEditGroup(groupId) {
    this.editGroup = String(groupId || '');
    try {
      localStorage.setItem(EDIT_GROUP_KEY, this.editGroup);
    } catch {
      // private mode: just for this visit
    }
  },
  // the group in use: a deleted group falls back to automatic
  get targetGroup() {
    const id = this.editGroup;
    return id === NO_GROUP || collectionStore.groups[id] ? id : '';
  },
});

// ---------------------------------------------------------------------------

authStore.init();
cardsStore.load();
collectionStore.load();

// don't lose the last edit when the tab closes
addEventListener('beforeunload', () => {
  if (hasPending(PENDING_KEY)) collectionStore.flush();
});
