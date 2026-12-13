// Tutti Frutti (#/games/tutti-frutti): solo games here in the browser, online games through Firestore.
//   /games/tutti-frutti       start screen: play solo, host a game, open games to join
//   /games/tutti-frutti/:id   an online session (lobby -> rounds -> review -> final ranking)
// Rules and scoring: data/games/tutti.js. Firestore: data/games/tutti-firebase.js.

import MainHeader from 'components/MainHeader.js';
import GameTimer from 'components/GameTimer.js';
import TuttiAnswerGrid from 'components/TuttiAnswerGrid.js';
import TuttiReviewTable from 'components/TuttiReviewTable.js';
import template from 'templates/TuttiFrutti.js';

import { profileStore } from 'store';
import { ALL_COLUMNS, DEFAULT_COLUMNS, MAX_COLUMNS, columnOf } from 'data/games/tutti-columns.js';
import {
  MODES, KANJI_LEVELS, NUMBER_SETTINGS, clampSetting, defaultOf, maxPlayersOf,
  modeOf, drawLetter, readingOf, cleanAnswer, scoreRound, loadBest, saveBest,
} from 'data/games/tutti.js';
import {
  watchOpenSessions, createSession, joinSession, leaveSession, removePlayer, deleteSession,
  watchSession, startRound, stopRound, finishReview, playAgain, saveAnswers, saveVotes, watchRound,
} from 'data/games/tutti-firebase.js';

const SOLO = 'me';
const SAVE_DELAY = 600;

const defaultSettings = () => ({
  mode: 'hiragana',
  kanjiLevel: 'N5',
  columns: [...DEFAULT_COLUMNS],
  rounds: 3,
  roundSeconds: 90,
  maxPlayers: 8,
});

const errorText = error => {
  if (error?.code === 'permission-denied') return 'Firestore refused it (are the game rules deployed?).';
  if (error?.code === 'unavailable') return 'You seem to be offline.';
  return error?.message || 'Something went wrong.';
};

export default {
  props: {
    id: String, // online session id
  },
  components: {
    MainHeader,
    GameTimer,
    TuttiAnswerGrid,
    TuttiReviewTable,
  },
  data() {
    return {
      MODES, KANJI_LEVELS, ALL_COLUMNS, MAX_COLUMNS,
      profileStore,
      settings: defaultSettings(),
      setupFor: '', // '' | 'solo' | 'host'
      custom: { rounds: '', roundSeconds: '', maxPlayers: '' }, // text of the custom fields ('' = a preset is chosen)
      busy: false,
      error: '',

      // start screen
      openSessions: [],
      openLoaded: false,

      // solo game
      solo: null, // { settings, n, letter, used, endsAt, status: 'playing'|'review'|'finished', history }
      best: loadBest(),
      newRecord: false,

      // online game
      session: undefined, // undefined = loading, null = gone
      answers: {}, // mine, this round
      roundAnswers: {}, // { uid: answers } in review
      roundVotes: {}, // { uid: rejects } in review
      myRejects: {}, // { '<uid>|<col>': true } (solo too)
    };
  },
  computed: {
    user() {
      return profileStore.user;
    },
    uid() {
      return this.user?.uid || '';
    },
    playerName() {
      return (profileStore.profile.displayName || this.user?.displayName || 'Player').trim().slice(0, 30);
    },
    authBusy() {
      return profileStore.authBusy;
    },

    // which screen to show
    screen() {
      if (this.id) {
        if (!this.user) return this.authBusy ? 'loading' : 'signin'; // the rules only let signed-in players read games
        if (this.session === undefined) return 'loading';
        if (this.session === null) return 'gone';
        const member = this.session.playerUids.includes(this.uid);
        if (this.session.status === 'lobby') return 'lobby';
        if (!member) return 'closed';
        return this.session.status === 'playing' ? 'round' : this.session.status;
      }
      if (this.solo) return 'solo-' + this.solo.status;
      if (this.setupFor) return 'setup';
      return 'start';
    },

    // the game being played, solo or online, in the same shape
    game() {
      if (this.solo) {
        return {
          mode: this.solo.settings.mode,
          columns: this.solo.settings.columns,
          rounds: this.solo.settings.rounds,
          n: this.solo.n,
          letter: this.solo.letter,
          endsAt: this.solo.endsAt,
        };
      }
      const session = this.session;
      if (!session) return null;
      return {
        mode: session.mode,
        columns: session.columns,
        rounds: session.rounds,
        n: session.round?.n || 0,
        letter: session.round?.letter || '',
        endsAt: (session.round?.startedAt || 0) + session.roundSeconds * 1000,
      };
    },
    letterReading() {
      return this.game?.mode === 'kanji' ? readingOf(this.game.letter) : '';
    },
    modeInfo() {
      return modeOf(this.game?.mode || this.settings.mode);
    },
    allFilled() {
      return Boolean(this.game) && this.game.columns.every(id => cleanAnswer(this.answers[id]));
    },

    isHost() {
      return Boolean(this.session) && this.session.hostUid === this.uid;
    },
    isMember() {
      return Boolean(this.session) && this.session.playerUids.includes(this.uid);
    },
    players() {
      if (this.solo) return [{ uid: SOLO, name: this.playerName || 'You' }];
      if (!this.session) return [];
      return this.session.playerUids.map(uid => ({
        uid,
        name: this.session.players[uid]?.name || '?',
        score: this.session.players[uid]?.score || 0,
        host: uid === this.session.hostUid,
      }));
    },
    ranking() {
      return [...this.players].sort((a, b) => b.score - a.score);
    },
    stoppedByName() {
      const round = this.session?.round;
      if (!round?.stoppedBy) return '';
      if (round.reason === 'time') return 'Time is up';
      return `${this.session.players[round.stoppedBy]?.name || 'Someone'} said STOP`;
    },

    // review scores (solo: my answers + my own rejections)
    review() {
      if (!this.game) return { cells: {}, totals: {} };
      const answersByUid = this.solo
        ? { [SOLO]: this.answers }
        : Object.fromEntries(this.session.playerUids.map(uid => [uid, this.roundAnswers[uid] || {}]));
      const votesByUid = this.solo
        ? { [SOLO]: this.myRejects }
        : { ...this.roundVotes, [this.uid]: this.myRejects };
      return scoreRound({
        columns: this.game.columns,
        letter: this.game.letter,
        mode: this.game.mode,
        answersByUid,
        votesByUid,
      });
    },
    isLastRound() {
      return this.game && this.game.n >= this.game.rounds;
    },
    soloTotal() {
      return this.solo ? this.solo.history.reduce((sum, round) => sum + round.total, 0) : 0;
    },
  },
  watch: {
    id: {
      immediate: true,
      handler() {
        this.leaveScreen();
        if (this.id && this.uid) this.openSession();
      },
    },
    uid() {
      if (!this.id) return this.watchLobby();
      this.leaveScreen();
      if (this.uid) this.openSession();
    },
    'session.status'(status, before) {
      if (!this.session) return;
      if (status === 'playing') this.enterRound();
      if (status === 'review') this.enterReview();
      if (before === 'playing' && status !== 'playing') this.flushAnswers();
    },
    'session.round.n'() {
      if (this.session?.status === 'playing') this.enterRound();
    },
  },
  mounted() {
    if (!this.id) this.watchLobby();
  },
  unmounted() {
    this.leaveScreen();
    this.stopLobby();
  },
  methods: {
    columnOf,
    maxPlayersOf,
    signIn() {
      profileStore.signIn();
    },

    // ---------- setup ----------
    openSetup(kind) {
      this.error = '';
      this.setupFor = kind;
    },
    toggleColumn(id) {
      const columns = this.settings.columns;
      if (columns.includes(id)) {
        if (columns.length > 1) this.settings.columns = columns.filter(column => column !== id);
      } else if (columns.length < MAX_COLUMNS) {
        this.settings.columns = [...columns, id];
      }
    },
    resetColumns() {
      this.settings.columns = [...DEFAULT_COLUMNS];
    },
    // rounds / time / players: the solo setup has no player count
    numberRows() {
      return NUMBER_SETTINGS.filter(row => !row.online || this.setupFor === 'host');
    },
    pickPreset(field, value) {
      this.settings[field] = value;
      this.custom[field] = '';
    },
    isPreset(row, value) {
      return this.custom[row.field] === '' && this.settings[row.field] === value;
    },
    setCustom(field, text) {
      this.custom[field] = text;
      if (text === '') this.settings[field] = defaultOf(field); // emptied: back to the default preset
      else if (Number(text) > 0) this.settings[field] = Number(text);
    },
    // a custom value out of range snaps to the nearest allowed one (on leaving the field, and on Start)
    fixCustom() {
      for (const { field } of NUMBER_SETTINGS) {
        this.settings[field] = clampSetting(field, this.settings[field]);
        if (this.custom[field] !== '') this.custom[field] = String(this.settings[field]);
      }
    },
    confirmSetup() {
      this.fixCustom();
      if (this.setupFor === 'solo') this.startSolo();
      else this.hostGame();
    },

    // ---------- solo ----------
    startSolo() {
      const settings = JSON.parse(JSON.stringify(this.settings));
      this.solo = { settings, n: 0, letter: '', used: [], endsAt: 0, status: 'playing', history: [] };
      this.newRecord = false;
      this.nextSoloRound();
    },
    nextSoloRound() {
      const solo = this.solo;
      const letter = drawLetter(solo.settings.mode, solo.used, solo.settings);
      solo.used.push(letter);
      solo.n += 1;
      solo.letter = letter;
      solo.endsAt = Date.now() + solo.settings.roundSeconds * 1000;
      solo.status = 'playing';
      this.answers = {};
      this.myRejects = {};
      this.focusFirst();
    },
    stopSolo() {
      if (this.solo?.status === 'playing') this.solo.status = 'review';
    },
    finishSoloReview() {
      const solo = this.solo;
      solo.history.push({ n: solo.n, letter: solo.letter, total: this.review.totals[SOLO] || 0 });
      if (solo.n >= solo.settings.rounds) {
        solo.status = 'finished';
        this.newRecord = saveBest(solo.settings.mode, this.soloTotal / solo.history.length);
        this.best = loadBest();
      } else {
        this.nextSoloRound();
      }
    },
    quitSolo() {
      this.solo = null;
      this.setupFor = '';
    },

    // ---------- shared round / review ----------
    onTimeUp() {
      if (this.solo) this.stopSolo();
      else if (this.session?.status === 'playing') this.pressStop('time');
    },
    pressStop(reason = 'stop') {
      if (this.solo) return this.stopSolo();
      this.flushAnswers();
      this.run(() => stopRound(this.id, this.uid, reason));
    },
    toggleReject(key) {
      this.myRejects = { ...this.myRejects };
      if (this.myRejects[key]) delete this.myRejects[key];
      else this.myRejects[key] = true;
      if (!this.solo) this.run(() => saveVotes(this.id, this.game.n, this.uid, this.myRejects), { quiet: true });
    },
    focusFirst() {
      this.$nextTick(() => this.$el.querySelector?.('.tutti-grid input')?.focus());
    },

    // ---------- online: lobby ----------
    async watchLobby() {
      this.stopLobby();
      if (!this.uid) return;
      try {
        this.unsubLobby = await watchOpenSessions(sessions => {
          this.openSessions = sessions;
          this.openLoaded = true;
        }, error => {
          this.openLoaded = true;
          this.error = errorText(error);
        });
      } catch (error) {
        this.openLoaded = true;
        this.error = errorText(error);
      }
    },
    stopLobby() {
      this.unsubLobby?.();
      this.unsubLobby = null;
    },
    async hostGame() {
      const settings = JSON.parse(JSON.stringify(this.settings));
      await this.run(async () => {
        const id = await createSession(this.user, this.playerName, settings);
        this.setupFor = '';
        this.$router.push('/games/tutti-frutti/' + id);
      });
    },
    join(id) {
      this.run(async () => {
        await joinSession(id, this.user, this.playerName);
        if (this.id !== id) this.$router.push('/games/tutti-frutti/' + id);
      });
    },
    leave() {
      this.run(async () => {
        if (this.isHost) await deleteSession(this.id);
        else await leaveSession(this.id, this.uid);
        this.$router.push('/games/tutti-frutti');
      });
    },
    kick(uid) {
      this.run(() => removePlayer(this.id, uid));
    },
    start() {
      const session = this.session;
      const letter = drawLetter(session.mode, session.usedLetters || [], session);
      this.run(() => startRound(this.id, session, letter));
    },
    nextRound() {
      const session = this.session;
      const next = this.isLastRound ? null : drawLetter(session.mode, session.usedLetters || [], session);
      this.run(() => finishReview(this.id, session, this.review.totals, next));
    },
    again() {
      this.run(() => playAgain(this.id, this.session));
    },

    // ---------- online: session ----------
    async openSession() {
      this.session = undefined;
      this.roundShown = 0;
      try {
        this.unsubSession = await watchSession(this.id, session => {
          this.session = session;
        }, error => {
          this.error = errorText(error);
          if (this.session === undefined) this.session = null;
        });
      } catch (error) {
        this.error = errorText(error);
        this.session = null;
      }
    },
    leaveScreen() {
      this.unsubSession?.();
      this.unsubSession = null;
      this.stopRoundWatch();
      clearTimeout(this.saveTimer);
      this.session = undefined;
      this.roundShown = 0;
      this.answers = {};
      this.myRejects = {};
      this.error = '';
    },
    stopRoundWatch() {
      this.unsubAnswers?.();
      this.unsubVotes?.();
      this.unsubAnswers = this.unsubVotes = null;
    },
    enterRound() {
      if (this.roundShown === this.session.round.n) return;
      this.roundShown = this.session.round.n;
      this.stopRoundWatch();
      this.answers = {};
      this.myRejects = {};
      this.roundAnswers = {};
      this.roundVotes = {};
      this.focusFirst();
    },
    async enterReview() {
      if (!this.isMember) return;
      this.stopRoundWatch();
      const n = this.session.round.n;
      // my own answers count even if they are still on their way
      this.roundAnswers = { [this.uid]: this.answers };
      const fail = error => { this.error = errorText(error); };
      try {
        this.unsubAnswers = await watchRound(this.id, 'answers', n, byUid => {
          // after a reload my answers are only in Firestore
          const mine = Object.keys(this.answers).length ? this.answers : byUid[this.uid] || {};
          this.roundAnswers = { ...byUid, [this.uid]: mine };
        }, fail);
        this.unsubVotes = await watchRound(this.id, 'votes', n, byUid => {
          this.roundVotes = byUid;
          if (byUid[this.uid] && !Object.keys(this.myRejects).length) this.myRejects = { ...byUid[this.uid] };
        }, fail);
      } catch (error) {
        fail(error);
      }
    },
    onAnswer(colId, word) {
      this.answers = { ...this.answers, [colId]: word };
      if (this.solo || !this.id) return;
      clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(() => this.flushAnswers(), SAVE_DELAY);
    },
    flushAnswers() {
      clearTimeout(this.saveTimer);
      if (!this.id || !this.isMember || !this.session?.round?.n) return;
      const clean = Object.fromEntries(Object.entries(this.answers).map(([key, word]) => [key, cleanAnswer(word)]));
      saveAnswers(this.id, this.session.round.n, this.uid, clean).catch(() => {});
    },

    async run(task, { quiet = false } = {}) {
      if (!quiet) this.busy = true;
      this.error = '';
      try {
        await task();
      } catch (error) {
        console.warn('[tutti]', error);
        this.error = errorText(error);
      } finally {
        this.busy = false;
      }
    },
    modeLabel(id) {
      return modeOf(id).label;
    },
    columnsText(columns) {
      return columns.map(id => columnOf(id).jp).join('・');
    },
  },
  template,
}
