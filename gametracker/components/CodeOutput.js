// Read-only block of codes with a Copy button.
export default {
  props: {
    code: { type: String, default: '' },
    rows: { type: Number, default: 6 },
  },
  data: () => ({ copied: false }),
  methods: {
    async copy() {
      try {
        await navigator.clipboard.writeText(this.code);
        this.copied = true;
        setTimeout(() => { this.copied = false; }, 1500);
      } catch {
        this.$refs.text.select();
      }
    },
  },
  template: /*html*/`
    <div class="code-output">
      <textarea ref="text" :value="code" :rows="rows" readonly spellcheck="false" aria-label="Codes"></textarea>
      <button type="button" class="button" :disabled="!code" @click="copy">{{ copied ? 'Copied ✓' : 'Copy' }}</button>
    </div>
  `,
};
