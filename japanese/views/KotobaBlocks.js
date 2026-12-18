// ことばブロック (Kotoba Blocks, #/games/kotoba-blocks): falling pieces with characters.
// Spell a word along a row (left -> right) or a column (top -> bottom) and it clears. Full rows clear too.
// Rules: data/games/kotoba.js. Board: components/BlockBoard.js.

import MainHeader from 'components/MainHeader.js';
import BlockBoard from 'components/BlockBoard.js';
import FoundWords from 'components/FoundWords.js';
import template from 'templates/KotobaBlocks.js';

import {
  MODES, COLS, ROWS, MIN_WORD, MAX_WORD, WORDS_PER_LEVEL,
  wordSet, createFeeder, nextPiece, emptyBoard, collides, moved, rotateWithKicks, dropDistance, lockPiece,
  findWords, fullRows, clearBoard, levelFor, fallDelay, wordPoints, rowPoints, loadBest, saveBest,
} from 'data/games/kotoba.js';

const FLASH_MS = 320;
const TOAST_MS = 2200;

export default {
  components: {
    MainHeader,
    BlockBoard,
    FoundWords,
  },
  data() {
    return {
      MODES, COLS, ROWS, MIN_WORD, MAX_WORD, WORDS_PER_LEVEL,
      mode: 'hiragana',
      status: 'start', // start | playing | paused | over
      board: emptyBoard(),
      piece: null,
      next: null,
      score: 0,
      found: [], // [{ word, reading, meaning }] in order
      lines: 0,
      flash: [],
      toast: null,
      upcoming: [],
      best: loadBest(),
      newRecord: false,
    };
  },
  computed: {
    level() {
      return levelFor(this.found.length);
    },
    ghostDrop() {
      return this.piece ? dropDistance(this.board, this.piece) : 0;
    },
    modeInfo() {
      return MODES.find(mode => mode.id === this.mode);
    },
    wordCount() {
      return wordSet(this.mode).size;
    },
    nextBoard() {
      // the next piece on a small 2 x 4 board
      const board = Array.from({ length: 2 }, () => Array(4).fill(null));
      if (!this.next) return board;
      for (const b of this.next.blocks) if (b.r < 2 && b.c < 4) board[b.r][b.c] = { ch: b.ch, color: this.next.color };
      return board;
    },
    uniqueFound() {
      const seen = new Map();
      this.found.forEach((entry, index) => {
        const item = seen.get(entry.word) || { ...entry, times: 0 };
        item.times++;
        item.last = index;
        seen.set(entry.word, item);
      });
      return [...seen.values()];
    },
    // while playing: the latest word first
    recentFound() {
      return [...this.uniqueFound].sort((a, b) => b.last - a.last);
    },
  },
  mounted() {
    this.onKey = event => this.handleKey(event);
    this.onVisibility = () => { if (document.hidden && this.status === 'playing') this.pause(); };
    window.addEventListener('keydown', this.onKey);
    document.addEventListener('visibilitychange', this.onVisibility);
  },
  unmounted() {
    this.stopTimers();
    window.removeEventListener('keydown', this.onKey);
    document.removeEventListener('visibilitychange', this.onVisibility);
  },
  methods: {
    // ---------- game flow ----------
    start() {
      this.stopTimers();
      this.feeder = createFeeder(this.mode);
      this.pieceCount = 0;
      this.board = emptyBoard();
      this.score = 0;
      this.found = [];
      this.lines = 0;
      this.flash = [];
      this.toast = null;
      this.newRecord = false;
      this.next = nextPiece(this.feeder, this.pieceCount++);
      this.status = 'playing';
      this.spawn();
    },
    spawn() {
      this.piece = this.next;
      this.next = nextPiece(this.feeder, this.pieceCount++);
      this.upcoming = this.feeder.upcomingWords();
      if (collides(this.board, this.piece)) return this.gameOver();
      this.schedule();
    },
    schedule() {
      clearTimeout(this.fallTimer);
      if (this.status !== 'playing' || !this.piece) return;
      this.fallTimer = setTimeout(() => this.tick(), fallDelay(this.level));
    },
    tick() {
      if (this.status !== 'playing' || !this.piece) return;
      if (!collides(this.board, this.piece, 1, 0)) {
        this.piece = moved(this.piece, 1, 0);
        this.schedule();
      } else {
        this.lock();
      }
    },
    lock() {
      clearTimeout(this.fallTimer);
      this.board = lockPiece(this.board, this.piece, this.pieceCount);
      this.piece = null;
      this.resolve(1);
    },
    // find words and full rows, flash them, clear them (full rows move the rows above down), and look again (combo)
    resolve(combo) {
      const words = findWords(this.board, wordSet(this.mode));
      const rows = fullRows(this.board);
      if (!words.length && !rows.length) return this.spawn();

      const keys = new Set();
      for (const { cells } of words) for (const [r, c] of cells) keys.add(`${r},${c}`);
      for (const r of rows) for (let c = 0; c < COLS; c++) keys.add(`${r},${c}`);
      this.flash = [...keys];

      this.resolveTimer = setTimeout(() => {
        if (this.status === 'over') return;
        const set = wordSet(this.mode);
        for (const { word } of words) {
          this.score += wordPoints(word, this.level, combo);
          this.found.push({ word, ...set.get(word) });
        }
        if (rows.length) {
          this.score += rowPoints(rows.length, this.level, combo);
          this.lines += rows.length;
        }
        if (words.length) this.showToast(words.at(-1).word, combo);

        this.board = clearBoard(this.board, [...keys].map(key => key.split(',').map(Number)), rows);
        this.flash = [];
        this.resolve(combo + 1);
      }, FLASH_MS);
    },
    gameOver() {
      this.stopTimers();
      this.piece = null;
      this.status = 'over';
      this.newRecord = this.score > 0 && saveBest(this.mode, this.score);
      this.best = loadBest();
    },
    pause() {
      if (this.status !== 'playing') return;
      this.status = 'paused';
      clearTimeout(this.fallTimer);
    },
    resume() {
      if (this.status !== 'paused') return;
      this.status = 'playing';
      this.schedule();
    },
    togglePause() {
      if (this.status === 'playing') this.pause();
      else this.resume();
    },
    quit() {
      this.stopTimers();
      this.piece = null;
      this.status = 'start';
    },
    stopTimers() {
      clearTimeout(this.fallTimer);
      clearTimeout(this.resolveTimer);
      clearTimeout(this.toastTimer);
    },
    showToast(word, combo) {
      const info = wordSet(this.mode).get(word) || {};
      this.toast = { word, reading: info.reading !== word ? info.reading : '', meaning: info.meaning, combo };
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => { this.toast = null; }, TOAST_MS);
    },

    // ---------- controls ----------
    left() { this.shift(-1); },
    right() { this.shift(1); },
    shift(dc) {
      if (!this.canMove()) return;
      if (!collides(this.board, this.piece, 0, dc)) this.piece = moved(this.piece, 0, dc);
    },
    turn() {
      if (!this.canMove()) return;
      const turned = rotateWithKicks(this.board, this.piece);
      if (turned) this.piece = turned;
    },
    softDrop() {
      if (!this.canMove()) return;
      if (!collides(this.board, this.piece, 1, 0)) {
        this.piece = moved(this.piece, 1, 0);
        this.score += 1;
        this.schedule();
      } else {
        this.lock();
      }
    },
    hardDrop() {
      if (!this.canMove()) return;
      const distance = dropDistance(this.board, this.piece);
      this.piece = moved(this.piece, distance, 0);
      this.score += distance * 2;
      this.lock();
    },
    canMove() {
      return this.status === 'playing' && Boolean(this.piece);
    },
    handleKey(event) {
      if (this.status !== 'playing' && this.status !== 'paused') return;
      if (event.target?.closest?.('input, textarea, select, dialog')) return;
      const actions = {
        ArrowLeft: this.left,
        ArrowRight: this.right,
        ArrowDown: this.softDrop,
        ArrowUp: this.turn,
        x: this.turn,
        X: this.turn,
        ' ': this.hardDrop,
        p: this.togglePause,
        P: this.togglePause,
        Escape: this.togglePause,
      };
      const action = actions[event.key];
      if (!action) return;
      event.preventDefault();
      if (this.status === 'paused' && !['p', 'P', 'Escape'].includes(event.key)) return;
      action();
    },
  },
  template,
}
