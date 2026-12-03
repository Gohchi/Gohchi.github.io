// Thin wrapper around the Firebase web SDK.
//
// The SDK is loaded lazily with dynamic import() from Google's CDN, so there is no
// build step, and if it can't be reached the app falls back to the cached copy.
//
// Firestore layout:
//   usernames/{name}                 { uid }                                unique usernames
//   profiles/{uid}                   { username, displayName, updatedAt }   public profile
//   profiles/{uid}/optcg/collection  { json, kind, updatedAt }              public
//   profiles/{uid}/optcg/sale        { json, kind, updatedAt }              public
//   profiles/{uid}/optcg/wanted      { json, kind, updatedAt }              public
//   profiles/{uid}/private/cart      { json, updatedAt }                    owner only (+ admin)
//   orders/{id}                      { buyerUid, sellerUid, items, status… } buyer + seller (+ admin)
//   optcg/collection, optcg/sale     old single-owner data (read-only, see data/migrate.js)
//
// The security rules that go with this are in /onepiece/firestore.rules.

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
// JSON docs: { json: '<stringified value>', kind, updatedAt }
// path: ['profiles', uid, 'optcg', 'sale']
// `kind` (the doc name) lets the Market find every user's sale / wanted doc
// with one collection-group query.
// ---------------------------------------------------------------------------

const parse = json => {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
};

export async function readDoc(path) {
  return (await readDocMeta(path)).value;
}

// { exists, value, kind }
export async function readDocMeta(path) {
  const { fs, db } = await loadFirebase();
  const snap = await fs.getDoc(fs.doc(db, ...path));
  if (!snap.exists()) return { exists: false, value: null, kind: null };
  const data = snap.data();
  return { exists: true, value: parse(data.json), kind: data.kind ?? null };
}

export async function writeDoc(path, value) {
  const { fs, db } = await loadFirebase();
  await fs.setDoc(fs.doc(db, ...path), {
    json: JSON.stringify(value),
    kind: path[path.length - 1],
    updatedAt: fs.serverTimestamp(),
  });
}

// Every user's public sale + wanted docs: [{ uid, kind, value }]
// Needs the rule `match /{path=**}/optcg/{doc} { allow read: if true; }` and a
// collection-group index on `kind` (Firestore's error message links to it).
export async function queryMarket() {
  const { fs, db } = await loadFirebase();
  const snap = await fs.getDocs(fs.query(
    fs.collectionGroup(db, 'optcg'),
    fs.where('kind', 'in', ['sale', 'wanted']),
  ));
  return snap.docs
    .filter(doc => doc.ref.parent.parent?.parent?.id === 'profiles') // skip the old optcg/* docs
    .map(doc => ({ uid: doc.ref.parent.parent.id, kind: doc.data().kind, value: parse(doc.data().json) }));
}

// ---------------------------------------------------------------------------
// Profiles + usernames
// ---------------------------------------------------------------------------

// uid that owns the username, or null
export async function getUsername(name) {
  const { fs, db } = await loadFirebase();
  const snap = await fs.getDoc(fs.doc(db, 'usernames', name));
  return snap.exists() ? snap.data().uid : null;
}

export async function getProfile(uid) {
  const { fs, db } = await loadFirebase();
  const snap = await fs.getDoc(fs.doc(db, 'profiles', uid));
  return snap.exists() ? snap.data() : null;
}

// One batch: release the old username, claim the new one, save the profile.
// The rules check that profiles/{uid}.username points back to this uid.
export async function saveProfile(uid, { username, displayName, theme = '' }, oldUsername) {
  const { fs, db } = await loadFirebase();
  const batch = fs.writeBatch(db);
  if (oldUsername !== username) {
    if (oldUsername) batch.delete(fs.doc(db, 'usernames', oldUsername));
    batch.set(fs.doc(db, 'usernames', username), { uid });
  }
  batch.set(fs.doc(db, 'profiles', uid), {
    username,
    displayName,
    theme,
    updatedAt: fs.serverTimestamp(),
  });
  await batch.commit();
}

// theme only: visitors of my public pages see it (the rules check the username stays the same)
export async function saveProfileTheme(uid, theme) {
  const { fs, db } = await loadFirebase();
  await fs.updateDoc(fs.doc(db, 'profiles', uid), { theme, updatedAt: fs.serverTimestamp() });
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

const toDate = value => value?.toDate?.() ?? null;
const fromSnap = snap => {
  const data = snap.data();
  return { ...data, id: snap.id, createdAt: toDate(data.createdAt), updatedAt: toDate(data.updatedAt) };
};

// orders: [{ buyerUid, sellerUid, items, … }] -> ids, all written in one batch
export async function createOrders(orders) {
  const { fs, db } = await loadFirebase();
  const batch = fs.writeBatch(db);
  const ids = orders.map(order => {
    const ref = fs.doc(fs.collection(db, 'orders'));
    batch.set(ref, { ...order, createdAt: fs.serverTimestamp(), updatedAt: fs.serverTimestamp() });
    return ref.id;
  });
  await batch.commit();
  return ids;
}

// field: 'sellerUid' | 'buyerUid'. Sorted here: no composite index needed.
export async function listOrders(field, uid) {
  const { fs, db } = await loadFirebase();
  const snap = await fs.getDocs(fs.query(fs.collection(db, 'orders'), fs.where(field, '==', uid)));
  return snap.docs.map(fromSnap).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

// Live version of listOrders: onChange(orders) on every change (new orders, status updates).
// Returns the unsubscribe function.
export async function watchOrders(field, uid, onChange, onError) {
  const { fs, db } = await loadFirebase();
  const query = fs.query(fs.collection(db, 'orders'), fs.where(field, '==', uid));
  return fs.onSnapshot(
    query,
    snap => onChange(snap.docs.map(fromSnap).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))),
    onError,
  );
}

export async function setOrderStatus(id, status) {
  const { fs, db } = await loadFirebase();
  await fs.updateDoc(fs.doc(db, 'orders', id), { status, updatedAt: fs.serverTimestamp() });
}

// ---------------------------------------------------------------------------
// Admin (#/admin): read everything to show how the app is used.
// Orders and carts need isAdmin() in firestore.rules.
// ---------------------------------------------------------------------------

// every doc of one subcollection of profiles/{uid}/ (group: 'optcg' | 'private'):
// [{ uid, id, value, updatedAt }]
export async function listUserDocs(group) {
  const { fs, db } = await loadFirebase();
  const snap = await fs.getDocs(fs.collectionGroup(db, group));
  return snap.docs
    .filter(doc => doc.ref.parent.parent?.parent?.id === 'profiles')
    .map(doc => ({
      uid: doc.ref.parent.parent.id,
      id: doc.id,
      value: parse(doc.data().json),
      updatedAt: toDate(doc.data().updatedAt),
    }));
}

// [{ uid, username, displayName, updatedAt }]
export async function listProfiles() {
  const { fs, db } = await loadFirebase();
  const snap = await fs.getDocs(fs.collection(db, 'profiles'));
  return snap.docs.map(doc => ({ ...doc.data(), uid: doc.id, updatedAt: toDate(doc.data().updatedAt) }));
}

// every order, newest first
export async function listAllOrders() {
  const { fs, db } = await loadFirebase();
  const snap = await fs.getDocs(fs.collection(db, 'orders'));
  return snap.docs.map(fromSnap).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}
