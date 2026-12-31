// Dialog frame: backdrop, close button, Esc to close. Locks the page scroll while it's open.
export default {
  props: {
    open: Boolean,
    label: { type: String, required: true },
  },
  emits: ['close'],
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
      // defaultPrevented: Esc already closed the suggestions
      if (this.open && event.key === 'Escape' && !event.defaultPrevented) this.$emit('close');
    },
  },
  template: /*html*/`
    <Transition name="modal">
      <div v-if="open" class="modal-backdrop">
        <div ref="dialog" class="modal" role="dialog" aria-modal="true" :aria-label="label" tabindex="-1">
          <div class="modal-head">
            <h2>{{ label }}</h2>
            <button type="button" class="icon-button" aria-label="Cerrar" @click="$emit('close')"><PixelIcon name="close" /></button>
          </div>
          <slot />
        </div>
      </div>
    </Transition>
  `,
};
