// ことばブロック (Kotoba Blocks): falling pieces whose blocks carry characters.
// A row (left -> right) or a column (top -> bottom, like tategaki) that spells a known word clears,
// and so does a full row. No Vue here: views/KotobaBlocks.js runs the loop and draws.

import wordList, { words as wordDictionary } from 'data/words.js';
import verbs from 'data/verbs.js';
import adjectives from 'data/adjectives.js';
import { KATAKANA_WORDS, KANJI_WORDS } from 'data/games/kotoba-words.js';

export const COLS = 8;
export const ROWS = 14;
export const MIN_WORD = 2;
export const MAX_WORD = 5;

export const MODES = [
  { id: 'hiragana', label: 'Hiragana', jp: 'ひらがな', text: 'Blocks carry hiragana. Spell words like ねこ or さくら.' },
  { id: 'katakana', label: 'Katakana', jp: 'カタカナ', text: 'Blocks carry katakana (and ー). Spell loanwords like パン or ゲーム.' },
  { id: 'kanji', label: 'Kanji', jp: 'かんじ', text: 'Blocks carry kanji and kana. Spell words like 学校 or 電車.' },
];

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

const HIRAGANA_RE = /^[ぁ-ゖ]+$/;
const KATAKANA_RE = /^[ァ-ヺー]+$/;
const KANJI_RE = /[一-鿿々]/;
const JAPANESE_RE = /^[ぁ-ゖァ-ヺー一-鿿々]+$/;

const sizeOk = word => [...word].length >= MIN_WORD && [...word].length <= MAX_WORD;

// furigana entries (data/kanji.js) that are only the start of a word not in the verb / adjective lists
const STEMS = ['素晴', '手伝', '今週何']; // 素晴らしい, 手伝う, 今週何曜日

const sets = {};

// Map(word -> { reading, meaning, level }) for a mode, built once. The level only when its list has one.
export function wordSet(mode) {
  if (sets[mode]) return sets[mode];
  const set = new Map();
  const add = (word, reading, meaning, level) => {
    if (!word || set.has(word) || !sizeOk(word)) return;
    const fits = mode === 'hiragana' ? HIRAGANA_RE.test(word)
      : mode === 'katakana' ? KATAKANA_RE.test(word)
        : KANJI_RE.test(word) && JAPANESE_RE.test(word);
    if (fits) set.set(word, { reading: reading || word, meaning: meaning || '', level });
  };

  // Single-kanji entries carry the reading the kanji has inside other words (選 = えら, 同 = おな):
  // as words they would be fragments, so they are left out. The furigana dictionary also holds
  // conjugated pieces (分かり, 来て, 間に): only its whole words count (ending in kanji, or お…さん).
  // Kanji runs that are only the stem of a verb / adjective (素晴 of 素晴らしい) are fragments too.
  const wholeWord = word => KANJI_RE.test(word.at(-1)) || word.endsWith('さん');
  const inflected = [...verbs, ...adjectives].map(entry => entry.dictionary);
  const isStem = word => STEMS.includes(word)
    || inflected.some(full => full !== word && full.startsWith(word) && HIRAGANA_RE.test(full[word.length]));
  const entries = [
    ...wordList
      .filter(entry => entry.type !== 'kanji' || ([...entry.word].length > 1 && !isStem(entry.word)))
      .map(entry => [entry.word, entry.reading, entry.meaning, entry.level]),
    ...Object.entries(wordDictionary)
      .filter(([word]) => wholeWord(word))
      .map(([word, entry]) => [word, entry.reading, (entry.eng || []).join(', '), entry.JLPT_level]),
    ...[...verbs, ...adjectives].map(entry => [entry.dictionary, entry.reading, entry.meaning, entry.level]),
    ...KATAKANA_WORDS,
    ...KANJI_WORDS,
  ];
  for (const [word, reading, meaning, level] of entries) {
    add(word, reading, meaning, level);
    // hiragana mode also takes the reading of kanji words (学校 -> がっこう)
    if (mode === 'hiragana' && reading && KANJI_RE.test(word)) add(reading, reading, meaning, level);
  }
  sets[mode] = set;
  return set;
}

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------

// [row, col] of each block. Smaller pieces are more common, so words stay buildable.
export const SHAPES = [
  { id: 'd2', weight: 3, blocks: [[0, 0], [0, 1]] },
  { id: 'i3', weight: 3, blocks: [[0, 0], [0, 1], [0, 2]] },
  { id: 'l3', weight: 2, blocks: [[0, 0], [1, 0], [1, 1]] },
  { id: 'i4', weight: 2, blocks: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  { id: 'o4', weight: 1, blocks: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  { id: 't4', weight: 1, blocks: [[0, 0], [0, 1], [0, 2], [1, 1]] },
  { id: 'l4', weight: 1, blocks: [[0, 0], [0, 1], [0, 2], [1, 0]] },
  { id: 'j4', weight: 1, blocks: [[0, 0], [0, 1], [0, 2], [1, 2]] },
  { id: 's4', weight: 1, blocks: [[0, 1], [0, 2], [1, 0], [1, 1]] },
  { id: 'z4', weight: 1, blocks: [[0, 0], [0, 1], [1, 1], [1, 2]] },
];
export const COLORS = 6; // pieces cycle through .kb-color-0 ... 5 (games.css)

const TOTAL_WEIGHT = SHAPES.reduce((sum, shape) => sum + shape.weight, 0);
function randomShape() {
  let roll = Math.random() * TOTAL_WEIGHT;
  for (const shape of SHAPES) {
    roll -= shape.weight;
    if (roll < 0) return shape;
  }
  return SHAPES[0];
}

// top-left at 0,0
const normalize = blocks => {
  const minR = Math.min(...blocks.map(b => b.r));
  const minC = Math.min(...blocks.map(b => b.c));
  return blocks.map(b => ({ ...b, r: b.r - minR, c: b.c - minC }));
};

export const widthOf = piece => Math.max(...piece.blocks.map(b => b.c)) + 1;

// a piece: { blocks: [{ r, c, ch }], row, col, color }. Characters go left -> right, top -> bottom,
// so a flat piece spells its characters in order.
export function makePiece(shape, chars, color) {
  const order = [...shape.blocks].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const blocks = order.map(([r, c], index) => ({ r, c, ch: chars[index] }));
  const piece = { blocks, row: 0, col: 0, color };
  piece.col = Math.floor((COLS - widthOf(piece)) / 2);
  return piece;
}

// clockwise; each character stays on its block
export function rotate(piece) {
  const height = Math.max(...piece.blocks.map(b => b.r)) + 1;
  const blocks = normalize(piece.blocks.map(b => ({ ...b, r: b.c, c: height - 1 - b.r })));
  return { ...piece, blocks };
}

export const emptyBoard = () => Array.from({ length: ROWS }, () => Array(COLS).fill(null));

export const cellsOf = (piece, dr = 0, dc = 0) =>
  piece.blocks.map(b => ({ r: piece.row + b.r + dr, c: piece.col + b.c + dc, ch: b.ch }));

export function collides(board, piece, dr = 0, dc = 0) {
  return cellsOf(piece, dr, dc).some(({ r, c }) => c < 0 || c >= COLS || r >= ROWS || (r >= 0 && board[r][c]));
}

export const moved = (piece, dr, dc) => ({ ...piece, row: piece.row + dr, col: piece.col + dc });

// rotate, shifting up to 3 columns when it hits a wall or a block (a long piece by the wall); null if it cannot turn
export function rotateWithKicks(board, piece) {
  const turned = rotate(piece);
  for (const dc of [0, -1, 1, -2, 2, -3, 3]) {
    if (!collides(board, turned, 0, dc)) return moved(turned, 0, dc);
  }
  return null;
}

// how many rows it can still fall
export function dropDistance(board, piece) {
  let distance = 0;
  while (!collides(board, piece, distance + 1, 0)) distance++;
  return distance;
}

// writes the piece on the board (a new board). Blocks above the top are lost.
export function lockPiece(board, piece, id) {
  const next = board.map(row => row.slice());
  for (const { r, c, ch } of cellsOf(piece)) {
    if (r >= 0) next[r][c] = { ch, color: piece.color, id };
  }
  return next;
}

// ---------------------------------------------------------------------------
// Words on the board
// ---------------------------------------------------------------------------

// every stretch of filled cells along one line: [[{ r, c, ch }...]...]
function stretches(line) {
  const out = [];
  let run = [];
  for (const cell of line) {
    if (cell.ch) run.push(cell);
    else if (run.length) { out.push(run); run = []; }
  }
  if (run.length) out.push(run);
  return out;
}

// [{ word, cells: [[r, c]...], dir: 'row' | 'col' }]
// In each stretch, from left (top) to right (bottom), the longest word starting there wins.
export function findWords(board, set) {
  const lines = [];
  for (let r = 0; r < ROWS; r++) {
    lines.push({ dir: 'row', cells: board[r].map((cell, c) => ({ r, c, ch: cell?.ch })) });
  }
  for (let c = 0; c < COLS; c++) {
    lines.push({ dir: 'col', cells: board.map((row, r) => ({ r, c, ch: row[c]?.ch })) });
  }

  const found = [];
  for (const { dir, cells } of lines) {
    for (const run of stretches(cells)) {
      let i = 0;
      while (i < run.length) {
        let hit = 0;
        for (let length = Math.min(MAX_WORD, run.length - i); length >= MIN_WORD; length--) {
          const word = run.slice(i, i + length).map(cell => cell.ch).join('');
          if (set.has(word)) { hit = length; break; }
        }
        if (hit) {
          const part = run.slice(i, i + hit);
          found.push({ word: part.map(cell => cell.ch).join(''), cells: part.map(({ r, c }) => [r, c]), dir });
          i += hit;
        } else {
          i++;
        }
      }
    }
  }
  return found;
}

export const fullRows = board => board
  .map((row, r) => (row.every(Boolean) ? r : -1))
  .filter(r => r >= 0);

// Empties the cells of the words found; the blocks above stay where they are (holes are left).
// Full rows are taken out and the rows above them move down one row each, as in the classic genre.
export function clearBoard(board, cells, rows = []) {
  const next = board.map(row => row.slice());
  for (const [r, c] of cells) next[r][c] = null;
  const kept = next.filter((row, r) => !rows.includes(r));
  return [...Array.from({ length: ROWS - kept.length }, () => Array(COLS).fill(null)), ...kept];
}

// ---------------------------------------------------------------------------
// Characters: mostly target words, in order, so they can actually be built
// ---------------------------------------------------------------------------

const WORD_SHARE = 0.7;

export function createFeeder(mode) {
  const words = [...wordSet(mode).keys()];
  const queue = [];
  const targets = []; // words being dealt right now, newest last

  const randomWord = () => words[Math.floor(Math.random() * words.length)];

  function refill() {
    if (Math.random() < WORD_SHARE) {
      const word = randomWord();
      queue.push(...word);
      targets.push(word);
      if (targets.length > 3) targets.shift();
    } else {
      const word = randomWord();
      const chars = [...word];
      queue.push(chars[Math.floor(Math.random() * chars.length)]);
    }
  }

  return {
    take(count) {
      while (queue.length < count) refill();
      return queue.splice(0, count);
    },
    upcomingWords: () => [...targets].reverse(),
  };
}

export function nextPiece(feeder, color) {
  const shape = randomShape();
  return makePiece(shape, feeder.take(shape.blocks.length), color % COLORS);
}

// ---------------------------------------------------------------------------
// Score and speed
// ---------------------------------------------------------------------------

export const WORDS_PER_LEVEL = 8;
export const levelFor = wordsFound => 1 + Math.floor(wordsFound / WORDS_PER_LEVEL);
export const fallDelay = level => Math.max(120, 800 - (level - 1) * 70);
export const wordPoints = (word, level, combo) => [...word].length ** 2 * 10 * level * combo;
export const rowPoints = (rows, level, combo) => rows * 50 * level * combo;

const BEST_KEY = 'jp-games-kotoba';

export function loadBest() {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY)) || {};
  } catch {
    return {};
  }
}

// true when it is a new record for the mode
export function saveBest(mode, score) {
  const best = loadBest();
  if ((best[mode] ?? 0) >= score) return false;
  best[mode] = score;
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(best));
  } catch {
    // ignore privacy-mode errors
  }
  return true;
}
