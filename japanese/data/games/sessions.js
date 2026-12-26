// What every online game shares in Firestore: a list of open lobbies, join, leave, close, watch.
// Each game has its own collection and adds its own rounds (tutti-firebase.js, wordsearch-firebase.js).
//
// A session doc has: hostUid, hostName, status ('lobby' | ... | 'finished'), playerUids, players: { uid: {...} },
// round, createdAt, updatedAt. Every write needs Google sign-in; the rules are in japanese/firestore.rules.

import { loadFirebase } from 'data/firebase.js';

export const OPEN_FOR_MS = 2 * 60 * 60 * 1000; // lobbies older than this are not listed

export const errorText = error => {
  if (error?.code === 'permission-denied') return 'Firestore refused it (are the game rules deployed?).';
  if (error?.code === 'unavailable') return 'You seem to be offline.';
  return error?.message || 'Something went wrong.';
};

// timestamps as ms, one level deep
const plainFields = data => Object.fromEntries(
  Object.entries(data).map(([key, value]) => [key, value?.toMillis ? value.toMillis() : value]),
);

// Firestore doc -> plain object (pending server times estimated)
function plain(snap) {
  const data = plainFields(snap.data({ serverTimestamps: 'estimate' }));
  return { id: snap.id, ...data, round: data.round && plainFields(data.round) };
}

// name: the collection. maxPlayersOf(session) -> number. newPlayer(session, name) -> the player's entry.
export function sessionStore(name, { maxPlayersOf, newPlayer }) {
  const ref = ({ fs, db }, id) => fs.doc(db, name, id);

  async function leave(id, uid) {
    const firebase = await loadFirebase();
    const { fs } = firebase;
    await fs.updateDoc(ref(firebase, id), {
      playerUids: fs.arrayRemove(uid),
      [`players.${uid}`]: fs.deleteField(),
      updatedAt: fs.serverTimestamp(),
    });
  }

  return {
    name,
    ref,
    maxPlayersOf,

    // callback(sessions) with the open lobbies, newest first. Returns unsubscribe.
    // Only an equality filter: no composite index needed; age and order are done here.
    async watchOpen(callback, onError = console.warn) {
      const { fs, db } = await loadFirebase();
      const query = fs.query(fs.collection(db, name), fs.where('status', '==', 'lobby'), fs.limit(50));
      return fs.onSnapshot(query, snapshot => {
        const now = Date.now();
        callback(snapshot.docs
          .map(plain)
          .filter(session => !session.createdAt || now - session.createdAt < OPEN_FOR_MS)
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      }, onError);
    },

    // fields: the game's own settings and state. Returns the new id.
    async create(user, playerName, fields) {
      const { fs, db } = await loadFirebase();
      const doc = fs.doc(fs.collection(db, name));
      await fs.setDoc(doc, {
        hostUid: user.uid,
        hostName: playerName,
        ...fields,
        status: 'lobby',
        playerUids: [user.uid],
        players: { [user.uid]: newPlayer({ players: {} }, playerName) },
        createdAt: fs.serverTimestamp(),
        updatedAt: fs.serverTimestamp(),
      });
      return doc.id;
    },

    async join(id, user, playerName) {
      const firebase = await loadFirebase();
      const { fs } = firebase;
      await fs.runTransaction(firebase.db, async transaction => {
        const snap = await transaction.get(ref(firebase, id));
        if (!snap.exists()) throw new Error('This game does not exist anymore.');
        const session = snap.data();
        if (session.playerUids.includes(user.uid)) return;
        if (session.status !== 'lobby') throw new Error('This game already started.');
        if (session.playerUids.length >= maxPlayersOf(session)) throw new Error('This game is full.');
        transaction.update(ref(firebase, id), {
          playerUids: fs.arrayUnion(user.uid),
          [`players.${user.uid}`]: newPlayer(session, playerName),
          updatedAt: fs.serverTimestamp(),
        });
      });
    },

    leave,
    removePlayer: leave, // host only

    // host only
    async close(id) {
      const firebase = await loadFirebase();
      await firebase.fs.deleteDoc(ref(firebase, id));
    },

    // callback(session | null). Returns unsubscribe.
    async watch(id, callback, onError = console.warn) {
      const firebase = await loadFirebase();
      return firebase.fs.onSnapshot(ref(firebase, id), snap => {
        callback(snap.exists() ? plain(snap) : null);
      }, onError);
    },
  };
}
