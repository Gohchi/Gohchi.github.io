// Online Tutti Frutti through Firestore (rules: japanese/firestore.rules).
//
//   tuttiSessions/{id}                  the session: settings, status, current round, players + scores
//   tuttiSessions/{id}/answers/{n}_{uid} what a player wrote in round n (saved while typing)
//   tuttiSessions/{id}/votes/{n}_{uid}   the answers a player rejects in round n ('<uid>|<colId>': true)
//
// status: lobby -> playing -> review -> playing ... -> finished
// Every write needs Google sign-in (profileStore.user). The SDK is loaded lazily by data/firebase.js.

import { loadFirebase } from 'data/firebase.js';
import { sessionStore } from 'data/games/sessions.js';
import { maxPlayersOf } from 'data/games/tutti.js';

export const tuttiSessions = sessionStore('tuttiSessions', {
  maxPlayersOf,
  newPlayer: (session, name) => ({ name, score: 0 }),
});

const sessionRef = tuttiSessions.ref;
const subRef = ({ fs, db }, id, kind, round, uid) => fs.doc(db, tuttiSessions.name, id, kind, `${round}_${uid}`);

// settings: { mode, kanjiLevel, columns, rounds, roundSeconds, maxPlayers }. Returns the new id.
export const createSession = (user, name, settings) => tuttiSessions.create(user, name, {
  mode: settings.mode,
  kanjiLevel: settings.kanjiLevel,
  columns: settings.columns,
  rounds: settings.rounds,
  roundSeconds: settings.roundSeconds,
  maxPlayers: settings.maxPlayers,
  round: { n: 0, letter: '', startedAt: null, stoppedBy: null, stoppedAt: null, reason: '' },
  usedLetters: [],
  history: [],
});

// ---------------------------------------------------------------------------
// Rounds
// ---------------------------------------------------------------------------

// host: the next round with a new letter
export async function startRound(id, session, letter) {
  const firebase = await loadFirebase();
  const { fs } = firebase;
  await fs.updateDoc(sessionRef(firebase, id), {
    status: 'playing',
    round: {
      n: (session.round?.n || 0) + 1,
      letter,
      startedAt: fs.serverTimestamp(),
      stoppedBy: null,
      stoppedAt: null,
      reason: '',
    },
    usedLetters: fs.arrayUnion(letter),
    updatedAt: fs.serverTimestamp(),
  });
}

// anyone: STOP (reason 'stop') or the time is up (reason 'time'). Only the first one counts.
export async function stopRound(id, uid, reason = 'stop') {
  const firebase = await loadFirebase();
  const { fs } = firebase;
  await fs.runTransaction(firebase.db, async transaction => {
    const snap = await transaction.get(sessionRef(firebase, id));
    if (!snap.exists() || snap.data().status !== 'playing') return;
    transaction.update(sessionRef(firebase, id), {
      status: 'review',
      'round.stoppedBy': uid,
      'round.stoppedAt': fs.serverTimestamp(),
      'round.reason': reason,
      updatedAt: fs.serverTimestamp(),
    });
  });
}

// host: adds the round's points to every player, then the next round or the end
export async function finishReview(id, session, totals, nextLetter) {
  const firebase = await loadFirebase();
  const { fs } = firebase;
  const changes = {
    history: fs.arrayUnion({ n: session.round.n, letter: session.round.letter, totals }),
    updatedAt: fs.serverTimestamp(),
  };
  for (const uid of session.playerUids) {
    changes[`players.${uid}.score`] = (session.players[uid]?.score || 0) + (totals[uid] || 0);
  }
  if (nextLetter) {
    Object.assign(changes, {
      status: 'playing',
      round: {
        n: session.round.n + 1,
        letter: nextLetter,
        startedAt: fs.serverTimestamp(),
        stoppedBy: null,
        stoppedAt: null,
        reason: '',
      },
      usedLetters: fs.arrayUnion(nextLetter),
    });
  } else {
    changes.status = 'finished';
  }
  await fs.updateDoc(sessionRef(firebase, id), changes);
}

// host: back to the lobby with the same players, scores at 0
export async function playAgain(id, session) {
  const firebase = await loadFirebase();
  const { fs } = firebase;
  const players = {};
  for (const uid of session.playerUids) players[uid] = { name: session.players[uid]?.name || '?', score: 0 };
  await fs.updateDoc(sessionRef(firebase, id), {
    status: 'lobby',
    round: { n: 0, letter: '', startedAt: null, stoppedBy: null, stoppedAt: null, reason: '' },
    usedLetters: [],
    history: [],
    players,
    createdAt: fs.serverTimestamp(), // listed again as a fresh lobby
    updatedAt: fs.serverTimestamp(),
  });
}

// ---------------------------------------------------------------------------
// Answers and votes
// ---------------------------------------------------------------------------

export async function saveAnswers(id, round, uid, answers) {
  const firebase = await loadFirebase();
  await firebase.fs.setDoc(subRef(firebase, id, 'answers', round, uid), {
    uid,
    round,
    answers,
    updatedAt: firebase.fs.serverTimestamp(),
  });
}

export async function saveVotes(id, round, uid, rejects) {
  const firebase = await loadFirebase();
  await firebase.fs.setDoc(subRef(firebase, id, 'votes', round, uid), {
    uid,
    round,
    rejects,
    updatedAt: firebase.fs.serverTimestamp(),
  });
}

// callback({ uid: value }) for round n of `kind` ('answers' | 'votes'). Returns unsubscribe.
// Answers of others can only be read once the round is no longer 'playing' (see the rules).
export async function watchRound(id, kind, round, callback, onError = console.warn) {
  const firebase = await loadFirebase();
  const { fs, db } = firebase;
  const query = fs.query(fs.collection(db, tuttiSessions.name, id, kind), fs.where('round', '==', round));
  return fs.onSnapshot(query, snapshot => {
    const byUid = {};
    for (const doc of snapshot.docs) {
      const data = doc.data();
      byUid[data.uid] = kind === 'answers' ? data.answers || {} : data.rejects || {};
    }
    callback(byUid);
  }, onError);
}
