import { reactive } from 'vue';

import { isOwnerUser } from 'data/owner.js';
import {
  watchAuth,
  signInWithGoogle,
  signOutUser,
  readCollection,
  writeCollection,
} from 'data/firebase.js';
import {
  emptyCollection,
  sanitizeCollection,
  toEntry,
  loadLocal,
  saveLocal,
  hasPending,
  setPending,
} from 'data/collection.js';

const SILENT_AUTH_ERRORS = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];
const AUTH_ERRORS = {
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.',
  'auth/unauthorized-domain': 'This domain is not authorized in the Firebase console yet.',
  'auth/network-request-failed': 'Could not reach Google. Check your connection and try again.',
};

// ---------------------------------------------------------------------------
// Auth: anyone can sign in, only the owner gets the manage mode.
// ---------------------------------------------------------------------------

export const authStore = reactive({
  user: null,
  status: 'checking', // '' | 'checking' | 'signing-in' | 'signing-out'
  error: '',

  get isOwner() {
    return isOwnerUser(this.user);
  },
  async init() {
    setTimeout(() => {
      if (this.status === 'checking') this.status = '';
    }, 10000);

    try {
      await watchAuth(user => {
        this.user = user ? { uid: user.uid, email: user.email ?? '', displayName: user.displayName ?? '', photoURL: user.photoURL ?? '' } : null;
        this.status = '';
        if (this.isOwner) collectionStore.flush();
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
// Collection
//  - Firestore is the source of truth (everyone reads it, only the owner writes).
//  - localStorage keeps a copy, for offline viewing and for edits not pushed yet.
// ---------------------------------------------------------------------------

const PUSH_DELAY = 1500;
let pushTimer = null;

export const collectionStore = reactive({
  data: loadLocal() || emptyCollection(),
  status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
  error: '',
  fromCache: false, // showing the local copy because Firestore could not be reached
  saveStatus: hasPending() ? 'pending' : '', // '' | 'pending' | 'saving' | 'saved' | 'error'

  get cards() {
    return this.data.cards;
  },
  get sets() {
    return this.data.sets;
  },
  qty(id) {
    return this.data.cards[id]?.q || 0;
  },

  async load() {
    if (this.status === 'loading') return;
    this.status = 'loading';
    try {
      const remote = await readCollection();
      if (hasPending()) {
        // local edits made offline win; push them as soon as the owner is signed in
        this.flush();
      } else {
        this.data = sanitizeCollection(remote);
        saveLocal(this.data);
      }
      this.fromCache = false;
      this.status = 'ready';
    } catch (error) {
      console.warn('[collection] could not load from Firestore', error);
      const local = loadLocal();
      if (local) {
        this.data = local;
        this.fromCache = true;
        this.status = 'ready';
      } else {
        this.status = 'error';
        this.error = error?.code === 'permission-denied'
          ? 'This collection isn’t public yet (Firestore rules).'
          : 'Could not load the collection. Are you offline?';
      }
    }
  },

  // --- owner only ---------------------------------------------------------

  setQty(card, qty) {
    const q = Math.max(0, Math.min(999, Math.round(Number(qty) || 0)));
    const cards = { ...this.data.cards };
    if (q === 0) delete cards[card.id];
    else cards[card.id] = toEntry(card, q, cards[card.id]?.a);
    this.data = { ...this.data, cards };
    this.rememberSet(card.setId, card.setName);
    this.changed();
  },

  // Keeps set name + size in the doc, so view mode can show completion without the API.
  rememberSet(id, name, size) {
    if (!id) return;
    const current = this.data.sets[id];
    const next = { name: name || current?.name || id, size: size ?? current?.size ?? 0 };
    if (current && current.name === next.name && current.size === next.size) return;
    this.data = { ...this.data, sets: { ...this.data.sets, [id]: next } };
    this.changed();
  },

  changed() {
    this.data.updatedAt = new Date().toISOString();
    saveLocal(this.data);
    setPending(true);
    this.saveStatus = 'pending';
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => this.flush(), PUSH_DELAY);
  },

  async flush() {
    clearTimeout(pushTimer);
    if (!hasPending() || !authStore.isOwner) return;
    this.saveStatus = 'saving';
    try {
      await writeCollection(this.data);
      setPending(false);
      this.saveStatus = 'saved';
    } catch (error) {
      console.warn('[collection] push failed, will retry', error);
      this.saveStatus = error?.code === 'permission-denied' ? 'denied' : 'error';
    }
  },
});

window.addEventListener('online', () => collectionStore.flush());
window.addEventListener('beforeunload', event => {
  if (hasPending() && authStore.isOwner) event.preventDefault();
});

authStore.init();
collectionStore.load();
