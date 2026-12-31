// Thin wrapper around the Firebase web SDK, loaded lazily from Google's CDN (no build step).
//
// Quests has its own Firebase project: the data is private, and only the accounts listed in the
// Firestore rules (firestore.rules) can read or write it.
//
// Firestore layout (see data/quests.js):
//   quests/{id}   { title, type, status, regular?, items: { [itemId]: { text, qty, done, order } },
//                   createdBy, createdAt, updatedAt, completedAt?, completedBy? }
//
// Firestore keeps a copy on the device, so everything works offline. A write only resolves when
// the server confirms it: don't wait for it in the UI.

import { NOW, REMOVE } from 'data/quests.js';

const SDK_VERSION = '10.14.1'; // pin it, bump it on purpose (also in sw.js)
const SDK = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;

// Firebase console -> Project settings -> Your apps -> Web app -> SDK setup (config).
// These values are NOT secret; access is protected by the Firestore rules.
export const firebaseConfig = {
  apiKey: "AIzaSyCL5IiGDxhmNvK4wataTGgXhWMS3T_Fv-A",
  authDomain: "mando-quests.firebaseapp.com",
  projectId: "mando-quests",
  storageBucket: "mando-quests.firebasestorage.app",
  messagingSenderId: "681079756091",
  appId: "1:681079756091:web:cf3abd20b9efbbfde5d31e",
  measurementId: "G-K3G4HV0EFP"
};

export const isConfigured = () => !!(firebaseConfig.apiKey && firebaseConfig.projectId);

const QUESTS = 'quests';
const HISTORY_LIMIT = 100;

let loading = null;

export function loadFirebase() {
  if (!loading) {
    loading = (async () => {
      const [{ initializeApp }, auth, fs] = await Promise.all([
        import(`${SDK}/firebase-app.js`),
        import(`${SDK}/firebase-auth.js`),
        import(`${SDK}/firebase-firestore.js`),
      ]);
      const app = initializeApp(firebaseConfig);
      const db = fs.initializeFirestore(app, {
        localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
      });
      return { auth, authInstance: auth.getAuth(app), fs, db };
    })();
    // a failed load (offline) can be retried later
    loading.catch(() => { loading = null; });
  }
  return loading;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function watchAuth(callback) {
  const { auth, authInstance } = await loadFirebase();
  return auth.onAuthStateChanged(authInstance, callback);
}

export async function signInWithGoogle() {
  const { auth, authInstance } = await loadFirebase();
  const provider = new auth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return auth.signInWithPopup(authInstance, provider);
}

// false if some changes did not reach the server yet
export async function isSynced(waitMs = 2000) {
  const { fs, db } = await loadFirebase();
  return Promise.race([
    fs.waitForPendingWrites(db).then(() => true, () => false),
    new Promise(resolve => { setTimeout(() => resolve(false), waitMs); }),
  ]);
}

// Signs out and deletes the copy kept on this device. Firestore can't be used after this:
// reload the page.
export async function signOutUser() {
  const { auth, authInstance, fs, db } = await loadFirebase();
  await auth.signOut(authInstance);
  try {
    await fs.terminate(db);
    await fs.clearIndexedDbPersistence(db);
  } catch (error) {
    console.warn('[firestore] local copy not cleared (open in another tab?)', error);
  }
}

// ---------------------------------------------------------------------------
// Quests
// ---------------------------------------------------------------------------

function toQuest(doc) {
  // estimate: a date the server did not confirm yet uses this device's clock
  const data = doc.data({ serverTimestamps: 'estimate' });
  return {
    ...data,
    id: doc.id,
    createdAt: data.createdAt?.toMillis?.() ?? null,
    completedAt: data.completedAt?.toMillis?.() ?? null,
  };
}

const listen = ({ fs }, query, onData, onError) =>
  fs.onSnapshot(query, snap => onData(snap.docs.map(toQuest)), onError);

export async function watchActive(onData, onError) {
  const firebase = await loadFirebase();
  const { fs, db } = firebase;
  return listen(firebase, fs.query(fs.collection(db, QUESTS), fs.where('status', '==', 'active')), onData, onError);
}

// Only completed quests have completedAt, so ordering by it also filters them
export async function watchHistory(onData, onError) {
  const firebase = await loadFirebase();
  const { fs, db } = firebase;
  return listen(firebase, fs.query(fs.collection(db, QUESTS), fs.orderBy('completedAt', 'desc'), fs.limit(HISTORY_LIMIT)), onData, onError);
}

const toFirestore = (fs, data) => Object.fromEntries(Object.entries(data).map(([key, value]) => {
  if (value === NOW) return [key, fs.serverTimestamp()];
  if (value === REMOVE) return [key, fs.deleteField()];
  return [key, value];
}));

export async function createQuest(id, data) {
  const { fs, db } = await loadFirebase();
  await fs.setDoc(fs.doc(db, QUESTS, id), toFirestore(fs, data));
}

// changes: field paths, see data/quests.js
export async function updateQuest(id, changes) {
  const { fs, db } = await loadFirebase();
  await fs.updateDoc(fs.doc(db, QUESTS, id), toFirestore(fs, { ...changes, updatedAt: NOW }));
}

export async function deleteQuest(id) {
  const { fs, db } = await loadFirebase();
  await fs.deleteDoc(fs.doc(db, QUESTS, id));
}
