import { reactive } from 'vue';

import {
  watchAuth, signInWithGoogle, signOutUser,
  listCollections, saveCollection, saveCollections, deleteCollection,
} from 'data/firebase.js';
import { isOwner } from 'data/admin.js';
import { sanitizeCollection, sanitizeItem, sortCollections, slugify, newId } from 'data/collections.js';

const SILENT_AUTH_ERRORS = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];
const AUTH_ERRORS = {
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.',
  'auth/unauthorized-domain': 'This domain is not authorized in the Firebase console yet.',
  'auth/network-request-failed': 'Could not reach Google. Check your connection and try again.',
};

// ---------------------------------------------------------------------------
// Auth: only the owner needs to sign in (to edit). Everyone else just reads.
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
      await signOutUser();
    } finally {
      this.status = '';
    }
  },
});

// ---------------------------------------------------------------------------
// Collections
//  1. show the last copy from Firestore (localStorage), or data/seed.json
//  2. then load Firestore; while it has no collections yet, the seed is shown and the
//     owner can publish it (any edit publishes it too)
// ---------------------------------------------------------------------------

const CACHE_KEY = 'collections-cache-v1';
const SLOW_MS = 2500;

const readCache = () => {
  try {
    const list = JSON.parse(localStorage.getItem(CACHE_KEY));
    return Array.isArray(list) && list.length ? list.map(sanitizeCollection) : null;
  } catch {
    return null;
  }
};
const writeCache = list => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(list));
  } catch { /* private mode / full: not important */ }
};

async function loadSeed() {
  const response = await fetch('data/seed.json');
  if (!response.ok) throw new Error(`seed: ${response.status}`);
  return (await response.json()).map(sanitizeCollection);
}

// Seed -> Firestore merge: adds collections / items that are missing and fills empty fields
// of the ones that exist. Never changes a status or a field that already has a value.
const isEmpty = value => value == null || value === '';
let seedCopy = null;
function mergeSeed(remote, seed) {
  let added = 0;
  let filled = 0;
  const changed = new Set();
  const list = remote.map(collection => ({ ...collection, items: [...collection.items] }));
  for (const seedCollection of seed) {
    const target = list.find(c => c.id === seedCollection.id);
    if (!target) {
      list.push(seedCollection);
      added += seedCollection.items.length;
      changed.add(seedCollection.id);
      continue;
    }
    for (const seedItem of seedCollection.items) {
      const index = target.items.findIndex(i => i.id === seedItem.id);
      if (index < 0) {
        target.items.push(seedItem);
        added++;
        changed.add(target.id);
        continue;
      }
      const item = target.items[index];
      const missing = Object.keys(seedItem).filter(key => key !== 'status' && isEmpty(item[key]) && !isEmpty(seedItem[key]));
      if (missing.length) {
        target.items[index] = { ...item, ...Object.fromEntries(missing.map(key => [key, seedItem[key]])) };
        filled++;
        changed.add(target.id);
      }
    }
  }
  return changed.size ? { list, added, filled, changed: [...changed] } : null;
}

export const collectionsStore = reactive({
  list: [],
  status: 'loading', // 'loading' | 'ready' | 'error'
  source: '',        // 'cache' | 'seed' | 'firestore'
  offline: false,    // Firestore could not be reached: showing cache / seed
  saving: false,
  error: '',
  seedMerge: null,   // { list, added, filled, changed }: what data/seed.json would add to Firestore

  get(id) {
    return this.list.find(collection => collection.id === id) || null;
  },

  async load() {
    const cached = readCache();
    if (cached) this.show(cached, 'cache');

    const showSeed = async () => {
      try {
        const seed = await loadSeed();
        if (this.source !== 'firestore') this.show(seed, 'seed');
      } catch (error) {
        console.error(error);
        if (!this.list.length) this.status = 'error';
      }
    };
    // first visit and Firestore is slow: show the seed meanwhile
    const slow = cached ? null : setTimeout(() => {
      if (this.source !== 'firestore') showSeed();
    }, SLOW_MS);

    try {
      const remote = (await listCollections()).map(sanitizeCollection);
      this.offline = false;
      if (remote.length) {
        this.show(remote, 'firestore');
        writeCache(this.list);
        this.checkSeed();
      } else {
        await showSeed(); // nothing published yet
      }
    } catch (error) {
      if (error?.code === 'permission-denied') {
        // the rule for collections/ isn't deployed yet: same as nothing published
        console.warn('[collections] no read access to Firestore yet, showing the seed');
        await showSeed();
      } else {
        console.warn('[collections] Firestore unavailable, using local data', error);
        this.offline = true;
        if (!this.list.length) await showSeed();
      }
    } finally {
      clearTimeout(slow);
    }
  },

  show(list, source) {
    this.list = sortCollections(list);
    this.source = source;
    this.status = 'ready';
  },

  // Write the whole list when Firestore still has nothing (the seed), else one doc.
  async persist(next, changed) {
    const previous = this.list;
    this.list = sortCollections(next);
    this.saving = true;
    this.error = '';
    try {
      if (this.source === 'firestore') await changed();
      else await saveCollections(this.list);
      this.source = 'firestore';
      writeCache(this.list);
      return true;
    } catch (error) {
      console.error('[collections] save failed', error);
      this.list = previous;
      this.error = error?.code === 'permission-denied'
        ? 'Only the owner can edit the collections.'
        : 'Could not save. Check your connection and try again.';
      return false;
    } finally {
      this.saving = false;
    }
  },

  publishSeed() {
    return this.persist(this.list, async () => {});
  },

  // only the owner is offered the import (see StatusBanner)
  async checkSeed() {
    try {
      seedCopy = await loadSeed();
      this.seedMerge = mergeSeed(this.list, seedCopy);
    } catch (error) {
      console.warn('[collections] could not compare with the seed', error);
    }
  },

  async importSeed() {
    // against the current list: edits made since checkSeed() are kept
    const merge = seedCopy && mergeSeed(this.list, seedCopy);
    if (!merge) {
      this.seedMerge = null;
      return false;
    }
    const next = merge.list.map(sanitizeCollection);
    const ok = await this.persist(next, () => saveCollections(next.filter(c => merge.changed.includes(c.id))));
    if (ok) this.seedMerge = null;
    return ok;
  },

  // collection without id = new one
  saveCollection(raw) {
    const isNew = !raw.id;
    let id = raw.id;
    if (isNew) {
      const base = slugify(raw.name) || newId();
      id = base;
      for (let n = 2; this.get(id); n++) id = `${base}-${n}`;
    }
    const current = this.get(id);
    const clean = sanitizeCollection({
      ...raw,
      id,
      items: current ? current.items : [],
      order: raw.order ?? (current ? current.order : Math.max(0, ...this.list.map(c => c.order)) + 1),
    });
    const next = [...this.list.filter(c => c.id !== id), clean];
    return this.persist(next, () => saveCollection(clean)).then(ok => (ok ? id : null));
  },

  removeCollection(id) {
    const next = this.list.filter(c => c.id !== id);
    return this.persist(next, () => deleteCollection(id));
  },

  updateItems(collectionId, update) {
    const current = this.get(collectionId);
    if (!current) return Promise.resolve(false);
    const clean = sanitizeCollection({ ...current, items: update(current.items) });
    const next = this.list.map(c => (c.id === collectionId ? clean : c));
    return this.persist(next, () => saveCollection(clean));
  },

  // item without id = new one; returns the saved item id (or null)
  async saveItem(collectionId, raw) {
    const item = sanitizeItem(raw);
    const ok = await this.updateItems(collectionId, items =>
      items.some(i => i.id === item.id) ? items.map(i => (i.id === item.id ? item : i)) : [...items, item]);
    return ok ? item.id : null;
  },

  setStatus(collectionId, itemId, status) {
    return this.updateItems(collectionId, items => items.map(i => (i.id === itemId ? { ...i, status } : i)));
  },

  removeItem(collectionId, itemId) {
    return this.updateItems(collectionId, items => items.filter(i => i.id !== itemId));
  },
});
