import { iconPaths } from 'data/icons.js';

// Decorative pixel icon (see data/icons.js). Multiples of 16 look the sharpest.
export default {
  props: {
    name: { type: String, required: true },
    size: { type: Number, default: 16 },
  },
  computed: {
    paths() {
      return iconPaths(this.name);
    },
  },
  template: /*html*/`
    <svg class="pixel-icon" viewBox="0 0 16 16" :width="size" :height="size" shape-rendering="crispEdges" aria-hidden="true">
      <path v-for="path in paths" :key="path.color" :fill="path.color" :d="path.d" />
    </svg>
  `,
};
