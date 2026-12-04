import ProgressBar from 'components/ProgressBar.js';
import { progressStore } from 'store';

// One game on the home page.
export default {
  components: { ProgressBar },
  props: {
    game: { type: Object, required: true },
  },
  data: () => ({ progressStore }),
  computed: {
    stats() {
      return this.progressStore.gameStats(this.game);
    },
    tools() {
      return this.game.sections.filter(section => section.type === 'tool');
    },
  },
  template: /*html*/`
    <router-link :to="{ name: 'game', params: { game: game.id } }" class="game-card" :style="{ '--accent': game.color }">
      <span class="game-meta">{{ game.platform }} · {{ game.year }}</span>
      <span class="game-title">{{ game.title }}</span>
      <span class="game-subtitle">{{ game.subtitle }}</span>
      <ProgressBar :done="stats.done" :total="stats.total" />
      <span class="game-sections">
        <span v-for="section in game.sections" :key="section.id" class="tag" :class="{ 'tag-tool': section.type === 'tool' }">{{ section.title }}</span>
      </span>
    </router-link>
  `,
};
