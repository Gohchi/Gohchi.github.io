// The lobby of an online game: who is in, Start / Close / Leave / Join, and the link + QR to invite others.
//
//   <GameLobby :session="session" :max="8" :uid="uid" :busy="busy" @start @leave @join @kick="uid => ...">
//     ...the settings of the game...
//     <template #mark="{ player }"> (optional) something before each name </template>
//   </GameLobby>

import ShareLink from 'components/ShareLink.js';

export default {
  components: {
    ShareLink,
  },
  props: {
    session: { type: Object, required: true },
    max: { type: Number, required: true },
    uid: { type: String, required: true },
    busy: { type: Boolean, default: false },
  },
  emits: ['start', 'leave', 'join', 'kick'],
  computed: {
    // this page, without anything the address may carry before the #
    link() {
      return `${location.origin}${location.pathname}#${this.$route.path}`;
    },
    title() {
      return `${this.session.hostName}'s game`;
    },
    players() {
      return this.session.playerUids.map(uid => ({
        ...this.session.players[uid],
        uid,
        name: this.session.players[uid]?.name || '?',
        host: uid === this.session.hostUid,
      }));
    },
    isHost() {
      return this.session.hostUid === this.uid;
    },
    isMember() {
      return this.session.playerUids.includes(this.uid);
    },
  },
  template: /*html*/`
    <section class="tutti-lobby">
      <p class="eyebrow">Lobby</p>
      <h1>{{ title }}</h1>
      <slot></slot>

      <h2>Players ({{ players.length }}/{{ max }})</h2>
      <ul class="tutti-players">
        <li v-for="player in players" :key="player.uid">
          <span><slot name="mark" :player="player"></slot>{{ player.name }}<template v-if="player.host"> 👑</template><template v-if="player.uid === uid"> (you)</template></span>
          <button v-if="isHost && !player.host" type="button" class="linklike" @click="$emit('kick', player.uid)">Remove</button>
        </li>
      </ul>

      <div class="tutti-actions">
        <template v-if="isHost">
          <button type="button" class="tutti-button" :disabled="busy" @click="$emit('leave')">Close game</button>
          <button type="button" class="tutti-button primary" :disabled="busy" @click="$emit('start')">Start{{ players.length === 1 ? ' (alone)' : '' }}</button>
        </template>
        <template v-else-if="isMember">
          <button type="button" class="tutti-button" :disabled="busy" @click="$emit('leave')">Leave</button>
          <span class="xp-caption">Waiting for the host to start...</span>
        </template>
        <button v-else type="button" class="tutti-button primary" :disabled="busy || players.length >= max" @click="$emit('join')">Join</button>
      </div>
      <h2>Invite players</h2>
      <p class="xp-caption">Scan the code or open the link. Anyone signed in can join, also from the open games list.</p>
      <ShareLink :url="link" :title="title" />
    </section>
  `,
};
