import {
  FRAMES, RARITIES, ATTRIBUTES, MONSTER_TYPES, SPELL_TRAP_TYPES, RANGE_FIELDS, SORTS,
  filtersActive, clearedFilters,
} from 'data/cards.js';
import QtyViewSwitch from 'components/QtyViewSwitch.js';

// Search + filter bar. Mutates the `filters` object it receives (reactive in the parent).
// "More filters" shows the monster / spell / trap type + one min/max pair per key of filters.ranges.
export default {
  components: { QtyViewSwitch },
  props: {
    filters: { type: Object, required: true },
    sets: { type: Array, default: () => [] }, // [{ id, name }]: shows the set select when not empty
    showOwned: Boolean, // manage mode: all / owned / missing
    showMode: Boolean, // listings: any / for sale / for trade
    sort: String, // shows the sort select when given (v-model:sort)
    sorts: { type: Array, default: () => SORTS },
    placeholder: { type: String, default: 'Search name, set code, archetype or effect…' },
  },
  emits: ['update:sort'],
  data() {
    return {
      frames: FRAMES,
      rarities: RARITIES,
      attributes: ATTRIBUTES,
      monsterTypes: MONSTER_TYPES,
      spellTrapTypes: SPELL_TRAP_TYPES,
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
    hasMore() {
      return this.rangeFields.length > 0;
    },
    // how many advanced filters are in use, for the toggle label
    moreCount() {
      const ranges = Object.values(this.filters.ranges || {})
        .filter(range => range.min !== '' || range.max !== '').length;
      return ranges + (this.filters.race ? 1 : 0);
    },
  },
  methods: {
    clear() {
      Object.assign(this.filters, clearedFilters(this.filters));
    },
  },
  template: /*html*/`
    <section class="filters" aria-label="Filters">
      <input
        v-model="filters.query"
        type="search"
        class="search"
        :placeholder="placeholder"
        aria-label="Search cards"
        autocomplete="off"
      />
      <div class="filter-row">
        <select v-if="sets.length" v-model="filters.set" aria-label="Set">
          <option value="">All sets</option>
          <option v-for="set in sets" :key="set.id" :value="set.id">{{ set.id }} · {{ set.name }}</option>
        </select>
        <select v-model="filters.frame" aria-label="Card type">
          <option value="">All card types</option>
          <option v-for="frame in frames" :key="frame.key" :value="frame.key">{{ frame.label }}</option>
        </select>
        <select v-model="filters.attribute" aria-label="Attribute">
          <option value="">All attributes</option>
          <option v-for="attribute in attributes" :key="attribute" :value="attribute">{{ attribute }}</option>
        </select>
        <select v-model="filters.rarity" aria-label="Rarity">
          <option value="">All rarities</option>
          <option v-for="rarity in rarities" :key="rarity.code" :value="rarity.code">{{ rarity.name }}</option>
        </select>
        <select v-if="sort !== undefined" :value="sort" @change="$emit('update:sort', $event.target.value)" aria-label="Sort by">
          <option v-for="option in sorts" :key="option.key" :value="option.key">Sort: {{ option.label }}</option>
        </select>
        <select v-if="showMode" v-model="filters.mode" aria-label="Sale or trade">
          <option value="">Sale or trade</option>
          <option value="sale">For sale</option>
          <option value="trade">For trade</option>
        </select>
        <div v-if="showOwned" class="segmented" role="group" aria-label="Ownership">
          <button type="button" :class="{ on: filters.owned === 'all' }" @click="filters.owned = 'all'">All</button>
          <button type="button" :class="{ on: filters.owned === 'owned' }" @click="filters.owned = 'owned'">Owned</button>
          <button type="button" :class="{ on: filters.owned === 'missing' }" @click="filters.owned = 'missing'">Missing</button>
        </div>
        <button
          v-if="hasMore"
          type="button"
          class="btn ghost small"
          :aria-expanded="showMore"
          @click="showMore = !showMore"
        >{{ showMore ? 'Fewer filters' : 'More filters' }}<template v-if="moreCount"> ({{ moreCount }})</template></button>
        <button v-if="active" type="button" class="btn ghost small" @click="clear">Clear</button>
        <QtyViewSwitch />
      </div>

      <div v-if="hasMore && showMore" class="more-filters">
        <label class="range-field">
          <span>Type</span>
          <select v-model="filters.race">
            <option value="">Any</option>
            <optgroup label="Monster">
              <option v-for="race in monsterTypes" :key="'m-' + race" :value="race">{{ race }}</option>
            </optgroup>
            <optgroup label="Spell / Trap">
              <option v-for="race in spellTrapTypes" :key="'s-' + race" :value="race">{{ race }}</option>
            </optgroup>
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
