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
        <img :src="scene.image" :alt="scene.title" loading="lazy" decoding="async"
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

    <article v-else
      class="group relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900 hover:border-zinc-600 transition-all"
    >
      <router-link :to="{ name: 'scene', params: { id: scene.id } }" class="block">
        <div class="overflow-hidden bg-zinc-800">
          <img :src="scene.image" :alt="scene.title" loading="lazy" decoding="async"
            class="w-full aspect-video object-cover group-hover:scale-[1.03] transition-transform duration-500" />
        </div>
        <div class="p-4">
          <div class="flex items-center justify-between gap-4">
            <h4 class="font-medium truncate">{{ scene.title }}</h4>
            <span class="text-xs text-zinc-500 shrink-0">{{ scene.year }}</span>
          </div>
          <p class="text-sm text-zinc-400 mt-1 truncate">{{ scene.show }}</p>
          <div class="flex flex-wrap gap-1.5 mt-3">
            <span v-for="tag in scene.visualTags" :key="tag"
              class="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400"
            >{{ tag }}</span>
          </div>
        </div>
      </router-link>
      <QtyStepper :id="scene.id" size="sm" class="absolute top-3 right-3" />
    </article>
  `,
};
