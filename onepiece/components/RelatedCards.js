import CardTile from 'components/CardTile.js';
import { collectionStore } from 'store';
import { loadAllCards, buildIndex, relatedTo, traitCards } from 'data/related.js';

const PAGE = 12; // tiles per group before "Show all"

// built once per page load, shared by every card dialog
let indexPromise = null;
function getIndex() {
  if (!indexPromise) {
    indexPromise = loadAllCards().then(({ cards }) => buildIndex(cards));
    indexPromise.catch(() => { indexPromise = null; });
  }
  return indexPromise;
}

// "Related cards" in the card dialog (like Master Duel): other versions, the same character,
// the cards it names, the cards that name it, and its traits. Every set is loaded the first
// time it's opened. Picking a card emits "open" (the dialog shows it, with a Back button).
export default {
  components: { CardTile },
  props: {
    card: { type: Object, required: true },
  },
  emits: ['open'],
  data() {
    return {
      collectionStore,
      shown: false,
      status: '', // '' | 'loading' | 'ready' | 'error'
      index: null,
      trait: '', // the open trait chip
      expanded: {}, // group key -> show every card
    };
  },
  computed: {
    // the full card (the collection / sale docs only keep a few fields)
    full() {
      return this.index ? this.index.byCardId.get(this.card.id) || this.card : this.card;
    },
    related() {
      return this.index ? relatedTo(this.full, this.index) : null;
    },
    groups() {
      const related = this.related;
      if (!related) return [];
      const list = [
        { key: 'versions', title: 'Other versions', hint: 'Same card number: alternate arts and reprints', cards: related.versions },
        { key: 'same', title: 'Same character', hint: 'Other cards with this name', cards: related.sameName },
        { key: 'mentioned', title: 'Named in its text', cards: related.mentioned },
        { key: 'namedBy', title: 'Cards that name it', hint: 'Their text mentions [' + this.baseName + ']', cards: related.namedBy },
      ];
      if (this.trait) {
        const { has, mentionedBy } = traitCards(this.trait, this.index);
        list.push(
          { key: 'trait', title: `“${this.trait}” cards`, cards: has.filter(card => card.code !== this.full.code) },
          { key: 'traitBy', title: `Cards that mention “${this.trait}”`, cards: mentionedBy },
        );
      }
      return list.filter(group => group.cards.length);
    },
    // traits read from its text that it doesn't have itself
    textTraits() {
      if (!this.related) return [];
      const own = new Set(this.related.traits.map(trait => trait.toLowerCase()));
      return [...new Set(this.related.mentionedTraits)].filter(trait => !own.has(trait.toLowerCase()));
    },
    baseName() {
      return String(this.card.name).replace(/(\s*\([^()]*\))+\s*$/, '');
    },
    empty() {
      return this.status === 'ready' && !this.groups.length && !this.related.traits.length && !this.textTraits.length;
    },
  },
  watch: {
    'card.id'() {
      this.trait = '';
      this.expanded = {};
    },
  },
  methods: {
    async toggle() {
      this.shown = !this.shown;
      if (this.shown && !this.index) await this.load();
    },
    async load() {
      this.status = 'loading';
      try {
        this.index = await getIndex();
        this.status = 'ready';
      } catch {
        this.status = 'error';
      }
    },
    pickTrait(trait) {
      this.trait = this.trait === trait ? '' : trait;
      this.expanded = { ...this.expanded, trait: false, traitBy: false };
    },
    visible(group) {
      return this.expanded[group.key] ? group.cards : group.cards.slice(0, PAGE);
    },
    qty(card) {
      return this.collectionStore.qty(card.id);
    },
  },
  template: /*html*/`
    <section class="related" :class="{ open: shown }">
      <button type="button" class="btn ghost small related-toggle" :aria-expanded="shown" @click="toggle">
        {{ shown ? '▾' : '▸' }} Related cards
      </button>
      <template v-if="shown">
        <p v-if="status === 'loading'" class="muted small"><span class="spinner inline"></span> Loading every set…</p>
        <p v-else-if="status === 'error'" class="muted small" role="alert">
          Couldn’t load the sets. Are you offline?
          <button type="button" class="link-btn" @click="load">Try again</button>
        </p>
        <template v-else-if="status === 'ready'">
          <div v-if="related.traits.length" class="related-traits">
            <span class="muted small">Traits:</span>
            <button
              v-for="name in related.traits" :key="name" type="button"
              class="tag trait-chip" :class="{ active: trait === name }" :aria-pressed="trait === name"
              @click="pickTrait(name)"
            >{{ name }}</button>
          </div>
          <div v-if="textTraits.length" class="related-traits">
            <span class="muted small">Its text mentions:</span>
            <button
              v-for="name in textTraits" :key="name" type="button"
              class="tag trait-chip" :class="{ active: trait === name }" :aria-pressed="trait === name"
              @click="pickTrait(name)"
            >{{ name }}</button>
          </div>

          <div v-for="group in groups" :key="group.key" class="related-group">
            <h3 class="related-title" :title="group.hint">{{ group.title }} <span class="muted">({{ group.cards.length }})</span></h3>
            <div class="related-grid">
              <CardTile v-for="item in visible(group)" :key="item.id" :card="item" :qty="qty(item)" @open="$emit('open', item)" />
            </div>
            <button
              v-if="group.cards.length > visible(group).length" type="button" class="link-btn small"
              @click="expanded = { ...expanded, [group.key]: true }"
            >Show all {{ group.cards.length }}</button>
          </div>
          <p v-if="empty" class="muted small">No related cards found.</p>
        </template>
      </template>
    </section>
  `,
};
