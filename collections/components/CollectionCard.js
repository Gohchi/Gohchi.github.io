import ProgressBar from 'components/ProgressBar.js';
import { stats } from 'data/collections.js';

// One collection on the home page.
export default {
  components: { ProgressBar },
  props: {
    collection: { type: Object, required: true },
  },
  computed: {
    stats() {
      return stats(this.collection);
    },
  },
  template: /*html*/`
    <router-link
      :to="{ name: 'collection', params: { id: collection.id } }"
      class="collection-card"
      :style="{ '--accent': collection.color, backgroundImage: collection.image ? 'url(' + collection.image + ')' : null }"
    >
      <div class="collection-card-body">
        <p class="eyebrow">{{ [collection.publisher, collection.country].filter(Boolean).join(' · ') || collection.kind }}</p>
        <h2>{{ collection.name }}</h2>
        <p v-if="collection.subtitle" class="subtitle">{{ collection.subtitle }}</p>
        <ProgressBar :have="stats.have" :total="stats.total" />
        <p class="muted">{{ stats.want }} still wanted</p>
      </div>
    </router-link>
  `,
};
