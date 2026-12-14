// Tutti Frutti rules, with no Firebase and no Vue: letters, answer checks and scoring.
// Used by views/TuttiFrutti.js for solo and online games alike.

import { hiragana, katakana, baseKana, toHiraganaText } from 'data/kana-romaji.js';
import { ruby } from 'data/kanji.js';
import wordList, { words as wordDictionary } from 'data/words.js';
import verbs from 'data/verbs.js';
import adjectives from 'data/adjectives.js';

export const MODES = [
  { id: 'hiragana', label: 'Hiragana', jp: 'ひらがな', text: 'A hiragana is drawn. Write every answer in hiragana.' },
  { id: 'katakana', label: 'Katakana', jp: 'カタカナ', text: 'A katakana is drawn. Write every answer in katakana.' },
  { id: 'kanji', label: 'Kanji', jp: 'かんじ', text: 'A kanji is drawn. Every answer must be a word written with it.' },
];
export const modeOf = id => MODES.find(mode => mode.id === id) || MODES[0];

export const KANJI_LEVELS = ['N5', 'N4', 'N3'];
// Number settings: preset pills + a custom value within [min, max].
// The limits are the same as the Firestore rules (japanese/firestore.rules).
//   players: only for online games (the host picks how many can join)
export const NUMBER_SETTINGS = [
  { field: 'rounds', label: 'Rounds', presets: [1, 3, 5, 8], min: 1, max: 10, step: 1, fallback: 3, unit: '' },
  { field: 'roundSeconds', label: 'Time', presets: [60, 90, 120, 180], min: 30, max: 600, step: 5, fallback: 90, unit: 's' },
  { field: 'maxPlayers', label: 'Players', presets: [2, 4, 6, 8], min: 2, max: 16, step: 1, fallback: 8, unit: '', online: true },
];
const NUMBER_BY_FIELD = Object.fromEntries(NUMBER_SETTINGS.map(setting => [setting.field, setting]));

// a typed value -> a whole number within the limits (empty / invalid -> the default)
export function clampSetting(field, value) {
  const { min, max, fallback } = NUMBER_BY_FIELD[field];
  const number = Math.round(Number(value));
  return Number.isFinite(number) && number > 0 ? Math.min(max, Math.max(min, number)) : fallback;
}
export const defaultOf = field => NUMBER_BY_FIELD[field].fallback;

// sessions created before maxPlayers existed allowed 8
export const DEFAULT_MAX_PLAYERS = 8;
export const maxPlayersOf = session => session?.maxPlayers || DEFAULT_MAX_PLAYERS;

export const MAX_ANSWER = 30;

export const POINTS = { unique: 10, repeated: 5, none: 0 };

// ---------------------------------------------------------------------------
// Letters
// ---------------------------------------------------------------------------

// almost no words start with these
const SKIP_KANA = ['ん', 'を', 'ぬ', 'ン', 'ヲ', 'ヌ'];

// kanji mode: N5 = N5 kanji only, N4 = N5 + N4, ...
const LEVEL_ORDER = ['N5', 'N4', 'N3', 'N2', 'N1'];

export function letterPool(mode, { kanjiLevel = 'N5' } = {}) {
  if (mode === 'kanji') {
    const allowed = LEVEL_ORDER.slice(0, LEVEL_ORDER.indexOf(kanjiLevel) + 1);
    return Object.entries(ruby)
      .filter(([kanji, entry]) => [...kanji].length === 1 && allowed.includes(entry.JLPT_level))
      .map(([kanji]) => kanji);
  }
  return Object.keys(mode === 'katakana' ? katakana : hiragana).filter(kana => !SKIP_KANA.includes(kana));
}

// a random letter that was not used yet in this game (starts over when every letter was used)
export function drawLetter(mode, used = [], options = {}) {
  const pool = letterPool(mode, options);
  const fresh = pool.filter(letter => !used.includes(letter));
  const from = fresh.length ? fresh : pool;
  return from[Math.floor(Math.random() * from.length)];
}

// reading of a kanji letter, to show it as furigana
export const readingOf = letter => ruby[letter]?.reading || '';

// ---------------------------------------------------------------------------
// Answers
// ---------------------------------------------------------------------------

const HIRAGANA_RE = /^[ぁ-ゖー]+$/;
const KATAKANA_RE = /^[ァ-ヺー]+$/;
const JAPANESE_RE = /^[ぁ-ゖァ-ヺー一-鿿々〆]+$/;
const SMALL_RE = /^[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮー]/;

// any dash a keyboard can type (-, full-width, en/em dash, half-width ｰ) is the long vowel mark ー
export const DASHES = /[-－‐‑‒–—―ｰ]/g;
export const fixLongVowel = text => String(text ?? '').replace(DASHES, 'ー');

// trimmed, no inner spaces, full-width letters folded (NFKC keeps kana as they are), dashes as ー
export const cleanAnswer = word => fixLongVowel(String(word ?? '').normalize('NFKC').replace(/\s+/g, '')).slice(0, MAX_ANSWER);

// { ok, reason }: reason is '' | 'empty' | 'script' | 'letter'
// A voiced kana counts for its plain one (が for か, ぱ for は): the usual house rule.
export function checkAnswer(word, letter, mode) {
  const text = cleanAnswer(word);
  if (!text) return { ok: false, reason: 'empty' };

  if (mode === 'kanji') {
    if (!JAPANESE_RE.test(text)) return { ok: false, reason: 'script' };
    return text.includes(letter) ? { ok: true, reason: '' } : { ok: false, reason: 'letter' };
  }

  const script = mode === 'katakana' ? KATAKANA_RE : HIRAGANA_RE;
  if (!script.test(text)) return { ok: false, reason: 'script' };
  if (SMALL_RE.test(text)) return { ok: false, reason: 'letter' };
  const first = text[0];
  return first === letter || baseKana(first) === letter
    ? { ok: true, reason: '' }
    : { ok: false, reason: 'letter' };
}

export const REASON_TEXT = {
  empty: 'Empty',
  script: 'Wrong script',
  letter: 'Doesn\'t match the letter',
};

// Words the app already knows (practice lists). Only a "✓ known word" badge: never rejects anything.
let known = null;
function knownWords() {
  if (known) return known;
  known = new Set();
  const add = value => value && known.add(toHiraganaText(cleanAnswer(value)));
  for (const entry of wordList) { add(entry.word); add(entry.reading); }
  for (const [word, entry] of Object.entries(wordDictionary)) { add(word); add(entry.reading); }
  for (const entry of [...verbs, ...adjectives]) { add(entry.dictionary); add(entry.reading); }
  return known;
}
export const isKnownWord = word => knownWords().has(toHiraganaText(cleanAnswer(word)));

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

// same answer for two players: katakana / hiragana and ー vs vowel don't make it different
const sameKey = word => toHiraganaText(cleanAnswer(word)).replace(/ー/g, '');

// answersByUid: { uid: { colId: word } }
// votesByUid:   { voterUid: { '<uid>|<colId>': true } }  (rejections)
// An answer is out when it fails checkAnswer, or when more than half of the OTHER players reject it.
// With one player (solo) their own rejection counts.
// Returns { cells: { uid: { colId: { word, valid, reason, rejected, rejectVotes, points, repeated } } }, totals: { uid } }
export function scoreRound({ columns, letter, mode, answersByUid, votesByUid = {} }) {
  const uids = Object.keys(answersByUid);
  const cells = {};
  const totals = {};

  const rejectVotes = (uid, colId) => Object.entries(votesByUid)
    .filter(([voter, rejects]) => (uids.length === 1 || voter !== uid) && rejects?.[`${uid}|${colId}`])
    .length;
  const voters = uid => (uids.length === 1 ? 1 : uids.length - 1);

  for (const uid of uids) {
    cells[uid] = {};
    for (const colId of columns) {
      const word = cleanAnswer(answersByUid[uid]?.[colId]);
      const { ok, reason } = checkAnswer(word, letter, mode);
      const votes = rejectVotes(uid, colId);
      cells[uid][colId] = {
        word,
        valid: ok,
        reason,
        rejectVotes: votes,
        rejected: ok && votes * 2 > voters(uid),
      };
    }
  }

  for (const colId of columns) {
    const counts = {};
    for (const uid of uids) {
      const cell = cells[uid][colId];
      if (cell.valid && !cell.rejected) counts[sameKey(cell.word)] = (counts[sameKey(cell.word)] || 0) + 1;
    }
    for (const uid of uids) {
      const cell = cells[uid][colId];
      const good = cell.valid && !cell.rejected;
      cell.repeated = good && counts[sameKey(cell.word)] > 1;
      cell.points = !good ? POINTS.none : cell.repeated ? POINTS.repeated : POINTS.unique;
    }
  }

  for (const uid of uids) {
    totals[uid] = columns.reduce((sum, colId) => sum + cells[uid][colId].points, 0);
  }
  return { cells, totals };
}

// ---------------------------------------------------------------------------
// Solo best scores (localStorage)
// ---------------------------------------------------------------------------

const BEST_KEY = 'jp-games-tutti';

export function loadBest() {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY)) || {};
  } catch {
    return {};
  }
}

// best average points per round, per mode. Returns true when it is a new record.
export function saveBest(mode, average) {
  const best = loadBest();
  if ((best[mode] ?? -1) >= average) return false;
  best[mode] = Math.round(average * 10) / 10;
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(best));
  } catch {
    // ignore privacy-mode errors
  }
  return true;
}
