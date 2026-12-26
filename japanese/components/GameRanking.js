// Final ranking of an online game, best first.
//
//   <GameRanking :players="[{ uid, name, score }]" :uid="uid" />

export default {
  props: {
    players: { type: Array, required: true },
    uid: { type: String, default: '' },
  },
  computed: {
    ranking() {
      return [...this.players].sort((a, b) => b.score - a.score);
    },
    // everyone tied for the first place
    winners() {
      const [first] = this.ranking;
      return first ? this.ranking.filter(player => player.score === first.score).map(player => player.name).join(', ') : '';
    },
  },
  methods: {
    // tied players share the place
    place(player) {
      const index = this.ranking.findIndex(other => other.score === player.score);
      return ['🥇', '🥈', '🥉'][index] || `${index + 1}.`;
    },
  },
  template: /*html*/`
    <h1>🏆 {{ winners }}</h1>
    <ol class="tutti-ranking">
      <li v-for="player in ranking" :key="player.uid" :class="{ me: player.uid === uid }">
        <span>{{ place(player) }} {{ player.name }}</span>
        <strong>{{ player.score }}</strong>
      </li>
    </ol>
  `,
};
