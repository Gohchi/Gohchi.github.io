// Online Word Search through Firestore (rules: japanese/firestore.rules).
//
//   wordSearchSessions/{id}                the session: settings, status, the current board, players
//   wordSearchSessions/{id}/claims/{n}_{i} who found word i of round n. Created once, never changed:
//                                          the first one to arrive wins, the next ones are refused.
//
// status: lobby -> playing -> result -> playing ... -> finished
// Round numbers keep growing when the host plays again: `firstRound` is where the current game starts,
// so its scores are the claims from that round on.

import { loadFirebase } from 'data/firebase.js';
import { sessionStore } from 'data/games/sessions.js';
import { PLAYER_COLORS, buildPuzzle } from 'data/games/wordsearch.js';

// the lowest color nobody has
function freeColor({ players }) {
  const used = Object.values(players).map(player => player.color);
  for (let color = 0; color < PLAYER_COLORS; color++) if (!used.includes(color)) return color;
  return 0;
}

export const wordSearchSessions = sessionStore('wordSearchSessions', {
  maxPlayersOf: session => session.maxPlayers,
  newPlayer: (session, name) => ({ name, color: freeColor(session) }),
});

const sessionRef = wordSearchSessions.ref;
const noRound = n => ({ n, rows: [], words: [], startedAt: null, endedAt: null, reason: '' });

// settings: { mode, clue, difficulty, levels, rounds, roundSeconds, maxPlayers, roundCategories: [[id]] }. Returns the new id.
export const createSession = (user, name, settings) => wordSearchSessions.create(user, name, {
  mode: settings.mode,
  clue: settings.clue,
  difficulty: settings.difficulty,
  levels: settings.levels,
  rounds: settings.rounds,
  roundSeconds: settings.roundSeconds,
  maxPlayers: settings.maxPlayers,
  roundCategories: settings.roundCategories.map(ids => ({ ids })), // Firestore has no nested arrays
  firstRound: 1,
  round: noRound(0),
});

// 1, 2, 3... within the current game
export const roundNumber = session => session.round.n - session.firstRound + 1;
export const levelsOf = session => session.levels || []; // games created before the filter have none
export const categoriesOf = (session, number) => session.roundCategories[number - 1]?.ids || [];

// host: the next round, with a new board of that round's categories
export async function startRound(id, session) {
  const firebase = await loadFirebase();
  const { fs } = firebase;
  const n = session.round.n + 1;
  const { grid, words } = buildPuzzle({
    mode: session.mode,
    difficulty: session.difficulty,
    levels: levelsOf(session),
    categories: categoriesOf(session, n - session.firstRound + 1),
  });
  await fs.updateDoc(sessionRef(firebase, id), {
    status: 'playing',
    round: {
      ...noRound(n),
      rows: grid.map(row => row.join('')),
      words: words.map(({ word, reading, meaning }) => ({ word, reading, meaning })),
      startedAt: fs.serverTimestamp(),
    },
    updatedAt: fs.serverTimestamp(),
  });
}

// Any player: every word was found ('solved') or the time is up ('time'). Only the first one counts.
// The rules check the time with the server's clock, so this can be refused for a moment.
export async function endRound(id, n, reason) {
  const firebase = await loadFirebase();
  const { fs } = firebase;
  await fs.runTransaction(firebase.db, async transaction => {
    const snap = await transaction.get(sessionRef(firebase, id));
    if (!snap.exists() || snap.data().status !== 'playing' || snap.data().round.n !== n) return;
    transaction.update(sessionRef(firebase, id), {
      status: 'result',
      'round.endedAt': fs.serverTimestamp(),
      'round.reason': reason,
      updatedAt: fs.serverTimestamp(),
    });
  });
}

const setStatus = async (id, changes) => {
  const firebase = await loadFirebase();
  const { fs } = firebase;
  await fs.updateDoc(sessionRef(firebase, id), { ...changes, updatedAt: fs.serverTimestamp() });
  return firebase;
};

// host: the final ranking
export const finishGame = id => setStatus(id, { status: 'finished' });

// host: back to the lobby with the same players and settings
export async function playAgain(id, session) {
  const { fs } = await loadFirebase();
  await setStatus(id, {
    status: 'lobby',
    firstRound: session.round.n + 1,
    round: noRound(session.round.n),
    createdAt: fs.serverTimestamp(), // listed again as a fresh lobby
  });
}

// ---------------------------------------------------------------------------
// Claims
// ---------------------------------------------------------------------------

// Rejects with 'permission-denied' when someone else already has the word.
export async function claimWord(id, { round, word, uid, color, from, to }) {
  const { fs, db } = await loadFirebase();
  await fs.setDoc(fs.doc(db, wordSearchSessions.name, id, 'claims', `${round}_${word}`), {
    uid, color, round, word, from, to, at: fs.serverTimestamp(),
  });
}

// callback([{ uid, color, round, word, from, to, pending }]) from `firstRound` on. Returns unsubscribe.
// pending: mine, not confirmed by the server yet (it disappears if someone was faster).
export async function watchClaims(id, firstRound, callback, onError = console.warn) {
  const { fs, db } = await loadFirebase();
  const query = fs.query(fs.collection(db, wordSearchSessions.name, id, 'claims'), fs.where('round', '>=', firstRound));
  return fs.onSnapshot(query, { includeMetadataChanges: true }, snapshot => {
    callback(snapshot.docs.map(doc => ({ ...doc.data(), pending: doc.metadata.hasPendingWrites })));
  }, onError);
}
