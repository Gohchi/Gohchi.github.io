// The lobby of an online game: who is in, and Start / Close / Leave / Join.
//
//   <GameLobby :session="session" :max="8" :uid="uid" :busy="busy" @start @leave @join @kick="uid => ...">
//     ...the settings of the game...
//     <template #mark="{ player }"> (optional) something before each name </template>
//   </GameLobby>

export default {
  props: {
    session: { type: Object, required: true },
    max: { type: Number, required: true },
    uid: { type: String, required: true },
    busy: { type: Boolean, default: false },
  },
  emits: ['start', 'leave', 'join', 'kick'],
  computed: {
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
      <h1>{{ session.hostName }}'s game</h1>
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
      <p class="xp-caption">Share this page's link: anyone signed in can join from it or from the open games list.</p>
    </section>
  `,
};
