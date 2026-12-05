import QtyStepper from 'components/QtyStepper.js';

// The cart's lines: thumbnail, title and quantity controls.
export default {
  components: { QtyStepper },
  props: {
    lines: { type: Array, required: true }, // [{ ...scene, qty }]
  },
  template: /*html*/`
    <ul class="divide-y divide-zinc-800 rounded-3xl border border-zinc-800 bg-zinc-900 overflow-hidden">
      <li v-for="line in lines" :key="line.id" class="flex items-center gap-3 md:gap-4 p-3">
        <router-link :to="{ name: 'scene', params: { id: line.id } }" class="shrink-0">
          <img :src="line.image" :alt="line.title" loading="lazy"
            class="w-24 md:w-36 aspect-video object-cover rounded-xl" />
        </router-link>
        <router-link :to="{ name: 'scene', params: { id: line.id } }" class="flex-1 min-w-0">
          <h4 class="font-medium truncate">{{ line.title }}</h4>
          <p class="text-sm text-zinc-400 truncate">{{ line.show }}</p>
        </router-link>
        <QtyStepper :id="line.id" size="sm" class="shrink-0" />
      </li>
    </ul>
  `,
};
