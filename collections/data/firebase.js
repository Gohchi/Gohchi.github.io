// Thin wrapper around the Firebase web SDK.
//
// The SDK is loaded lazily with dynamic import() from Google's CDN (no build step). If it
// can't be reached the app falls back to the cached copy / data/seed.json.
//
// Same Firebase project as /ygo/ and /onepiece/ (same Google sign-in).
//
// Firestore layout:
//   collections/{id}   { name, subtitle, kind, publisher, country, description, url,
//                        image, color, order, items: [...], updatedAt }
//   everyone reads, only the site owner writes.
//
// The security rules are in /onepiece/firestore.rules (one file for the whole project).

const COLLECTIONS = 'collections';

const SDK_VERSION = '10.14.1'; // pin it, bump it on purpose
const SDK = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;

// These values are NOT secret; access is protected by the Firestore rules.
export const firebaseConfig = {
  apiKey: "AIzaSyAt6x1xGOs-GcMXdgu-Dd79F8fjfNLuQjg",
  authDomain: "tcg-collection-pwa.firebaseapp.com",
  projectId: "tcg-collection-pwa",
  storageBucket: "tcg-collection-pwa.firebasestorage.app",
  messagingSenderId: "1012590576914",
  appId: "1:1012590576914:web:7f6a6a8b85ec50cc289fcb",
  measurementId: "G-PZN1JQZCXG"
};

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
      return { auth, authInstance: auth.getAuth(app), fs, db: fs.getFirestore(app) };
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

export async function signOutUser() {
  const { auth, authInstance } = await loadFirebase();
  return auth.signOut(authInstance);
}

// ---------------------------------------------------------------------------
// Collections
// ---------------------------------------------------------------------------

export async function listCollections() {
  const { fs, db } = await loadFirebase();
  const snap = await fs.getDocs(fs.collection(db, COLLECTIONS));
  return snap.docs.map(doc => {
    const { updatedAt, ...data } = doc.data();
    return { ...data, id: doc.id, updatedAt: updatedAt?.toMillis?.() ?? null };
  });
}

// collection: already sanitized (Firestore rejects undefined values)
export async function saveCollection({ id, updatedAt, ...data }) {
  const { fs, db } = await loadFirebase();
  await fs.setDoc(fs.doc(db, COLLECTIONS, id), { ...data, updatedAt: fs.serverTimestamp() });
}

export async function saveCollections(collections) {
  const { fs, db } = await loadFirebase();
  const batch = fs.writeBatch(db);
  collections.forEach(({ id, updatedAt, ...data }) => {
    batch.set(fs.doc(db, COLLECTIONS, id), { ...data, updatedAt: fs.serverTimestamp() });
  });
  await batch.commit();
}

export async function deleteCollection(id) {
  const { fs, db } = await loadFirebase();
  await fs.deleteDoc(fs.doc(db, COLLECTIONS, id));
}
