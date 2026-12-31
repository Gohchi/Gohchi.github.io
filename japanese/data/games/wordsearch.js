// ことばさがし (Word Search): kana words hidden in a grid.
// No Vue here: views/WordSearch.js runs the game, components/WordSearchBoard.js draws and selects.
// A cell is [row, col]. One kana per cell: small ゃ / っ and ー get a cell of their own.

import { wordSet } from 'data/games/kotoba.js';
import { categoriesFor, categoryWords } from 'data/games/word-categories.js';
import { levelOf } from 'data/games/word-levels.js';
import { shuffle } from 'tools';

export const MODES = [
  { id: 'hiragana', label: 'Hiragana', jp: 'ひらがな', text: 'Words like さくら or がっこう.' },
  { id: 'katakana', label: 'Katakana', jp: 'カタカナ', text: 'Loanwords like カメラ or ケーキ.' },
];

// what the list of words shows while a word is not found yet
export const CLUES = [
  { id: 'kana', label: 'Kana', text: 'The list shows the word. Look for it on the board.' },
  { id: 'meaning', label: 'Meaning', text: 'The list only shows the English. Remember the word, then find it.' },
];

// [row step, col step]
const FORWARD = [[0, 1], [1, 0]]; // → ↓
const DIAGONAL = [[1, 1], [-1, 1]]; // ↘ ↗
const BACKWARD = [[0, -1], [-1, 0], [-1, -1], [1, -1]]; // ← ↑ ↖ ↙

export const DIFFICULTIES = [
  { id: 'easy', label: 'Easy', size: 8, words: 5, directions: FORWARD, text: '8×8, 5 words. → ↓' },
  { id: 'medium', label: 'Medium', size: 10, words: 8, directions: [...FORWARD, ...DIAGONAL], text: '10×10, 8 words. → ↓ and diagonals' },
  { id: 'hard', label: 'Hard', size: 12, words: 10, directions: [...FORWARD, ...DIAGONAL, ...BACKWARD], text: '12×12, 10 words. Every direction, backwards too' },
];

export const difficultyOf = id => DIFFICULTIES.find(difficulty => difficulty.id === id) || DIFFICULTIES[0];

export const HINT_SECONDS = 15; // added to the clock by each hint (solo only)

// Online games (data/games/number-settings.js). The limits are the same as the Firestore rules.
export const ONLINE_SETTINGS = [
  { field: 'rounds', label: 'Rounds', presets: [1, 3, 5, 8], min: 1, max: 10, step: 1, fallback: 3, unit: '' },
  { field: 'roundSeconds', label: 'Time', presets: [60, 120, 180, 300], min: 30, max: 600, step: 5, fallback: 180, unit: 's' },
  { field: 'maxPlayers', label: 'Players', presets: [2, 4, 8, 16], min: 2, max: 16, step: 1, fallback: 8, unit: '' },
];
export const MAX_ROUNDS = 10;

// Outlines of the found words (.ws-ring-N in games.css): 8 colors, then the same 8 dashed.
export const RING_COLORS = 8;
export const PLAYER_COLORS = 16;
export const ringClass = color => [`ws-ring-${color % RING_COLORS}`, { 'ws-dashed': color >= RING_COLORS }];

const MIN_LENGTH = 3; // two-kana words turn up by accident
const MAX_LENGTH = 5;

const pick = list => list[Math.floor(Math.random() * list.length)];
const reverse = word => [...word].reverse().join('');

// ---------------------------------------------------------------------------
// Puzzle
// ---------------------------------------------------------------------------

const meaningsOf = meaning => meaning.toLowerCase().split(/[,;/]/).map(part => part.trim()).filter(Boolean);

// one inside the other, in any reading direction: finding one would also mark part of the other
const overlaps = (a, b) => a.includes(b) || b.includes(a) || a.includes(reverse(b)) || b.includes(reverse(a));

// the app's words, plus the ones that are only in a category
function allWords(mode) {
  const set = wordSet(mode);
  return [
    ...[...set].map(([word, entry]) => ({ word, ...entry })),
    ...categoryWords(mode, categoriesFor(mode).map(({ id }) => id)).filter(({ word }) => !set.has(word)),
  ];
}

// the words to draw from: every word of the mode, or only the chosen categories and JLPT levels
function poolOf(mode, categories, levels) {
  const words = categories.length ? categoryWords(mode, categories) : allWords(mode);
  return levels.length ? words.filter(entry => levels.includes(levelOf(entry))) : words;
}

// [{ word, reading, meaning }], with no word inside another and no meaning repeated
export function pickWords(mode, count, categories = [], levels = []) {
  const chosen = [];
  const meanings = new Set();

  for (const { word, reading, meaning } of shuffle(poolOf(mode, categories, levels))) {
    if (chosen.length === count) break;
    const length = [...word].length;
    const parts = meaningsOf(meaning);
    if (length < MIN_LENGTH || length > MAX_LENGTH || !parts.length) continue;
    if (parts.some(part => meanings.has(part)) || chosen.some(other => overlaps(other.word, word))) continue;

    parts.forEach(part => meanings.add(part));
    chosen.push({ word, reading, meaning });
  }
  return chosen;
}

// How many words a board of these settings would have: its full number, or fewer when the categories and
// levels leave too little to choose from. Which words fit together is a matter of luck, so it tries a few times.
export function wordsAvailable({ mode, difficulty, categories = [], levels = [] }) {
  const { words: count } = difficultyOf(difficulty);
  let most = 0;
  for (let tries = 0; tries < 20 && most < count; tries++) {
    most = Math.max(most, pickWords(mode, count, categories, levels).length);
  }
  return most;
}

// writes the word on the grid in a random valid place; returns its cells, or null when it doesn't fit
function place(grid, word, directions) {
  const size = grid.length;
  const chars = [...word];
  const options = [];

  for (const [dr, dc] of directions) {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const endR = r + dr * (chars.length - 1);
        const endC = c + dc * (chars.length - 1);
        if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;
        const cells = chars.map((_, i) => [r + dr * i, c + dc * i]);
        // crossing another word is fine on the same kana
        if (cells.every(([y, x], i) => !grid[y][x] || grid[y][x] === chars[i])) options.push(cells);
      }
    }
  }
  if (!options.length) return null;

  const cells = pick(options);
  cells.forEach(([r, c], i) => { grid[r][c] = chars[i]; });
  return cells;
}

// { size, grid: [[kana]], words: [{ word, reading, meaning, cells }] }
export function buildPuzzle({ mode, difficulty, categories = [], levels = [] }) {
  const { size, words: count, directions } = difficultyOf(difficulty);

  // Draws again when a word doesn't fit or a small category gives too few words; both are rare.
  for (let tries = 0; ; tries++) {
    const grid = Array.from({ length: size }, () => Array(size).fill(''));
    const words = pickWords(mode, count, categories, levels).sort((a, b) => b.word.length - a.word.length);
    if (words.length < count && tries < 50) continue;
    const placed = words.map(entry => ({ ...entry, cells: place(grid, entry.word, directions) }));
    if (placed.some(({ cells }) => !cells)) continue;

    // mostly kana of the hidden words, so the words don't stand out
    const own = words.flatMap(({ word }) => [...word]);
    const any = [...wordSet(mode).keys()].flatMap(word => [...word]);
    for (const row of grid) {
      row.forEach((kana, c) => { if (!kana) row[c] = pick(Math.random() < 0.6 ? own : any); });
    }
    return { size, grid, words: shuffle(placed) };
  }
}

// ---------------------------------------------------------------------------
// Selection
// ---------------------------------------------------------------------------

// cells from a to b, snapped to the nearest horizontal, vertical or 45° line and kept on the board
export function lineBetween([r1, c1], [r2, c2], size) {
  const length = Math.max(Math.abs(r2 - r1), Math.abs(c2 - c1));
  if (!length) return [[r1, c1]];

  const angle = Math.round(Math.atan2(r2 - r1, c2 - c1) / (Math.PI / 4)) * (Math.PI / 4);
  const dr = Math.round(Math.sin(angle));
  const dc = Math.round(Math.cos(angle));

  const cells = [];
  for (let i = 0; i <= length; i++) {
    const r = r1 + dr * i;
    const c = c1 + dc * i;
    if (r < 0 || r >= size || c < 0 || c >= size) break;
    cells.push([r, c]);
  }
  return cells;
}

export const textOf = (grid, cells) => cells.map(([r, c]) => grid[r][c]).join('');

// the word the text spells, from either end. By text, so a copy made by the filler counts too.
export const matchWord = (text, words) => words.find(({ word }) => word === text || word === reverse(text)) || null;

// ---------------------------------------------------------------------------
// Best times (seconds, this device)
// ---------------------------------------------------------------------------

const BEST_KEY = 'jp-games-wordsearch';
// categories and levels change how hard it is, so each choice of them has its own best time
const bestId = ({ mode, difficulty, clue, categories = [], levels = [] }) => (
  [mode, difficulty, clue, ...[...categories].sort(), ...[...levels].sort()].join('-')
);

function readBest() {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY)) || {};
  } catch {
    return {};
  }
}

export const loadBest = settings => readBest()[bestId(settings)] ?? null;

// true when it is a new record for these settings
export function saveBest(settings, seconds) {
  const best = readBest();
  const id = bestId(settings);
  if (best[id] != null && best[id] <= seconds) return false;
  best[id] = seconds;
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(best));
  } catch {
    // ignore privacy-mode errors
  }
  return true;
}

export const timeText = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
