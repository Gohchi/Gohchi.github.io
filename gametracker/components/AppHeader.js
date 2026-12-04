// Top bar: back to the game list, and the current game if any.
export default {
  props: {
    game: Object,
  },
  template: /*html*/`
    <header class="app-header">
      <router-link to="/" class="brand">
        <img src="images/favicon-prinny.ico" alt="" width="20" height="20">
        <span>Game Tracker</span>
      </router-link>
      <template v-if="game">
        <span class="crumb-sep" aria-hidden="true">/</span>
        <span class="crumb">{{ game.title }}</span>
      </template>
    </header>
  `,
};
