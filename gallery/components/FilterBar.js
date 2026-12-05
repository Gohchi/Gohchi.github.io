// Filter chips: one show, one mood and one visual tag at a time.
// v-model: { show, mood, tag }
export default {
  props: {
    facets: { type: Object, required: true }, // { show: [], mood: [], tag: [] }
    modelValue: { type: Object, required: true },
    resultCount: { type: Number, default: 0 },
  },
  emits: ['update:modelValue'],
  data: () => ({ open: '' }),
  computed: {
    groups() {
      return [
        { key: 'show', label: 'Show' },
        { key: 'mood', label: 'Mood' },
        { key: 'tag', label: 'Visual' },
      ];
    },
    active() {
      return this.groups.filter(g => this.modelValue[g.key]).length;
    },
  },
  methods: {
    toggle(key, value) {
      const next = { ...this.modelValue, [key]: this.modelValue[key] === value ? '' : value };
      this.$emit('update:modelValue', next);
    },
    clear() {
      this.$emit('update:modelValue', { show: '', mood: '', tag: '' });
      this.open = '';
    },
  },
  template: /*html*/`
    <div class="mb-6 space-y-3">
      <div class="flex flex-wrap items-center gap-2">
        <button v-for="group in groups" :key="group.key" type="button"
          class="rounded-full border px-3 py-1.5 text-sm transition cursor-pointer"
          :class="modelValue[group.key] || open === group.key
            ? 'bg-white text-black border-white'
            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'"
          :aria-expanded="open === group.key"
          @click="open = open === group.key ? '' : group.key"
        >
          {{ group.label }}<template v-if="modelValue[group.key]">: {{ modelValue[group.key] }}</template>
          <span aria-hidden="true" class="ml-1 opacity-60">{{ open === group.key ? '▴' : '▾' }}</span>
        </button>

        <button v-if="active" type="button"
          class="text-sm text-zinc-400 hover:text-white underline underline-offset-4 cursor-pointer px-1"
          @click="clear"
        >Clear filters</button>

        <span class="ml-auto text-sm text-zinc-500">{{ resultCount }} scene{{ resultCount === 1 ? '' : 's' }}</span>
      </div>

      <div v-if="open" class="flex flex-wrap gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
        <button v-for="value in facets[open]" :key="value" type="button"
          class="rounded-full px-3 py-1 text-xs transition cursor-pointer"
          :class="modelValue[open] === value
            ? 'bg-white text-black'
            : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'"
          @click="toggle(open, value)"
        >{{ value }}</button>
      </div>
    </div>
  `,
};
