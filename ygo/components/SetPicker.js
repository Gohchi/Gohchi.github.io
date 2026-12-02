// Set chooser for ~1,000 Yu-Gi-Oh! sets: a button with the current set that opens a
// searchable list (name, code or year), with "only sets I have cards from".
export default {
  props: {
    sources: { type: Array, default: () => [] }, // [{ id, code, name, date, count }]
    modelValue: String, // current set id
    owned: { type: Object, default: () => ({}) }, // { [setId]: cards owned }
  },
  emits: ['update:modelValue'],
  data() {
    return { open: false, query: '', mine: false };
  },
  computed: {
    current() {
      return this.sources.find(source => source.id === this.modelValue) || null;
    },
    matches() {
      const terms = this.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
      return this.sources.filter(source => {
        if (this.mine && !this.owned[source.id]) return false;
        const text = `${source.id} ${source.code} ${source.name} ${source.date}`.toLowerCase();
        return terms.every(term => text.includes(term));
      });
    },
    shown() {
      return this.matches.slice(0, 80);
    },
  },
  watch: {
    open(open) {
      if (open) {
        document.addEventListener('keydown', this.onKey);
        this.$nextTick(() => this.$refs.search?.focus());
      } else {
        document.removeEventListener('keydown', this.onKey);
      }
    },
  },
  unmounted() {
    document.removeEventListener('keydown', this.onKey);
  },
  methods: {
    year: date => String(date || '').slice(0, 4),
    pick(id) {
      this.open = false;
      if (id !== this.modelValue) this.$emit('update:modelValue', id);
    },
    onKey(event) {
      if (event.key === 'Escape') this.open = false;
    },
  },
  template: /*html*/`
    <div class="set-picker" :class="{ open }">
      <button type="button" class="btn ghost set-picker-toggle" :aria-expanded="open" @click="open = !open">
        <span v-if="current"><strong>{{ current.code }}</strong> · {{ current.name }}</span>
        <span v-else>Choose a set</span>
        <span aria-hidden="true">▾</span>
      </button>
      <div v-if="open" class="set-picker-panel" role="dialog" aria-label="Choose a set">
        <input
          ref="search"
          v-model="query"
          type="search"
          class="search"
          placeholder="Search sets: name, code or year…"
          aria-label="Search sets"
          autocomplete="off"
        />
        <div class="segmented" role="group" aria-label="Which sets">
          <button type="button" :class="{ on: !mine }" @click="mine = false">All sets</button>
          <button type="button" :class="{ on: mine }" @click="mine = true">With my cards</button>
        </div>
        <ul class="set-list">
          <li v-for="source in shown" :key="source.id">
            <button type="button" :class="{ on: source.id === modelValue }" @click="pick(source.id)">
              <span class="set-code">{{ source.code }}</span>
              <span class="set-name">{{ source.name }}</span>
              <span class="set-info muted small">{{ year(source.date) }}<template v-if="source.count"> · {{ source.count }} cards</template></span>
              <span v-if="owned[source.id]" class="nav-badge" :title="owned[source.id] + ' owned'">{{ owned[source.id] }}</span>
            </button>
          </li>
        </ul>
        <p v-if="!matches.length" class="muted small">No set matches.</p>
        <p v-else-if="matches.length > shown.length" class="muted small">Showing {{ shown.length }} of {{ matches.length }} sets: keep typing to narrow it down.</p>
      </div>
    </div>
  `,
};
