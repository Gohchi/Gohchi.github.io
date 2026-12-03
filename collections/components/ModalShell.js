// Dialog frame: backdrop, close button, Esc to close, ←/→ to move between items.
// Locks the page scroll while it's open.
export default {
  props: {
    open: Boolean,
    label: { type: String, default: 'Dialog' },
    arrows: Boolean, // emit prev / next with the arrow keys
  },
  emits: ['close', 'prev', 'next'],
  watch: {
    open: {
      immediate: true,
      handler(open) {
        document.documentElement.classList.toggle('modal-open', open);
        if (open) this.$nextTick(() => this.$refs.dialog?.focus());
      },
    },
  },
  mounted() {
    window.addEventListener('keydown', this.onKey);
  },
  unmounted() {
    window.removeEventListener('keydown', this.onKey);
    document.documentElement.classList.remove('modal-open');
  },
  methods: {
    onKey(event) {
      if (!this.open) return;
      if (event.key === 'Escape') return this.$emit('close');
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName);
      if (!this.arrows || typing) return;
      if (event.key === 'ArrowLeft') this.$emit('prev');
      if (event.key === 'ArrowRight') this.$emit('next');
    },
  },
  template: /*html*/`
    <Transition name="modal">
      <div v-if="open" class="modal-backdrop" @click.self="$emit('close')">
        <div ref="dialog" class="modal" role="dialog" aria-modal="true" :aria-label="label" tabindex="-1">
          <button type="button" class="modal-close" aria-label="Close" @click="$emit('close')">✕</button>
          <slot />
        </div>
      </div>
    </Transition>
  `,
};
