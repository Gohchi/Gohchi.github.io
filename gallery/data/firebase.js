// Thin wrapper around the Firebase web SDK.
//
// The SDK is loaded lazily with dynamic import() from Google's CDN (no build step). Browsing
// the gallery never needs it: it is only loaded for sign-in and orders.
//
// Same Firebase project as /onepiece/, /ygo/ and /collections/ (same Google sign-in).
//
// Firestore layout:
//   datsinOrders/{id}  { buyerUid, buyerEmail, buyerName, contact, note,
//                        items: [{ id, title, show, qty }], totalItems,
//                        status, createdAt, updatedAt }
//   status: 'pending' | 'accepted' | 'printed' | 'delivered' | 'cancelled'
//   the buyer creates it and reads it (and may cancel while pending); the site owner
//   reads every order and changes its status.
//
// The security rules are in /onepiece/firestore.rules (one file for the whole project).

const ORDERS = 'datsinOrders';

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
// Orders
// ---------------------------------------------------------------------------

const toDate = value => value?.toDate?.() ?? null;
const fromSnap = snap => {
  const data = snap.data();
  return { ...data, id: snap.id, createdAt: toDate(data.createdAt), updatedAt: toDate(data.updatedAt) };
};
// newest first; sorted here so no composite index is needed
const newestFirst = list => list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

// order: already sanitized (Firestore rejects undefined values). Returns the new id.
export async function createOrder(order) {
  const { fs, db } = await loadFirebase();
  const ref = await fs.addDoc(fs.collection(db, ORDERS), {
    ...order,
    status: 'pending',
    createdAt: fs.serverTimestamp(),
    updatedAt: fs.serverTimestamp(),
  });
  return ref.id;
}

// The buyer's orders, live. Returns the unsubscribe function.
export async function watchMyOrders(uid, onChange, onError) {
  const { fs, db } = await loadFirebase();
  const query = fs.query(fs.collection(db, ORDERS), fs.where('buyerUid', '==', uid));
  return fs.onSnapshot(query, snap => onChange(newestFirst(snap.docs.map(fromSnap))), onError);
}

// Every order, live (admin only). Returns the unsubscribe function.
export async function watchAllOrders(onChange, onError) {
  const { fs, db } = await loadFirebase();
  return fs.onSnapshot(fs.collection(db, ORDERS), snap => onChange(newestFirst(snap.docs.map(fromSnap))), onError);
}

export async function setOrderStatus(id, status) {
  const { fs, db } = await loadFirebase();
  await fs.updateDoc(fs.doc(db, ORDERS, id), { status, updatedAt: fs.serverTimestamp() });
}
