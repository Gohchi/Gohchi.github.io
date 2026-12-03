// The book's cover picture; if there is none (or it fails to load), a cover drawn in the
// collection's color with its number, title and author.
export default {
  props: {
    item: { type: Object, required: true },
    color: { type: String, default: '#1d3f8f' },
    large: Boolean,
  },
  data: () => ({ failed: false }),
  watch: {
    'item.cover'() {
      this.failed = false;
    },
  },
  template: /*html*/`
    <div class="cover" :class="['cover-' + item.status, { 'cover-large': large, 'cover-drawn': !item.cover || failed }]" :style="{ '--cover': color }">
      <img
        v-if="item.cover && !failed"
        :src="item.cover"
        :alt="large ? 'Cover of ' + item.title : ''"
        loading="lazy"
        decoding="async"
        @error="failed = true"
      >
      <template v-else>
        <span class="cover-number" aria-hidden="true">{{ item.number ?? '' }}</span>
        <span class="cover-title" aria-hidden="true">{{ item.title }}</span>
        <span class="cover-author" aria-hidden="true">{{ item.author }}</span>
      </template>
    </div>
  `,
};
