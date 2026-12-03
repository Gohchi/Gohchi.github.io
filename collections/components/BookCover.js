// A drawn cover in the collection's color (no images to fetch): number, title, author.
export default {
  props: {
    item: { type: Object, required: true },
    color: { type: String, default: '#1d3f8f' },
    large: Boolean,
  },
  template: /*html*/`
    <div class="cover" :class="{ 'cover-large': large, 'cover-want': item.status === 'want' }" :style="{ '--cover': color }" aria-hidden="true">
      <span class="cover-number">{{ item.number ?? '' }}</span>
      <span class="cover-title">{{ item.title }}</span>
      <span class="cover-author">{{ item.author }}</span>
    </div>
  `,
};
