// Word Search statistics of each signed-in player, per difficulty: the leaderboard.
//
//   wordSearchStats/{uid}        everyone signed in can read it (the leaderboard)
//   wordSearchStatsHidden/{uid}  the same document for players who hide themselves: only they can read it
//
//   { name, updatedAt, counted: [ids of the last online games counted],
//     easy / medium / hard: { words, games, soloWins, onlineWins, bestTime (seconds, once there is one) } }
//
// A player has one of the two documents, never both. Games played signed out are not counted.

import { loadFirebase } from 'data/firebase.js';
import { profileStore } from 'store';

const PUBLIC = 'wordSearchStats';
const HIDDEN = 'wordSearchStatsHidden';
const KEEP_COUNTED = 20;
export const TOP = 50;

const EMPTY = { words: 0, games: 0, soloWins: 0, onlineWins: 0 };

const refs = ({ fs, db }, uid) => [fs.doc(db, PUBLIC, uid), fs.doc(db, HIDDEN, uid)];

// runs task(transaction, { ref, other, data, fs }) with the document the player has now (public by default)
async function withStats(uid, task) {
  const firebase = await loadFirebase();
  const { fs, db } = firebase;
  const [open, hidden] = refs(firebase, uid);
  await fs.runTransaction(db, async transaction => {
    const [openSnap, hiddenSnap] = [await transaction.get(open), await transaction.get(hidden)];
    const isHidden = hiddenSnap.exists();
    const snap = isHidden ? hiddenSnap : openSnap;
    task(transaction, {
      fs,
      open,
      hidden,
      isHidden,
      ref: isHidden ? hidden : open,
      data: snap.exists() ? snap.data() : { counted: [] },
    });
  });
}

let queue = Promise.resolve(); // one at a time: a start and a finish can come close together

// changes: { words, games, soloWins, onlineWins } to add, `time` of a finished solo board (seconds),
// `gameId` of an online game, so it is counted once even if its ranking is opened again.
// Signed out: nothing. Offline or refused: the result is lost, the game goes on.
export function addStats(difficulty, { time, gameId, ...changes }) {
  const { user, playerName: name } = profileStore;
  if (!user) return Promise.resolve();

  queue = queue.then(() => withStats(user.uid, (transaction, { fs, ref, data }) => {
    if (gameId && data.counted.includes(gameId)) return;
    const stats = { ...EMPTY, ...data[difficulty] };
    for (const [key, amount] of Object.entries(changes)) stats[key] += amount;
    if (time) stats.bestTime = Math.min(time, stats.bestTime ?? Infinity);
    transaction.set(ref, {
      ...data,
      name,
      [difficulty]: stats,
      counted: gameId ? [gameId, ...data.counted].slice(0, KEEP_COUNTED) : data.counted,
      updatedAt: fs.serverTimestamp(),
    });
  })).catch(error => console.warn('[wordsearch] stats not saved', error));
  return queue;
}

// show / hide the player on the leaderboard, keeping their numbers
export async function setHidden(uid, hide) {
  const name = profileStore.playerName;
  await withStats(uid, (transaction, { fs, open, hidden, isHidden, data }) => {
    if (hide === isHidden) return;
    transaction.set(hide ? hidden : open, { ...data, name, updatedAt: fs.serverTimestamp() });
    transaction.delete(hide ? open : hidden);
  });
}

// { stats: the player's document or null, hidden }
export async function loadMine(uid) {
  const firebase = await loadFirebase();
  const [open, hidden] = await Promise.all(refs(firebase, uid).map(ref => firebase.fs.getDoc(ref)));
  const snap = hidden.exists() ? hidden : open;
  return { stats: snap.exists() ? snap.data() : null, hidden: hidden.exists() };
}

// [{ uid, name, words, games, soloWins, onlineWins, bestTime }], best first by `column`.
// One field to order by, so Firestore's automatic indexes are enough. Players without it are left out.
export async function loadTop(difficulty, column) {
  const { fs, db } = await loadFirebase();
  const direction = column === 'bestTime' ? 'asc' : 'desc';
  const snapshot = await fs.getDocs(fs.query(
    fs.collection(db, PUBLIC), fs.orderBy(`${difficulty}.${column}`, direction), fs.limit(TOP),
  ));
  return snapshot.docs.map(doc => ({ uid: doc.id, name: doc.data().name, ...doc.data()[difficulty] }));
}

export const winRate = ({ games, soloWins, onlineWins }) => (games ? Math.round(((soloWins + onlineWins) / games) * 100) : 0);
