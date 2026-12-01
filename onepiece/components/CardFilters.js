import { COLORS, RARITIES, TYPES, SORTS, emptyFilters } from 'data/cards.js';

// Search + filter bar. Mutates the `filters` object it receives (reactive in the parent).
export default {
  props: {
    filters: { type: Object, required: true },
    sets: { type: Array, default: () => [] }, // [{ id, name }]: shows the set select when not empty
    showOwned: Boolean, // manage mode: all / owned / missing
    sort: String, // shows the sort select when given (v-model:sort)
  },
  emits: ['update:sort'],
  data() {
    return { colors: COLORS, rarities: RARITIES, types: TYPES, sorts: SORTS };
  },
  computed: {
    active() {
      const base = emptyFilters();
      return Object.keys(base).some(key => this.filters[key] !== base[key]);
    },
  },
  methods: {
    clear() {
      Object.assign(this.filters, emptyFilters());
    },
  },
  template: /*html*/`
    <section class="filters" aria-label="Filters">
      <input
        v-model="filters.query"
        type="search"
        class="search"
        placeholder="Search name, number or type (e.g. Straw Hat)…"
        aria-label="Search cards"
        autocomplete="off"
      />
      <div class="filter-row">
        <select v-if="sets.length" v-model="filters.set" aria-label="Set">
          <option value="">All sets</option>
          <option v-for="set in sets" :key="set.id" :value="set.id">{{ set.id }} · {{ set.name }}</option>
        </select>
        <select v-model="filters.color" aria-label="Color">
          <option value="">All colors</option>
          <option v-for="color in colors" :key="color" :value="color">{{ color }}</option>
        </select>
        <select v-model="filters.rarity" aria-label="Rarity">
          <option value="">All rarities</option>
          <option v-for="rarity in rarities" :key="rarity" :value="rarity">{{ rarity }}</option>
        </select>
        <select v-model="filters.type" aria-label="Type">
          <option value="">All types</option>
          <option v-for="type in types" :key="type" :value="type">{{ type }}</option>
        </select>
        <select v-if="sort !== undefined" :value="sort" @change="$emit('update:sort', $event.target.value)" aria-label="Sort by">
          <option v-for="option in sorts" :key="option.key" :value="option.key">Sort: {{ option.label }}</option>
        </select>
        <div v-if="showOwned" class="segmented" role="group" aria-label="Ownership">
          <button type="button" :class="{ on: filters.owned === 'all' }" @click="filters.owned = 'all'">All</button>
          <button type="button" :class="{ on: filters.owned === 'owned' }" @click="filters.owned = 'owned'">Owned</button>
          <button type="button" :class="{ on: filters.owned === 'missing' }" @click="filters.owned = 'missing'">Missing</button>
        </div>
        <button v-if="active" type="button" class="btn ghost small" @click="clear">Clear</button>
      </div>
    </section>
  `,
};
