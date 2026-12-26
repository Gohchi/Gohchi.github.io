// /games/word-search - ことばさがし: find the kana words hidden in the board.
// The clock counts up (it stops while the tab is hidden) and the best time is kept per settings.
// Puzzle, matching and best times: data/games/wordsearch.js. Selecting: components/WordSearchBoard.js.

import MainHeader from 'components/MainHeader.js';
import WordSearchBoard from 'components/WordSearchBoard.js';
import FoundWords from 'components/FoundWords.js';

import template from 'templates/WordSearch.js';

import {
  MODES, CLUES, DIFFICULTIES, HINT_SECONDS,
  buildPuzzle, textOf, matchWord, loadBest, saveBest, timeText,
} from 'data/games/wordsearch.js';
import { categoriesFor } from 'data/games/word-categories.js';
import { COLORS } from 'data/games/kotoba.js';

const keyOf = cell => cell.join(',');

export default {
  components: {
    MainHeader,
    WordSearchBoard,
    FoundWords,
  },
  data() {
    return {
      MODES,
      CLUES,
      DIFFICULTIES,
      HINT_SECONDS,

      mode: 'hiragana',
      clue: 'kana',
      difficulty: 'easy',
      categories: [], // ids; none = every word

      status: 'start', // start | playing | done
      grid: [],
      words: [], // [{ word, reading, meaning, cells, found }]
      outlines: [], // [{ cells, color }] of the found words
      hintFor: null, // the word the last hint points at
      hintsUsed: 0,
      message: '',

      elapsed: 0, // ms played, without the stretch that is running
      runningSince: 0, // 0 = stopped
      now: 0,
      newRecord: false,
    };
  },
  computed: {
    settings() {
      return { mode: this.mode, clue: this.clue, difficulty: this.difficulty, categories: this.categories };
    },
    categoryOptions() {
      return categoriesFor(this.mode);
    },
    best() {
      this.status; // read again after each game, it lives in localStorage
      return loadBest(this.settings);
    },
    foundCount() {
      return this.words.filter(({ found }) => found).length;
    },
    seconds() {
      const running = this.runningSince ? Math.max(0, this.now - this.runningSince) : 0;
      return Math.floor((this.elapsed + running) / 1000) + this.hintsUsed * HINT_SECONDS;
    },
    hints() {
      return this.hintFor ? [keyOf(this.hintFor.cells[0])] : [];
    },
  },
  watch: {
    // not every category has words in both scripts
    mode() {
      this.categories = this.categories.filter(id => this.categoryOptions.some(category => category.id === id));
    },
  },
  methods: {
    timeText,

    // --- clock ---
    runClock() {
      if (this.runningSince) return;
      this.now = Date.now();
      this.runningSince = this.now;
      this.ticker = setInterval(() => { this.now = Date.now(); }, 250);
    },
    stopClock() {
      clearInterval(this.ticker);
      if (!this.runningSince) return;
      this.elapsed += Date.now() - this.runningSince;
      this.runningSince = 0;
    },
    onVisibility() {
      if (this.status !== 'playing') return;
      if (document.hidden) this.stopClock();
      else this.runClock();
    },

    // --- game ---
    start() {
      this.stopClock();
      const { grid, words } = buildPuzzle(this.settings);
      this.grid = grid;
      this.words = words.map(entry => ({ ...entry, found: false }));
      this.outlines = [];
      this.hintFor = null;
      this.hintsUsed = 0;
      this.message = '';
      this.elapsed = 0;
      this.newRecord = false;
      this.status = 'playing';
      this.runClock();
    },
    onSelect(cells) {
      if (this.status !== 'playing') return;
      const match = matchWord(textOf(this.grid, cells), this.words.filter(({ found }) => !found));
      if (!match) return;

      this.outlines.push({ cells, color: this.foundCount % COLORS });
      match.found = true;
      if (this.hintFor === match) this.hintFor = null;
      this.message = `${match.word} · ${match.meaning}`;

      if (this.foundCount === this.words.length) this.finish();
    },
    hint() {
      if (this.hintFor) return; // the last hint is still on the board
      this.hintFor = this.words.find(({ found }) => !found) || null;
      if (!this.hintFor) return;
      this.hintsUsed++;
      this.message = this.clue === 'kana'
        ? `${this.hintFor.word} starts at the marked kana.`
        : `"${this.hintFor.meaning}" starts at the marked kana.`;
    },
    finish() {
      this.stopClock();
      this.newRecord = saveBest(this.settings, this.seconds);
      this.status = 'done';
    },
    quit() {
      this.stopClock();
      this.status = 'start';
    },
  },
  mounted() {
    document.addEventListener('visibilitychange', this.onVisibility);
  },
  beforeUnmount() {
    this.stopClock();
    document.removeEventListener('visibilitychange', this.onVisibility);
  },
  template,
};
