import SceneCard from 'components/SceneCard.js';

// "More like this": the closest scenes by show, director, mood and visuals.
export default {
  components: { SceneCard },
  props: {
    related: { type: Array, required: true },
    limit: { type: Number, default: 4 },
  },
  computed: {
    shown() {
      return this.related.slice(0, this.limit);
    },
  },
  template: /*html*/`
    <div v-if="shown.length" class="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-4">
      <h3 class="font-medium text-lg mb-3">More like this</h3>
      <div class="space-y-3">
        <SceneCard v-for="img in shown" :key="img.id" :scene="img" variant="row" />
      </div>
    </div>
  `,
};
