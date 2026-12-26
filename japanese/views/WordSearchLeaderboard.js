// /games/word-search/leaderboard - statistics of every signed-in player, per difficulty.
// Data: data/games/wordsearch-stats.js.

import MainHeader from 'components/MainHeader.js';

import template from 'templates/WordSearchLeaderboard.js';

import { profileStore } from 'store';
import { DIFFICULTIES, timeText } from 'data/games/wordsearch.js';
import { errorText } from 'data/games/sessions.js';
import { TOP, loadTop, loadMine, setHidden, winRate } from 'data/games/wordsearch-stats.js';

const COLUMNS = [
  { id: 'words', label: 'Words found' },
  { id: 'games', label: 'Games played' },
  { id: 'soloWins', label: 'Solo wins' },
  { id: 'onlineWins', label: 'Online wins' },
  { id: 'winRate', label: 'Win rate', fixed: true }, // calculated: Firestore can't sort by it
  { id: 'bestTime', label: 'Best solo time' },
];

export default {
  components: {
    MainHeader,
  },
  data() {
    return {
      TOP,
      COLUMNS,
      DIFFICULTIES,
      profileStore,
      difficulty: 'easy',
      column: 'words',
      rows: [],
      mine: null, // my document, for every difficulty
      hidden: false,
      loading: false,
      busy: false,
      error: '',
    };
  },
  computed: {
    uid() {
      return profileStore.user?.uid || '';
    },
    request() {
      return `${this.uid} ${this.difficulty} ${this.column}`;
    },
    // my row, when it isn't among the ones shown
    myRow() {
      const stats = this.mine?.[this.difficulty];
      if (!stats || this.rows.some(({ uid }) => uid === this.uid)) return null;
      return { uid: this.uid, name: this.mine.name, ...stats };
    },
  },
  watch: {
    request: { immediate: true, handler: 'load' },
  },
  methods: {
    async load() {
      const { request, uid } = this;
      this.error = '';
      this.rows = [];
      if (!uid) return;
      this.loading = true;
      try {
        const [rows, mine] = await Promise.all([loadTop(this.difficulty, this.column), loadMine(uid)]);
        if (request !== this.request) return; // another tab or column was picked meanwhile
        this.rows = rows;
        this.mine = mine.stats;
        this.hidden = mine.hidden;
      } catch (error) {
        console.warn('[leaderboard]', error);
        if (request === this.request) this.error = errorText(error);
      }
      if (request === this.request) this.loading = false;
    },
    async toggleHidden() {
      this.busy = true;
      this.error = '';
      try {
        await setHidden(this.uid, !this.hidden);
        await this.load();
      } catch (error) {
        console.warn('[leaderboard]', error);
        this.error = errorText(error);
      }
      this.busy = false;
    },
    // tied players share the place
    place(row) {
      const index = this.rows.findIndex(other => other[this.column] === row[this.column]);
      return ['🥇', '🥈', '🥉'][index] || index + 1;
    },
    cell(row, id) {
      if (id === 'winRate') return `${winRate(row)}%`;
      if (id === 'bestTime') return row.bestTime ? timeText(row.bestTime) : '–';
      return row[id];
    },
  },
  template,
};
