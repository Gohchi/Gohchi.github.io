import SceneCard from 'components/SceneCard.js';

// The grid of scenes.
export default {
  components: { SceneCard },
  props: {
    images: { type: Array, required: true },
    title: { type: String, default: 'Explore frames' },
    subtitle: { type: String, default: 'Pick your favourite scenes: each one becomes a sticker.' },
  },
  emits: ['clear'],
  template: /*html*/`
    <section id="explore">
      <div class="mb-4">
        <h2 class="text-2xl font-semibold tracking-tight">{{ title }}</h2>
        <p class="text-zinc-500 mt-1 text-sm">{{ subtitle }}</p>
      </div>

      <slot />

      <div v-if="images.length" class="grid sm:grid-cols-2 xl:grid-cols-3 gap-0.5 rounded-3xl overflow-hidden">
        <SceneCard v-for="img in images" :key="img.id" :scene="img" />
      </div>
      <div v-else class="rounded-3xl border border-dashed border-zinc-800 p-10 text-center text-zinc-400">
        <p>No scenes match that.</p>
        <button type="button" class="mt-3 text-white underline underline-offset-4 cursor-pointer" @click="$emit('clear')">
          Clear search and filters
        </button>
      </div>
    </section>
  `,
};
