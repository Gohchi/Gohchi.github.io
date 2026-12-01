// Thin wrapper around the Firebase web SDK (same project as /japanese).
//
// The SDK is loaded lazily with dynamic import() from Google's CDN, so there is no
// build step, and if it can't be reached the app falls back to the cached copy.
//
// Firestore layout:
//   optcg/collection  ->  { json: '<stringified collection>', updatedAt }
//
// Required Firestore rules (Firebase console -> Firestore -> Rules), next to the existing ones:
//
//   match /optcg/{doc} {
//     allow read: if true;   // view mode is public
//     allow write: if request.auth != null
//                  && request.auth.token.email == 'martin.akg1991@gmail.com';
//   }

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
// Collection doc
// ---------------------------------------------------------------------------

const collectionRef = ({ fs, db }) => fs.doc(db, 'optcg', 'collection');

export async function readCollection() {
  const firebase = await loadFirebase();
  const snap = await firebase.fs.getDoc(collectionRef(firebase));
  if (!snap.exists()) return null;
  try {
    return JSON.parse(snap.data().json);
  } catch {
    return null;
  }
}

export async function writeCollection(value) {
  const firebase = await loadFirebase();
  await firebase.fs.setDoc(collectionRef(firebase), {
    json: JSON.stringify(value),
    updatedAt: firebase.fs.serverTimestamp(),
  });
}
