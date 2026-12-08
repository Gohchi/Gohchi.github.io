import {
  COLORS, RARITIES, TYPES, ATTRIBUTES, RANGE_FIELDS, SORTS,
  filtersActive, clearedFilters, cardTraits, setTraitSplitter,
} from 'data/cards.js';
import QtyViewSwitch from 'components/QtyViewSwitch.js';
import { loadIndex, traitsOf } from 'data/related.js';

let uid = 0;

// Search + filter bar. Mutates the `filters` object it receives (reactive in the parent).
// "More filters" shows attribute + one min/max pair per key of filters.ranges.
export default {
  components: { QtyViewSwitch },
  props: {
    filters: { type: Object, required: true },
    sets: { type: Array, default: () => [] }, // [{ id, name }]: shows the set select when not empty
    cards: { type: Array, default: () => [] }, // the cards of the view: the traits to offer
    showOwned: Boolean, // manage mode: all / owned / missing
    showMode: Boolean, // listings: any / for sale / for trade
    sort: String, // shows the sort select when given (v-model:sort)
    sorts: { type: Array, default: () => SORTS },
    placeholder: { type: String, default: 'Search name, number, type or effect…' },
  },
  emits: ['update:sort'],
  data() {
    return {
      colors: COLORS,
      rarities: RARITIES,
      types: TYPES,
      attributes: ATTRIBUTES,
      showMore: false,
      traitListId: 'trait-options-' + ++uid,
      traitInput: '',
      traitIndex: null, // data/related.js: splits "Straw Hat Crew Supernovas" into its traits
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
      return ranges + (this.filters.attribute ? 1 : 0);
    },
    // traits of the cards that still match the traits picked so far (so every option finds
    // something), "FILM" / "Film" as one, with how many cards have each
    traitOptions() {
      if (!this.traitIndex) return [];
      const picked = (this.filters.traits || []).map(trait => trait.toLowerCase());
      const counts = new Map();
      for (const card of this.cards) {
        const own = cardTraits(card).map(trait => trait.toLowerCase());
        if (!picked.every(trait => own.includes(trait))) continue;
        for (const key of new Set(own)) {
          if (!picked.includes(key)) counts.set(key, (counts.get(key) || 0) + 1);
        }
      }
      return [...counts]
        .map(([key, count]) => ({ name: this.traitIndex.displayTrait(key), count }))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
  },
  async mounted() {
    try {
      const index = await loadIndex();
      setTraitSplitter(card => traitsOf(card, index));
      this.traitIndex = index;
    } catch {
      // offline with nothing cached: no trait picker
    }
  },
  methods: {
    // picked from the list (not while typing: "Navy" is the start of "Navy SWORD")
    onTraitInput(event) {
      if (!event.inputType || event.inputType === 'insertReplacementText') this.addTrait();
    },
    // typed or picked from the list: only a trait that is offered
    addTrait() {
      const typed = this.traitInput.trim().toLowerCase();
      const match = typed && this.traitOptions.find(option => option.name.toLowerCase() === typed);
      if (!match) return;
      if (!this.filters.traits) this.filters.traits = [];
      this.filters.traits.push(match.name);
      this.traitInput = '';
    },
    removeTrait(trait) {
      this.filters.traits = this.filters.traits.filter(item => item !== trait);
    },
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
        <input
          v-if="traitIndex"
          v-model="traitInput"
          type="search"
          class="trait-input"
          :list="traitListId"
          :placeholder="filters.traits?.length ? '+ Another trait' : 'Trait…'"
          aria-label="Add a trait filter"
          autocomplete="off"
          @input="onTraitInput"
          @change="addTrait"
          @keydown.enter.prevent="addTrait"
        />
        <datalist v-if="traitIndex" :id="traitListId">
          <option v-for="option in traitOptions" :key="option.name" :value="option.name">{{ option.count }} {{ option.count === 1 ? 'card' : 'cards' }}</option>
        </datalist>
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

      <div v-if="filters.traits?.length" class="trait-filters" role="group" aria-label="Traits: cards with all of them">
        <span class="muted small">Traits:</span>
        <button
          v-for="trait in filters.traits" :key="trait"
          type="button" class="tag trait-chip active"
          :aria-label="'Remove the trait ' + trait"
          @click="removeTrait(trait)"
        >{{ trait }} <span aria-hidden="true">✕</span></button>
      </div>

      <div v-if="hasMore && showMore" class="more-filters">
        <label class="range-field">
          <span>Attribute</span>
          <select v-model="filters.attribute">
            <option value="">Any</option>
            <option v-for="attribute in attributes" :key="attribute" :value="attribute">{{ attribute }}</option>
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
