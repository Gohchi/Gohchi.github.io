// What an online game's page shows when there is no game to play:
//   screen: 'loading' | 'gone' | 'signin' | 'closed'
//
//   <OnlineNotice :screen="screen" back="/games/tutti-frutti" />

import { profileStore } from 'store';

export default {
  props: {
    screen: { type: String, required: true },
    back: { type: String, required: true }, // the page with the open games
  },
  data() {
    return { profileStore };
  },
  template: /*html*/`
    <p v-if="screen === 'loading'" class="xp-caption">Loading the game...</p>

    <section v-else-if="screen === 'signin'" class="tutti-message">
      <h1>Sign in to play</h1>
      <p>Online games need Google sign-in. Your name comes from your profile.</p>
      <button type="button" class="tutti-button primary" :disabled="profileStore.authBusy" @click="profileStore.signIn()">Sign in with Google</button>
    </section>

    <section v-else class="tutti-message">
      <h1>{{ screen === 'closed' ? 'This game already started' : 'This game is over' }}</h1>
      <p>{{ screen === 'closed' ? 'Only the players who joined in the lobby can play it.' : 'The host closed it, or the link is wrong.' }}</p>
      <router-link :to="back" class="go-back">← Open games</router-link>
    </section>
  `,
};
