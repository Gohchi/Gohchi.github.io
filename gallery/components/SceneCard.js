import QtyStepper from 'components/QtyStepper.js';

// One scene in a grid (variant 'grid') or in a compact list (variant 'row').
export default {
  components: { QtyStepper },
  props: {
    scene: { type: Object, required: true },
    variant: { type: String, default: 'grid' }, // 'grid' | 'row'
  },
  template: /*html*/`
    <article v-if="variant === 'row'"
      class="group relative flex gap-3 rounded-2xl overflow-hidden border border-zinc-800 hover:border-zinc-600 transition-colors bg-zinc-900"
    >
      <router-link :to="{ name: 'scene', params: { id: scene.id } }" class="shrink-0">
        <img :src="scene.thumb" :alt="scene.title" loading="lazy" decoding="async"
          class="w-32 h-20 object-cover" />
      </router-link>
      <div class="py-2 pr-3 flex-1 min-w-0 flex flex-col justify-between">
        <router-link :to="{ name: 'scene', params: { id: scene.id } }" class="min-w-0">
          <h4 class="font-medium truncate">{{ scene.title }}</h4>
          <p class="text-sm text-zinc-400 truncate">{{ scene.show }}</p>
        </router-link>
        <QtyStepper :id="scene.id" size="sm" class="self-end" />
      </div>
    </article>

    <!-- grid: the picture fills the card; the info sits on it, over a fade to black -->
    <article v-else class="group relative overflow-hidden bg-zinc-900">
      <router-link :to="{ name: 'scene', params: { id: scene.id } }" class="block relative">
        <img :src="scene.thumb" :alt="scene.title" loading="lazy" decoding="async"
          class="w-full aspect-video object-cover group-hover:scale-[1.04] transition-transform duration-700" />
        <div class="scene-card-info absolute inset-x-0 bottom-0 px-4 pb-3 pt-12">
          <div class="flex items-baseline justify-between gap-4">
            <h4 class="font-medium truncate">{{ scene.title }}</h4>
            <span class="text-xs text-zinc-300/80 shrink-0">{{ scene.year }}</span>
          </div>
          <p class="text-sm text-zinc-300/80 truncate">{{ scene.show }}</p>
          <div v-if="scene.visualTags.length" class="scene-card-tags flex flex-wrap gap-1.5">
            <span v-for="tag in scene.visualTags" :key="tag"
              class="text-xs px-2 py-0.5 rounded-full bg-white/10 text-zinc-200 backdrop-blur-sm"
            >{{ tag }}</span>
          </div>
        </div>
      </router-link>
      <QtyStepper :id="scene.id" size="sm" class="absolute top-3 right-3" />
    </article>
  `,
};
