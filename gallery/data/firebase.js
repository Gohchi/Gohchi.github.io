// Thin wrapper around the Firebase web SDK.
//
// The SDK is loaded lazily with dynamic import() from Google's CDN (no build step). Browsing
// the gallery never needs it: it is only loaded for sign-in and orders.
//
// DatSin has its own Firebase project (not the one /onepiece/, /ygo/ and /collections/ share).
// Fill firebaseConfig below with the web app config from that project's console
// (Project settings > Your apps), enable Google sign-in in Authentication, and add
// www.fromprototype.com (and localhost) to its authorized domains.
//
// Firestore layout:
//   datsinOrders/{id}  { buyerUid, buyerEmail, buyerName, contact, note,
//                        items: [{ id, title, show, qty }], totalItems,
//                        status, createdAt, updatedAt }
//   status: 'pending' | 'accepted' | 'printed' | 'delivered' | 'cancelled'
//   the buyer creates it and reads it (and may cancel while pending); the site owner
//   reads every order and changes its status.
//
//   datsinChats/{buyerUid}  one chat per customer
//     { buyerUid, buyerEmail, buyerName,
//       orderCount, openOrders, closedAt, lastOrderId,            the open window
//       buyerMessages, lastBuyerMessageAt,                       the customer's caps
//       lastMessageAt, lastMessageFrom, lastMessageText }        badges + admin list
//   datsinChats/{buyerUid}/messages/{id}  { from, text, orderId, createdAt }  never edited
//     customer messages: id b1, b2, … (their count); owner messages: auto id
//
// The security rules are in /gallery/firestore.rules: deploy them to this project.

const ORDERS = 'datsinOrders';

const SDK_VERSION = '10.14.1'; // pin it, bump it on purpose
const SDK = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;

// These values are NOT secret; access is protected by the Firestore rules.
export const firebaseConfig = {
  apiKey: "AIzaSyCoHPqaGhZha_-g-5dHyN264tBL40pFmJk",
  authDomain: "datsin-gallery.firebaseapp.com",
  projectId: "datsin-gallery",
  storageBucket: "datsin-gallery.firebasestorage.app",
  messagingSenderId: "389513201061",
  appId: "1:389513201061:web:ed623223061df043dbd44c",
  measurementId: "G-VNDVRVLXFT"
};

export const isConfigured = () => !!(firebaseConfig.apiKey && firebaseConfig.projectId);

let loading = null;

export function loadFirebase() {
  if (!isConfigured()) {
    return Promise.reject(Object.assign(new Error('Firebase is not configured yet (gallery/data/firebase.js)'), { code: 'app/not-configured' }));
  }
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
// Orders + chats
//
// Chat limits (the same numbers are checked in /gallery/firestore.rules):
//   - one chat per customer: datsinChats/{buyerUid}
//   - open while the customer has an open order, and for 7 days after the last one closes
//   - the customer can send 50 messages per order placed, one every 20 seconds
//   - plain text, 500 characters at most; the client reads the last 30 messages at a time
// ---------------------------------------------------------------------------

export const CHAT_LIMITS = {
  TEXT: 500,
  PREVIEW: 80,
  COOLDOWN_MS: 20 * 1000,
  PER_ORDER: 50,
  WINDOW_MS: 7 * 24 * 60 * 60 * 1000,
  PAGE: 30,
};

export const OPEN_STATUSES = ['pending', 'accepted', 'printed'];

const CHATS = 'datsinChats';
const MESSAGES = 'messages';

// pending server timestamps show as "now" instead of null
const ESTIMATE = { serverTimestamps: 'estimate' };
const toDate = value => value?.toDate?.() ?? null;
const fromSnap = snap => {
  const data = snap.data(ESTIMATE);
  return { ...data, id: snap.id, createdAt: toDate(data.createdAt), updatedAt: toDate(data.updatedAt) };
};
const chatFromSnap = snap => {
  const data = snap.data(ESTIMATE);
  return {
    ...data,
    id: snap.id,
    closedAt: toDate(data.closedAt),
    lastBuyerMessageAt: toDate(data.lastBuyerMessageAt),
    lastMessageAt: toDate(data.lastMessageAt),
  };
};
// newest first; sorted here so no composite index is needed
const newestFirst = list => list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

const preview = text => text.replace(/\s+/g, ' ').trim().slice(0, CHAT_LIMITS.PREVIEW);

// Creates the order and opens (or reopens) the customer's chat in one transaction.
// message: optional first chat message. Returns the new order id.
export async function placeOrder({ order, message = '' }) {
  const { fs, db } = await loadFirebase();
  const uid = order.buyerUid;
  const orderRef = fs.doc(fs.collection(db, ORDERS));
  const chatRef = fs.doc(db, CHATS, uid);

  await fs.runTransaction(db, async tx => {
    const snap = await tx.get(chatRef);
    const before = snap.exists() ? snap.data() : null;
    const now = fs.serverTimestamp();

    tx.set(orderRef, { ...order, status: 'pending', createdAt: now, updatedAt: now });

    const chat = {
      buyerEmail: order.buyerEmail,
      buyerName: order.buyerName,
      orderCount: (before?.orderCount || 0) + 1,
      openOrders: (before?.openOrders || 0) + 1,
      closedAt: null,
      lastOrderId: orderRef.id,
    };
    if (!before) {
      Object.assign(chat, {
        buyerUid: uid,
        buyerMessages: 0,
        lastBuyerMessageAt: null,
        lastMessageAt: null,
        lastMessageFrom: null,
        lastMessageText: '',
      });
    }
    if (message) {
      const n = (before?.buyerMessages || 0) + 1;
      Object.assign(chat, {
        buyerMessages: n,
        lastBuyerMessageAt: now,
        lastMessageAt: now,
        lastMessageFrom: 'buyer',
        lastMessageText: preview(message),
      });
      tx.set(fs.doc(db, CHATS, uid, MESSAGES, `b${n}`), { from: 'buyer', text: message, orderId: orderRef.id, createdAt: now });
    }
    if (before) tx.update(chatRef, chat);
    else tx.set(chatRef, chat);
  });
  return orderRef.id;
}

// from: 'buyer' | 'admin'. Customer messages get the id b{n} (n = their message count),
// so the rules can tie every message to exactly one counted chat update.
export async function sendMessage(uid, from, text, orderId = '') {
  const { fs, db } = await loadFirebase();
  const chatRef = fs.doc(db, CHATS, uid);
  await fs.runTransaction(db, async tx => {
    const snap = await tx.get(chatRef);
    if (!snap.exists()) throw Object.assign(new Error('no chat'), { code: 'chat/not-found' });
    const now = fs.serverTimestamp();
    const chat = { lastMessageAt: now, lastMessageFrom: from, lastMessageText: preview(text) };
    let messageRef;
    if (from === 'buyer') {
      const n = (snap.data().buyerMessages || 0) + 1;
      chat.buyerMessages = n;
      chat.lastBuyerMessageAt = now;
      messageRef = fs.doc(db, CHATS, uid, MESSAGES, `b${n}`);
    } else {
      messageRef = fs.doc(fs.collection(db, CHATS, uid, MESSAGES));
    }
    tx.set(messageRef, { from, text, orderId, createdAt: now });
    tx.update(chatRef, chat);
  });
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

// When an order opens or closes, the buyer's chat counts it: the chat closes 7 days
// after the last open order is delivered or cancelled.
export async function setOrderStatus(order, status) {
  const { fs, db } = await loadFirebase();
  const orderRef = fs.doc(db, ORDERS, order.id);
  const chatRef = fs.doc(db, CHATS, order.buyerUid);

  await fs.runTransaction(db, async tx => {
    const [orderSnap, chatSnap] = await Promise.all([tx.get(orderRef), tx.get(chatRef)]);
    if (!orderSnap.exists()) throw Object.assign(new Error('no order'), { code: 'order/not-found' });
    const now = fs.serverTimestamp();
    const wasOpen = OPEN_STATUSES.includes(orderSnap.data().status);
    const isOpen = OPEN_STATUSES.includes(status);

    tx.update(orderRef, { status, updatedAt: now });

    if (wasOpen !== isOpen && chatSnap.exists()) {
      const current = chatSnap.data().openOrders || 0;
      if (!isOpen && current === 0) return; // already out of sync: nothing to close
      const openOrders = Math.max(0, current + (isOpen ? 1 : -1));
      tx.update(chatRef, { openOrders, closedAt: openOrders > 0 ? null : now, lastOrderId: order.id });
    }
  });
}

// ---------------------------------------------------------------------------
// Chat reads: one doc per customer, messages only while a chat is open on screen
// ---------------------------------------------------------------------------

// One chat doc, live: onChange(chat | null).
export async function watchChat(uid, onChange, onError) {
  const { fs, db } = await loadFirebase();
  return fs.onSnapshot(fs.doc(db, CHATS, uid), snap => onChange(snap.exists() ? chatFromSnap(snap) : null), onError);
}

// The latest chats (admin): most recent message first.
export async function watchChats(onChange, onError, max = 50) {
  const { fs, db } = await loadFirebase();
  const query = fs.query(fs.collection(db, CHATS), fs.orderBy('lastMessageAt', 'desc'), fs.limit(max));
  return fs.onSnapshot(query, snap => onChange(snap.docs.map(chatFromSnap)), onError);
}

// The last `max` messages, oldest first, live: onChange(messages, mayHaveOlder).
export async function watchMessages(uid, onChange, onError, max = CHAT_LIMITS.PAGE) {
  const { fs, db } = await loadFirebase();
  const query = fs.query(fs.collection(db, CHATS, uid, MESSAGES), fs.orderBy('createdAt'), fs.limitToLast(max));
  return fs.onSnapshot(query, snap => onChange(snap.docs.map(fromSnap), snap.size >= max), onError);
}

// One page of older messages (a single read, no listener): { messages, mayHaveOlder }.
export async function loadOlderMessages(uid, before, max = CHAT_LIMITS.PAGE) {
  const { fs, db } = await loadFirebase();
  const query = fs.query(
    fs.collection(db, CHATS, uid, MESSAGES),
    fs.orderBy('createdAt'),
    fs.endBefore(fs.Timestamp.fromDate(before)),
    fs.limitToLast(max),
  );
  const snap = await fs.getDocs(query);
  return { messages: snap.docs.map(fromSnap), mayHaveOlder: snap.size >= max };
}
