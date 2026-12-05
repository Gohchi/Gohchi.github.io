// Thin wrapper around the Firebase web SDK, loaded lazily from Google's CDN (no build step).
// Same Firebase project as /ygo/, /onepiece/ and /collections/ (same Google sign-in).
//
// Firestore layout:
//   mtg/avatar   { json: JSON string of the collection doc (data/collection.js), updatedAt }
//   everyone reads, only the site owner writes (rules in /onepiece/firestore.rules).

const DOC = ['mtg', 'avatar'];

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
// The collection
// ---------------------------------------------------------------------------

// the doc as saved, or null when there's none yet
export async function readCollection() {
  const { fs, db } = await loadFirebase();
  const snap = await fs.getDoc(fs.doc(db, ...DOC));
  if (!snap.exists()) return null;
  try {
    return JSON.parse(snap.data().json);
  } catch {
    return null;
  }
}

export async function writeCollection(value) {
  const { fs, db } = await loadFirebase();
  await fs.setDoc(fs.doc(db, ...DOC), { json: JSON.stringify(value), updatedAt: fs.serverTimestamp() });
}
