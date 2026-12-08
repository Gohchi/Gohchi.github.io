import {
  COLORS, RARITIES, RARITY_LABELS, TYPES, TREATMENT_FILTERS, RANGE_FIELDS, SORTS,
  filtersActive, emptyFilters,
} from 'data/cards.js';
import QtyViewSwitch from 'components/QtyViewSwitch.js';
import { cardsStore } from 'store';
import { colorGroup } from 'data/jumpstart.js';

// Search + filter bar. Mutates the `filters` object it receives (reactive in the parent).
export default {
  components: { QtyViewSwitch },
  props: {
    filters: { type: Object, required: true },
    sets: { type: Array, default: () => [] }, // [{ code, name }]: shows the set select when not empty
    showOwned: Boolean, // all / owned / missing
    sort: String, // shows the sort select when given (v-model:sort)
  },
  emits: ['update:sort'],
  data() {
    return {
      colors: COLORS,
      rarities: RARITIES.map(key => ({ key, label: key[0].toUpperCase() + key.slice(1) + ` (${RARITY_LABELS[key]})` })),
      types: TYPES,
      treatments: TREATMENT_FILTERS,
      sorts: SORTS,
      showMore: false,
    };
  },
  computed: {
    active() {
      return filtersActive(this.filters);
    },
    rangeFields() {
      return Object.keys(this.filters.ranges || {}).map(key => ({ key, ...RANGE_FIELDS[key] }));
    },
    // Jumpstart packs by theme color, for the Jumpstart select
    deckGroups() {
      const groups = new Map();
      for (const deck of cardsStore.decks) {
        const name = colorGroup(deck.colors);
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name).push(deck);
      }
      return [...groups].map(([name, decks]) => ({ name, decks }));
    },
    moreCount() {
      const ranges = Object.values(this.filters.ranges || {}).filter(range => range.min !== '' || range.max !== '').length;
      return ranges + (this.filters.treatment ? 1 : 0) + (this.filters.finish ? 1 : 0);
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
        placeholder="Search name, type, rules text or number…"
        aria-label="Search cards"
        autocomplete="off"
      />
      <div class="filter-row">
        <select v-if="sets.length" v-model="filters.set" aria-label="Set">
          <option value="">All sets</option>
          <option v-for="set in sets" :key="set.code" :value="set.code">{{ set.code.toUpperCase() }} · {{ set.name }}</option>
        </select>
        <div class="color-pick" role="group" aria-label="Color">
          <button
            v-for="color in colors" :key="color.key"
            type="button"
            class="mana-pip"
            :class="['pip-' + color.key, { on: filters.color === color.key }]"
            :aria-pressed="filters.color === color.key"
            :title="color.label"
            @click="filters.color = filters.color === color.key ? '' : color.key"
          >{{ color.key }}</button>
        </div>
        <select v-model="filters.rarity" aria-label="Rarity">
          <option value="">All rarities</option>
          <option v-for="rarity in rarities" :key="rarity.key" :value="rarity.key">{{ rarity.label }}</option>
        </select>
        <select v-model="filters.type" aria-label="Type">
          <option value="">All types</option>
          <option v-for="type in types" :key="type" :value="type">{{ type }}</option>
        </select>
        <select v-if="deckGroups.length" v-model="filters.jumpstart" aria-label="Jumpstart pack">
          <option value="">Jumpstart: any card</option>
          <option value="any">In a Jumpstart pack</option>
          <option value="none">Not in Jumpstart</option>
          <optgroup v-for="group in deckGroups" :key="group.name" :label="group.name">
            <option v-for="deck in group.decks" :key="deck.id" :value="deck.id">{{ deck.name }}</option>
          </optgroup>
        </select>
        <select v-if="sort !== undefined" :value="sort" @change="$emit('update:sort', $event.target.value)" aria-label="Sort by">
          <option v-for="option in sorts" :key="option.key" :value="option.key">Sort: {{ option.label }}</option>
        </select>
        <div v-if="showOwned" class="segmented" role="group" aria-label="Ownership">
          <button type="button" :class="{ on: filters.owned === 'all' }" :aria-pressed="filters.owned === 'all'" @click="filters.owned = 'all'">All</button>
          <button type="button" :class="{ on: filters.owned === 'owned' }" :aria-pressed="filters.owned === 'owned'" @click="filters.owned = 'owned'">Owned</button>
          <button type="button" :class="{ on: filters.owned === 'missing' }" :aria-pressed="filters.owned === 'missing'" @click="filters.owned = 'missing'">Missing</button>
        </div>
        <button type="button" class="btn ghost small" :aria-expanded="showMore" @click="showMore = !showMore">
          {{ showMore ? 'Fewer filters' : 'More filters' }}<template v-if="moreCount"> ({{ moreCount }})</template>
        </button>
        <button v-if="active" type="button" class="btn ghost small" @click="clear">Clear</button>
        <QtyViewSwitch />
      </div>

      <div v-if="showMore" class="more-filters">
        <label class="range-field">
          <span>Frame</span>
          <select v-model="filters.treatment">
            <option value="">Any</option>
            <option v-for="item in treatments" :key="item.key" :value="item.key">{{ item.label }}</option>
          </select>
        </label>
        <label class="range-field">
          <span>Copies I own</span>
          <select v-model="filters.finish">
            <option value="">Any finish</option>
            <option value="nonfoil">With a regular copy</option>
            <option value="foil">With a foil copy</option>
          </select>
        </label>
        <fieldset v-for="field in rangeFields" :key="field.key" class="range-field">
          <legend>{{ field.label }}</legend>
          <div class="range-inputs">
            <input v-model="filters.ranges[field.key].min" type="number" inputmode="decimal" min="0" :step="field.step" placeholder="min" :aria-label="field.label + ' minimum'" />
            <span aria-hidden="true">–</span>
            <input v-model="filters.ranges[field.key].max" type="number" inputmode="decimal" min="0" :step="field.step" placeholder="max" :aria-label="field.label + ' maximum'" />
          </div>
        </fieldset>
      </div>
    </section>
  `,
};
