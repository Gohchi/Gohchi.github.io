// /games/word-search/:id - an online word search (lobby -> board -> result -> ... -> ranking).
// Everyone plays the same board: the first to find a word keeps it, in their color. Most words wins.
// Firestore: data/games/wordsearch-firebase.js. Hosting and the open games: views/WordSearch.js.

import MainHeader from 'components/MainHeader.js';
import GameTimer from 'components/GameTimer.js';
import GameLobby from 'components/GameLobby.js';
import GameRanking from 'components/GameRanking.js';
import OnlineNotice from 'components/OnlineNotice.js';
import WordSearchBoard from 'components/WordSearchBoard.js';
import WordSearchList from 'components/WordSearchList.js';

import template from 'templates/WordSearchOnline.js';

import { profileStore } from 'store';
import {
  MODES, CLUES, difficultyOf, lineBetween, textOf, matchWord, ringClass,
} from 'data/games/wordsearch.js';
import { categoriesText } from 'data/games/word-categories.js';
import { levelsText } from 'data/games/word-levels.js';
import { errorText } from 'data/games/sessions.js';
import {
  wordSearchSessions, startRound, endRound, finishGame, playAgain, claimWord, watchClaims, roundNumber, categoriesOf, levelsOf,
} from 'data/games/wordsearch-firebase.js';
import { addStats } from 'data/games/wordsearch-stats.js';

const HOME = '/games/word-search';
const RETRY_MS = 1500;

export default {
  props: {
    id: { type: String, required: true },
  },
  components: {
    MainHeader,
    GameTimer,
    GameLobby,
    GameRanking,
    OnlineNotice,
    WordSearchBoard,
    WordSearchList,
  },
  data() {
    return {
      HOME,
      session: undefined, // undefined = loading, null = gone
      claims: [], // of the current game, every round
      claimsLoaded: false,
      message: '',
      busy: false,
      error: '',
    };
  },
  computed: {
    uid() {
      return profileStore.user?.uid || '';
    },
    screen() {
      if (!this.uid) return profileStore.authBusy ? 'loading' : 'signin'; // only signed-in players can read games
      if (this.session === undefined) return 'loading';
      if (this.session === null) return 'gone';
      if (this.session.status === 'lobby') return 'lobby';
      if (!this.isMember) return 'closed';
      return this.session.status; // playing | result | finished
    },
    isNotice() {
      return ['loading', 'signin', 'gone', 'closed'].includes(this.screen);
    },
    isHost() {
      return this.session?.hostUid === this.uid;
    },
    isMember() {
      return Boolean(this.session?.playerUids.includes(this.uid));
    },

    // what the page is subscribed to
    subscription() {
      return `${this.id} ${this.uid}`;
    },
    claimsKey() {
      return this.isMember ? this.session.firstRound : 0;
    },

    // --- the round ---
    n() {
      return this.session?.round.n || 0;
    },
    number() {
      return this.session ? roundNumber(this.session) : 0;
    },
    isLastRound() {
      return this.number >= this.session.rounds;
    },
    grid() {
      return (this.session?.round.rows || []).map(row => [...row]);
    },
    endsAt() {
      return (this.session?.round.startedAt || 0) + (this.session?.roundSeconds || 0) * 1000;
    },
    roundClaims() {
      return this.claims.filter(claim => claim.round === this.n);
    },
    words() {
      return (this.session?.round.words || []).map((entry, index) => {
        const claim = this.roundClaims.find(({ word }) => word === index);
        return { ...entry, index, found: Boolean(claim), by: claim ? this.nameOf(claim.uid) : '', color: claim?.color ?? 0 };
      });
    },
    outlines() {
      return this.roundClaims.map(({ from, to, color }) => ({ cells: lineBetween(from, to, this.grid.length), color }));
    },
    // every word is found, and the server agrees
    solved() {
      return this.session?.status === 'playing' && this.words.length > 0
        && this.roundClaims.filter(({ pending }) => !pending).length >= this.words.length;
    },

    // --- players ---
    players() {
      return (this.session?.playerUids || []).map(uid => ({
        uid,
        name: this.nameOf(uid),
        color: this.session.players[uid]?.color ?? 0,
        score: this.claims.filter(claim => claim.uid === uid).length,
      }));
    },
    scoreboard() {
      return [...this.players].sort((a, b) => b.score - a.score);
    },

    settingsText() {
      const { difficulty, mode, clue, rounds, roundSeconds } = this.session;
      const label = (list, id) => list.find(item => item.id === id)?.label;
      return `${difficultyOf(difficulty).label} · ${label(MODES, mode)} · ${levelsText(levelsOf(this.session))} · ${label(CLUES, clue)} list · ${rounds} rounds · ${roundSeconds}s each`;
    },
    // the categories of each round, or one line when they are all the same
    categoryLines() {
      const lines = this.session.roundCategories.map(({ ids }) => categoriesText(ids));
      return new Set(lines).size === 1
        ? [{ title: 'Categories', text: lines[0] }]
        : lines.map((text, index) => ({ title: `Round ${index + 1}`, text }));
    },
    roundCategoriesText() {
      return categoriesText(categoriesOf(this.session, this.number));
    },
    resultTitle() {
      return this.session.round.reason === 'solved' ? 'Every word found!' : 'Time is up';
    },

    // Id of the game whose ranking is on screen, once every claim has arrived
    finishedGame() {
      return this.screen === 'finished' && this.claimsLoaded ? `${this.id}_${this.session.firstRound}` : '';
    },
  },
  watch: {
    // another game, or signed in / out on this page
    subscription: { immediate: true, handler: 'openSession' },
    // joined, or the host plays again
    claimsKey() {
      this.openClaims();
    },
    n() {
      this.message = '';
    },
    solved(solved) {
      if (solved) this.end('solved');
    },
    finishedGame(gameId) {
      if (gameId) this.saveStats(gameId);
    },
  },
  unmounted() {
    this.closeAll();
  },
  methods: {
    ringClass,
    nameOf(uid) {
      return this.session?.players[uid]?.name || 'Someone who left';
    },

    // ---------- subscriptions ----------
    closeAll() {
      this.token = null;
      clearTimeout(this.retryTimer);
      this.unsubSession?.();
      this.unsubClaims?.();
      this.unsubSession = this.unsubClaims = null;
    },
    async openSession() {
      this.closeAll();
      this.session = undefined;
      this.claims = [];
      this.claimsLoaded = false;
      this.error = '';
      if (!this.uid) return;

      const token = this.token = {}; // to drop this one if the page moves on while it loads
      const fail = error => {
        if (token !== this.token) return;
        this.error = errorText(error);
        if (this.session === undefined) this.session = null;
      };
      try {
        const unsubscribe = await wordSearchSessions.watch(this.id, session => {
          if (token === this.token) this.session = session;
        }, fail);
        if (token === this.token) this.unsubSession = unsubscribe;
        else unsubscribe();
      } catch (error) {
        fail(error);
      }
    },
    // the claims of the current game: again after "Play again", or once a player is in
    async openClaims() {
      this.unsubClaims?.();
      this.unsubClaims = null;
      this.claims = [];
      this.claimsLoaded = false;
      if (!this.isMember) return;

      const { token } = this;
      const { firstRound } = this.session;
      const current = () => token === this.token && this.session?.firstRound === firstRound;
      const fail = error => { if (current()) this.error = errorText(error); };
      try {
        const unsubscribe = await watchClaims(this.id, firstRound, claims => {
          if (!current()) return;
          this.claims = claims;
          this.claimsLoaded = true;
        }, fail);
        if (current() && !this.unsubClaims) this.unsubClaims = unsubscribe;
        else unsubscribe();
      } catch (error) {
        fail(error);
      }
    },

    // ---------- playing ----------
    async onSelect(cells) {
      if (this.screen !== 'playing') return;
      const match = matchWord(textOf(this.grid, cells), this.words.filter(({ found }) => !found));
      if (!match) return;

      const { n } = this;
      this.error = '';
      this.message = `${match.word} · ${match.meaning}`;
      try {
        await claimWord(this.id, {
          round: n,
          word: match.index,
          uid: this.uid,
          color: this.session.players[this.uid].color,
          from: cells[0],
          to: cells.at(-1),
        });
      } catch (error) {
        if (n !== this.n) return;
        const taken = this.words[match.index].found;
        if (error?.code === 'permission-denied' && (taken || this.screen !== 'playing')) {
          this.message = taken
            ? `${this.words[match.index].by} was faster with ${match.word}.`
            : `Too late for ${match.word}: the round is over.`;
        } else {
          this.message = '';
          this.error = errorText(error);
        }
      }
    },
    // Any player can end the round. Refused while the server's clock says there is time left, so try again.
    async end(reason) {
      const { n, token } = this;
      if (this.ending === n) return;
      this.ending = n;
      try {
        await endRound(this.id, n, reason);
      } catch (error) {
        console.warn('[wordsearch] end of round', error);
      }
      this.ending = 0;
      clearTimeout(this.retryTimer);
      this.retryTimer = setTimeout(() => {
        if (token === this.token && this.n === n && this.session?.status === 'playing') this.end(this.solved ? 'solved' : reason);
      }, RETRY_MS);
    },
    saveStats(gameId) {
      const mine = this.players.find(({ uid }) => uid === this.uid)?.score || 0;
      const best = Math.max(...this.players.map(({ score }) => score));
      addStats(this.session.difficulty, {
        gameId,
        words: mine,
        games: 1,
        onlineWins: this.players.length > 1 && mine > 0 && mine === best ? 1 : 0,
      });
    },

    // ---------- lobby and host ----------
    async run(task) {
      this.busy = true;
      this.error = '';
      try {
        await task();
      } catch (error) {
        console.warn('[wordsearch]', error);
        this.error = errorText(error);
      } finally {
        this.busy = false;
      }
    },
    join() {
      this.run(() => wordSearchSessions.join(this.id, profileStore.user, profileStore.playerName));
    },
    leave() {
      this.run(async () => {
        if (this.isHost) await wordSearchSessions.close(this.id);
        else await wordSearchSessions.leave(this.id, this.uid);
        this.$router.push(HOME);
      });
    },
    kick(uid) {
      this.run(() => wordSearchSessions.removePlayer(this.id, uid));
    },
    next() {
      const last = this.session.status === 'result' && this.isLastRound;
      this.run(() => (last ? finishGame(this.id) : startRound(this.id, this.session)));
    },
    again() {
      this.run(() => playAgain(this.id, this.session));
    },
  },
  template,
};
