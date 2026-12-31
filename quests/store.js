import { reactive } from 'vue';

import {
  isConfigured, watchAuth, signInWithGoogle, signOutUser, isSynced,
  watchActive, watchHistory, createQuest, updateQuest, deleteQuest,
} from 'data/firebase.js';
import {
  sanitizeQuest, newId, newQuestDoc,
  completeChanges, reopenChanges, reactivateChanges, toggleChanges,
  addItemChanges, editItemChanges, removeItemChanges, infoChanges,
} from 'data/quests.js';

const SILENT_AUTH_ERRORS = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];
const AUTH_ERRORS = {
  'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permití las ventanas emergentes y probá de nuevo.',
  'auth/unauthorized-domain': 'Este dominio todavía no está autorizado en la consola de Firebase.',
  'auth/network-request-failed': 'No se pudo conectar con Google. Revisá tu conexión y probá de nuevo.',
};

// ---------------------------------------------------------------------------
// Auth: who can use the app is decided by the Firestore rules, not here
// ---------------------------------------------------------------------------

export const authStore = reactive({
  configured: isConfigured(),
  user: null,
  status: 'checking', // '' | 'checking' | 'signing-in' | 'signing-out'
  error: '',

  // first name, stored in the quests as "created by" / "completed by"
  get name() {
    return (this.user?.displayName || 'Alguien').trim().split(/\s+/)[0].slice(0, 40);
  },
  async init() {
    if (!this.configured) {
      this.status = '';
      return;
    }
    // a hung download must not leave the app waiting forever
    setTimeout(() => {
      if (this.status === 'checking') this.status = '';
    }, 10000);
    try {
      await watchAuth(user => {
        if (this.status === 'signing-out') return; // the page is about to reload
        this.user = user ? { uid: user.uid, email: user.email ?? '', displayName: user.displayName ?? '' } : null;
        this.status = '';
        if (user) questsStore.start();
        else questsStore.stop();
      });
    } catch (error) {
      console.warn('[auth] Firebase unavailable (offline?)', error);
      this.status = '';
      this.error = AUTH_ERRORS['auth/network-request-failed'];
    }
  },
  async signIn() {
    this.error = '';
    this.status = 'signing-in';
    try {
      await signInWithGoogle();
    } catch (error) {
      if (!SILENT_AUTH_ERRORS.includes(error?.code)) {
        this.error = AUTH_ERRORS[error?.code] || 'No se pudo iniciar sesión. ¿Estás sin conexión?';
      }
    }
    this.status = '';
  },
  async signOut() {
    this.status = 'signing-out';
    try {
      const leave = await isSynced()
        || window.confirm('Hay cambios que todavía no se sincronizaron y se van a perder. ¿Salir igual?');
      if (!leave) {
        this.status = '';
        return;
      }
      questsStore.stop();
      await signOutUser();
      window.location.reload();
    } catch (error) {
      console.error('[auth] sign out failed', error);
      this.status = '';
    }
  },
});

// ---------------------------------------------------------------------------
// Toast: one message at a time, with an optional undo
// ---------------------------------------------------------------------------

const TOAST_MS = 7000;
let toastTimer = 0;

export const toastStore = reactive({
  text: '',
  icon: '',
  undo: null,

  show(text, { icon = '', undo = null } = {}) {
    clearTimeout(toastTimer);
    Object.assign(this, { text, icon, undo });
    toastTimer = setTimeout(() => this.hide(), TOAST_MS);
  },
  hide() {
    clearTimeout(toastTimer);
    this.text = '';
    this.undo = null;
  },
  runUndo() {
    const { undo } = this;
    this.hide();
    undo?.();
  },
});

// ---------------------------------------------------------------------------
// Quests: live lists. Every change shows up through the listeners, also offline.
// ---------------------------------------------------------------------------

let unsubscribe = [];
let session = 0; // a listener that arrives after stop() is dropped

export const questsStore = reactive({
  active: [],
  history: [],
  activeReady: false,
  historyReady: false,
  denied: false,  // this account is not in the Firestore rules
  failed: false,  // any other error reading the lists
  online: navigator.onLine,

  get ready() {
    return this.activeReady && this.historyReady;
  },
  // "active" has every open quest: the regular ones have their own section
  get regulars() {
    return this.active.filter(quest => quest.regular).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
  },
  get actives() {
    return this.active.filter(quest => !quest.regular);
  },
  get all() {
    return [...this.active, ...this.history];
  },
  find(id) {
    return this.all.find(quest => quest.id === id) || null;
  },

  async start() {
    this.stop();
    const current = session;
    const onError = error => {
      if (current !== session) return;
      console.error('[quests] listener failed', error);
      this.stop(); // also hides anything that came from the local copy
      this.denied = error?.code === 'permission-denied';
      this.failed = !this.denied;
    };
    const listenTo = async (watch, list, ready) => {
      const off = await watch(quests => {
        if (current !== session) return;
        this[list] = quests.map(sanitizeQuest);
        this[ready] = true;
      }, onError);
      if (current === session) unsubscribe.push(off);
      else off();
    };
    try {
      await Promise.all([
        listenTo(watchActive, 'active', 'activeReady'),
        listenTo(watchHistory, 'history', 'historyReady'),
      ]);
    } catch (error) {
      onError(error);
    }
  },
  stop() {
    session++;
    unsubscribe.forEach(off => off());
    unsubscribe = [];
    Object.assign(this, {
      active: [], history: [], activeReady: false, historyReady: false, denied: false, failed: false,
    });
  },

  // Not awaited by the callers: offline, it resolves when the connection comes back
  async write(promise) {
    try {
      await promise;
    } catch (error) {
      console.error('[quests] write failed', error);
      toastStore.show(
        error?.code === 'not-found' ? 'Esa quest ya no existe.' : 'No se pudo guardar el cambio.',
        { icon: 'warning' },
      );
    }
  },
  update(id, changes) {
    if (changes) this.write(updateQuest(id, changes));
  },

  create(form) {
    const id = newId();
    this.write(createQuest(id, newQuestDoc(form, authStore.name)));
    return id;
  },
  saveInfo(quest, form) {
    this.update(quest.id, infoChanges(form));
  },
  remove(quest) {
    this.write(deleteQuest(quest.id));
  },

  toggleItem(quest, itemId) {
    const result = toggleChanges(quest, itemId, authStore.name);
    if (!result) return;
    this.update(quest.id, result.changes);
    if (result.completes) this.celebrate(quest.id, { [`items.${itemId}.done`]: false });
    const item = quest.items.find(other => other.id === itemId);
    if (quest.regular && !item.done) {
      toastStore.show(`${item.text}: conseguido`, {
        icon: 'check',
        undo: () => this.update(quest.id, { [`items.${itemId}.done`]: false }),
      });
    }
  },
  addItem(quest, item) {
    this.update(quest.id, addItemChanges(quest, item));
  },
  editItem(quest, itemId, values) {
    this.update(quest.id, editItemChanges(itemId, values));
  },
  removeItem(quest, itemId) {
    this.update(quest.id, removeItemChanges(itemId));
  },

  complete(quest) {
    this.update(quest.id, completeChanges(authStore.name));
    this.celebrate(quest.id);
  },
  celebrate(id, undoChanges = {}) {
    toastStore.show('¡Misión cumplida!', {
      icon: 'trophy',
      undo: () => this.update(id, { ...reopenChanges(), ...undoChanges }),
    });
  },
  reactivate(quest) {
    this.update(quest.id, reactivateChanges(quest));
    toastStore.show('Quest reactivada', { icon: 'scroll' });
  },
});

window.addEventListener('online', () => { questsStore.online = true; });
window.addEventListener('offline', () => { questsStore.online = false; });
