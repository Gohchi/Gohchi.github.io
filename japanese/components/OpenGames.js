// The open online games of one game, live, with a Join button (or a sign-in button when signed out).
//
//   <OpenGames :store="tuttiSessions" path="/games/tutti-frutti" v-slot="{ session }"> ...details... </OpenGames>
//
// store: a sessionStore (data/games/sessions.js). path: where an online session lives (path + '/' + id).

import { profileStore } from 'store';
import { errorText } from 'data/games/sessions.js';

export default {
  props: {
    store: { type: Object, required: true },
    path: { type: String, required: true },
  },
  data() {
    return {
      profileStore,
      sessions: [],
      loaded: false,
      busy: false,
      error: '',
    };
  },
  computed: {
    uid() {
      return profileStore.user?.uid || '';
    },
  },
  watch: {
    uid: { immediate: true, handler: 'watchOpen' },
  },
  unmounted() {
    this.gone = true;
    this.stop();
  },
  methods: {
    stop() {
      this.unsubscribe?.();
      this.unsubscribe = null;
    },
    async watchOpen() {
      this.stop();
      this.error = '';
      this.loaded = false;
      const { uid } = this;
      if (!uid) return;
      const fail = error => {
        this.loaded = true;
        this.error = errorText(error);
      };
      try {
        const unsubscribe = await this.store.watchOpen(sessions => {
          this.sessions = sessions;
          this.loaded = true;
        }, fail);
        // left the page (or changed the account) while it was loading
        if (this.gone || uid !== this.uid) unsubscribe();
        else this.unsubscribe = unsubscribe;
      } catch (error) {
        fail(error);
      }
    },
    isIn(session) {
      return session.playerUids.includes(this.uid);
    },
    isFull(session) {
      return session.playerUids.length >= this.store.maxPlayersOf(session);
    },
    async open(session) {
      this.busy = true;
      this.error = '';
      try {
        if (!this.isIn(session)) await this.store.join(session.id, profileStore.user, profileStore.playerName);
        this.$router.push(`${this.path}/${session.id}`);
      } catch (error) {
        console.warn('[games]', error);
        this.error = errorText(error);
      } finally {
        this.busy = false;
      }
    },
  },
  template: /*html*/`
    <section class="tutti-open">
      <h2>Open games</h2>
      <p v-if="error" class="tutti-error" role="alert">{{ error }}</p>
      <div v-if="!uid" class="tutti-signin">
        <p>Sign in with Google to host a game or join one. Your name comes from your profile.</p>
        <button type="button" class="tutti-button" :disabled="profileStore.authBusy" @click="profileStore.signIn()">Sign in with Google</button>
      </div>
      <template v-else>
        <p v-if="!loaded" class="xp-caption">Looking for games...</p>
        <p v-else-if="!sessions.length" class="xp-caption">No open games right now. Host one and share the link!</p>
        <ul v-else class="tutti-session-list">
          <li v-for="session in sessions" :key="session.id">
            <div>
              <strong>{{ session.hostName }}</strong>
              <slot :session="session"></slot>
            </div>
            <button type="button" class="tutti-button small" :disabled="busy || (isFull(session) && !isIn(session))" @click="open(session)">
              {{ isIn(session) ? 'Open' : 'Join' }}
            </button>
          </li>
        </ul>
      </template>
    </section>
  `,
};
