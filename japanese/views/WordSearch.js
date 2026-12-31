// /games/word-search - ことばさがし: find the kana words hidden in the board.
// This page has the start screen, the setup (solo or host) and the solo game. An online game has its own
// page (views/WordSearchOnline.js), and so has the leaderboard (views/WordSearchLeaderboard.js).
// Solo: the clock counts up (it stops while the tab is hidden) and the best time is kept per settings.
// Puzzle, matching and best times: data/games/wordsearch.js. Selecting: components/WordSearchBoard.js.

import MainHeader from 'components/MainHeader.js';
import WordSearchBoard from 'components/WordSearchBoard.js';
import WordSearchList from 'components/WordSearchList.js';
import CategoryPicker from 'components/CategoryPicker.js';
import PillPicker from 'components/PillPicker.js';
import NumberSettings from 'components/NumberSettings.js';
import OpenGames from 'components/OpenGames.js';
import FoundWords from 'components/FoundWords.js';

import template from 'templates/WordSearch.js';

import { profileStore } from 'store';
import {
  MODES, CLUES, DIFFICULTIES, HINT_SECONDS, ONLINE_SETTINGS, MAX_ROUNDS, RING_COLORS, difficultyOf,
  buildPuzzle, wordsAvailable, textOf, matchWord, loadBest, saveBest, timeText,
} from 'data/games/wordsearch.js';
import { categoriesFor } from 'data/games/word-categories.js';
import { LEVELS, levelsText } from 'data/games/word-levels.js';
import { clampNumber } from 'data/games/number-settings.js';
import { errorText } from 'data/games/sessions.js';
import { wordSearchSessions, createSession, levelsOf } from 'data/games/wordsearch-firebase.js';
import { addStats } from 'data/games/wordsearch-stats.js';

const keyOf = cell => cell.join(',');

export default {
  components: {
    MainHeader,
    WordSearchBoard,
    WordSearchList,
    CategoryPicker,
    PillPicker,
    NumberSettings,
    OpenGames,
    FoundWords,
  },
  data() {
    return {
      MODES,
      CLUES,
      DIFFICULTIES,
      HINT_SECONDS,
      ONLINE_SETTINGS,
      profileStore,
      wordSearchSessions,

      mode: 'hiragana',
      clue: 'kana',
      difficulty: 'easy',
      levelOptions: LEVELS.map(level => ({ id: level, label: level })),
      levels: [], // JLPT; none = every level
      categories: [], // ids; none = every word

      // host only
      online: Object.fromEntries(ONLINE_SETTINGS.map(({ field, fallback }) => [field, fallback])),
      perRound: false, // categories: the same for every round, or chosen for each one
      roundCategories: Array.from({ length: MAX_ROUNDS }, () => []), // kept when the number of rounds changes
      busy: false,
      error: '',

      setupFor: 'solo', // solo | host
      status: 'start', // start | setup | playing | done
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
      return { mode: this.mode, clue: this.clue, difficulty: this.difficulty, levels: this.levels, categories: this.categories };
    },
    // Why the game can't start: the levels and categories leave too few words for the board. '' = it can.
    shortage() {
      const needed = difficultyOf(this.difficulty).words;
      const perRound = this.setupFor === 'host' && this.perRound;
      const choices = perRound ? this.roundCategories.slice(0, this.rounds) : [this.categories];
      for (const [index, categories] of choices.entries()) {
        const found = wordsAvailable({ ...this.settings, categories });
        if (found >= needed) continue;
        const where = perRound ? `Round ${index + 1}: ` : '';
        const what = found ? `only ${found} ${found === 1 ? 'word fits' : 'words fit'}` : 'no words fit';
        const text = `${where}${what} this choice, and the ${this.difficulty} board needs ${needed}. Add a JLPT level${categories.length ? ' or a category' : ''}${this.difficulty === 'easy' ? '' : ', or pick an easier board'}.`;
        return text[0].toUpperCase() + text.slice(1);
      }
      return '';
    },
    // while typing a custom number of rounds, it can be out of range
    rounds() {
      return clampNumber(ONLINE_SETTINGS.find(({ field }) => field === 'rounds'), this.online.rounds);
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
      const available = categoriesFor(this.mode).map(({ id }) => id);
      const keep = ids => ids.filter(id => available.includes(id));
      this.categories = keep(this.categories);
      this.roundCategories = this.roundCategories.map(keep);
    },
  },
  methods: {
    timeText,

    // --- setup ---
    openSetup(kind) {
      this.error = '';
      this.setupFor = kind;
      this.status = 'setup';
    },
    // every level picked is the same as no filter
    setLevels(levels) {
      this.levels = levels.length === LEVELS.length ? [] : levels;
    },
    // start from what was picked for every round
    choosePerRound(value) {
      if (value && this.roundCategories.every(ids => !ids.length)) {
        this.roundCategories = this.roundCategories.map(() => [...this.categories]);
      }
      this.perRound = value;
    },
    async host() {
      for (const row of ONLINE_SETTINGS) this.online[row.field] = clampNumber(row, this.online[row.field]);
      this.busy = true;
      this.error = '';
      try {
        const id = await createSession(profileStore.user, profileStore.playerName, {
          ...this.settings,
          levels: [...this.levels],
          ...this.online,
          roundCategories: this.roundCategories.slice(0, this.rounds).map(ids => [...(this.perRound ? ids : this.categories)]),
        });
        this.$router.push('/games/word-search/' + id);
      } catch (error) {
        console.warn('[wordsearch]', error);
        this.error = errorText(error);
      } finally {
        this.busy = false;
      }
    },
    details(session) {
      return `${difficultyOf(session.difficulty).label} · ${MODES.find(({ id }) => id === session.mode)?.label} · ${levelsText(levelsOf(session))}`;
    },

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
      this.saveUnfinished();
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
      addStats(this.difficulty, { games: 1 });
    },
    onSelect(cells) {
      if (this.status !== 'playing') return;
      const match = matchWord(textOf(this.grid, cells), this.words.filter(({ found }) => !found));
      if (!match) return;

      this.outlines.push({ cells, color: this.foundCount % RING_COLORS });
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
      addStats(this.difficulty, { words: this.foundCount, soloWins: 1, time: Math.max(1, this.seconds) });
    },
    // leaving a board half way: the words found still count for the leaderboard
    saveUnfinished() {
      if (this.status === 'playing' && this.foundCount) addStats(this.difficulty, { words: this.foundCount });
    },
    quit() {
      this.stopClock();
      this.saveUnfinished();
      this.status = 'setup';
    },
  },
  mounted() {
    document.addEventListener('visibilitychange', this.onVisibility);
  },
  beforeUnmount() {
    this.stopClock();
    this.saveUnfinished();
    document.removeEventListener('visibilitychange', this.onVisibility);
  },
  template,
};
