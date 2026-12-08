import CardFilters from 'components/CardFilters.js';
import CardTile from 'components/CardTile.js';
import GroupPicker from 'components/GroupPicker.js';
import StarterDeckAdd from 'components/StarterDeckAdd.js';
import { authStore, collectionStore, saleStore, wantedStore, marketStore } from 'store';
import { getSources, getSourceCards } from 'data/optcg-api.js';
import { loadAllCards } from 'data/related.js';
import { fromApi, emptyFilters, filterCards, sortCards, formatPrice } from 'data/cards.js';
import { NO_GROUP, qtyIn } from 'data/collection.js';
import { hasDeckList } from 'data/starterDecks.js';

const RANGES = ['cost', 'power', 'counter', 'life', 'price'];
const ALL = 'all'; // .../sets/all: every set and starter deck, to search them all
const PAGE = 60; // render in chunks ("All sets" has thousands of cards)

// Collection → "Sets": a whole set / starter deck from the API next to someone's copies.
// The owner (editable) sets quantities here; the copies added go to the "Adding to" group.
// Visitors see what that person owns and what's missing.
export default {
  components: { CardFilters, CardTile, GroupPicker, StarterDeckAdd },
  props: {
    source: String, // "OP-01", "ST-01", "all"… ('' = the first set)
    owned: { type: Object, required: true }, // the page owner's collection cards { [id]: entry }
    ownerName: { type: String, default: '' }, // visitors: "mando owns 40 / 121"
    editable: Boolean, // my own collection
    basePath: { type: String, required: true }, // "/collection/mando/sets"
  },
  emits: ['open', 'loaded', 'resolve'],
  data() {
    return {
      collectionStore,
      saleStore,
      wantedStore,
      marketStore,
      sources: [],
      sourcesError: '',
      cards: [],
      loading: false,
      error: '',
      filters: emptyFilters(RANGES),
      sort: 'code',
      limit: PAGE,
      partial: 0, // "All sets": how many sets could not be loaded
      all: ALL,
      notice: '', // after "Add the whole starter deck"
    };
  },
  computed: {
    currentId() {
      return this.source || '';
    },
    isAll() {
      return this.currentId === ALL;
    },
    current() {
      if (this.isAll) return { id: ALL, name: 'All sets' };
      return this.sources.find(item => item.id === this.currentId) || null;
    },
    // "All sets": the set filter of CardFilters
    setOptions() {
      if (!this.isAll) return [];
      const sets = new Map();
      for (const card of this.cards) if (card.setId && !sets.has(card.setId)) sets.set(card.setId, card.setName || card.setId);
      return [...sets].map(([id, name]) => ({ id, name })).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
    },
    addTo: {
      get() {
        return this.collectionStore.addToGroup;
      },
      set(id) {
        this.collectionStore.setAddTo(id);
      },
    },
    // a starter deck we know the contents of: add it all at once
    deckList() {
      return this.editable && this.current?.kind === 'deck' && hasDeckList(this.current.id) && this.cards.length > 0;
    },
    boosters() {
      return this.sources.filter(item => item.kind === 'set');
    },
    decks() {
      return this.sources.filter(item => item.kind === 'deck');
    },
    visible() {
      return sortCards(filterCards(this.cards, this.filters, card => this.qty(card.id)), this.sort);
    },
    shown() {
      return this.visible.slice(0, this.limit);
    },
    progress() {
      const owned = this.cards.filter(card => this.qty(card.id) > 0).length;
      const size = this.cards.length;
      return { owned, size, percent: size ? Math.round((owned / size) * 100) : 0 };
    },
    // per source, how many owned (for the select labels)
    ownedBySource() {
      const counts = {};
      for (const entry of Object.values(this.owned)) counts[entry.s] = (counts[entry.s] || 0) + 1;
      return counts;
    },
  },
  watch: {
    currentId: {
      immediate: true,
      handler(id) {
        if (id) this.loadCards(id);
      },
    },
    filters: { deep: true, handler() { this.limit = PAGE; } },
    sort() { this.limit = PAGE; },
  },
  async created() {
    if (this.editable) this.marketStore.load(); // demand badges
    try {
      this.sources = await getSources();
      if (!this.source && this.sources[0]) this.$emit('resolve', this.sources[0].id);
    } catch {
      this.sourcesError = 'Could not load the list of sets. Are you offline?';
    }
  },
  methods: {
    qty(id) {
      return this.owned[id]?.q || 0;
    },
    async loadCards(id) {
      this.loading = true;
      this.error = '';
      this.cards = [];
      this.partial = 0;
      this.limit = PAGE;
      if (id === ALL) return this.loadAll();
      try {
        const list = await getSourceCards(id);
        if (id !== this.currentId) return; // user already moved on
        this.cards = list.map(fromApi);
        this.$emit('loaded', this.cards);
        const name = this.current?.name || this.cards[0]?.setName;
        if (this.editable && authStore.uid) this.collectionStore.rememberSet(id, name, this.cards.length);
      } catch {
        this.error = 'Could not load this set. Are you offline?';
      } finally {
        if (id === this.currentId) this.loading = false;
      }
    },
    // every set and starter deck, one copy of each card (shared with "Related cards")
    async loadAll() {
      try {
        const { cards, failed } = await loadAllCards();
        if (this.currentId !== ALL) return;
        this.partial = failed;
        this.cards = cards;
        this.$emit('loaded', this.cards);
      } catch {
        if (this.currentId === ALL) this.error = 'Could not load the sets. Are you offline?';
      } finally {
        if (this.currentId === ALL) this.loading = false;
      }
    },
    // "Adding to" a group: how many copies are in it
    caption(card) {
      if (!this.editable || this.addTo === NO_GROUP) return '';
      const n = qtyIn(this.owned[card.id], this.addTo);
      return n ? `×${n} in this group` : '';
    },
    selectSource(id) {
      this.filters = { ...emptyFilters(RANGES), owned: this.filters.owned };
      this.$router.push(this.basePath + '/' + encodeURIComponent(id));
    },
    priceTag(card) {
      if (!this.editable) return '';
      const item = this.saleStore.item(card.id);
      if (!item) return '';
      return item.price != null ? formatPrice(item.price) : 'For sale';
    },
    onChange(card, qty) {
      if (this.editable) this.collectionStore.setQty(card, qty, this.addTo);
    },
    // one copy of every card still missing in what is on screen (after filters)
    addMissing() {
      const missing = this.visible.filter(card => !this.qty(card.id));
      if (!missing.length) return;
      if (!confirm(`Add 1 copy of ${missing.length} cards?`)) return;
      missing.forEach(card => this.collectionStore.setQty(card, 1, this.addTo));
    },
    onDeckAdded(message) {
      this.notice = message;
      clearTimeout(this.noticeTimer);
      this.noticeTimer = setTimeout(() => { this.notice = ''; }, 6000);
    },
    exportJson() {
      const blob = new Blob([JSON.stringify(this.collectionStore.data, null, 2)], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `optcg-collection-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(link.href);
    },
  },
  template: /*html*/`
    <section class="set-browser" aria-label="Browse a set">
      <div class="set-browser-head">
        <div>
          <h2>{{ current ? current.name : 'Choose a set' }}</h2>
          <p v-if="isAll" class="muted small">Search any card of every set and starter deck.</p>
          <template v-else-if="current && cards.length">
            <p class="muted small">
              {{ editable ? '' : ownerName + ' owns ' }}{{ progress.owned }} / {{ progress.size }} cards{{ editable ? ' owned' : '' }} ({{ progress.percent }}%)
            </p>
            <span class="bar wide"><span :style="{ width: progress.percent + '%' }"></span></span>
          </template>
        </div>
        <div class="set-browser-tools">
          <select
            class="source-select"
            :value="currentId"
            @change="selectSource($event.target.value)"
            aria-label="Set or starter deck"
          >
            <option v-if="!currentId" value="" disabled>Choose a set…</option>
            <option :value="all">🔎 All sets (search)</option>
            <optgroup label="Booster sets">
              <option v-for="item in boosters" :key="item.id" :value="item.id">
                {{ item.id }} · {{ item.name }}{{ ownedBySource[item.id] ? ' (' + ownedBySource[item.id] + ')' : '' }}
              </option>
            </optgroup>
            <optgroup label="Starter decks">
              <option v-for="item in decks" :key="item.id" :value="item.id">
                {{ item.id }} · {{ item.name }}{{ ownedBySource[item.id] ? ' (' + ownedBySource[item.id] + ')' : '' }}
              </option>
            </optgroup>
          </select>
          <StarterDeckAdd v-if="deckList" :deck="current" :cards="cards" @added="onDeckAdded" />
          <template v-if="editable">
            <GroupPicker v-model="addTo" />
            <div class="action-row">
              <button type="button" class="btn ghost small" :disabled="loading || !visible.length" @click="addMissing">+1 to all missing shown</button>
              <button type="button" class="btn ghost small" @click="exportJson">Export JSON</button>
            </div>
          </template>
        </div>
      </div>

      <p v-if="notice" class="banner ok small" role="status">{{ notice }}</p>
      <p v-if="sourcesError" class="error" role="alert">{{ sourcesError }}</p>
      <p v-if="partial" class="banner small">{{ partial }} {{ partial === 1 ? 'set' : 'sets' }} could not be loaded: some cards may be missing.</p>

      <CardFilters :filters="filters" :cards="cards" :sets="setOptions" show-owned v-model:sort="sort" />
      <p v-if="isAll && !filters.query && !loading" class="muted small">Type a name or number above (e.g. Zoro or OP12-020) to search every set.</p>

      <div v-if="loading" class="empty">
        <div class="spinner"></div>
        <p>Loading cards…</p>
      </div>
      <div v-else-if="error" class="empty" role="alert">
        <p>{{ error }}</p>
        <button type="button" class="btn" @click="loadCards(currentId)">Try again</button>
      </div>
      <template v-else-if="currentId">
        <p class="result-count muted small">{{ visible.length }} of {{ cards.length }} cards</p>
        <section class="card-grid">
          <CardTile
            v-for="card in shown" :key="card.id"
            :card="card"
            :qty="qty(card.id)"
            :price-tag="priceTag(card)"
            :caption="caption(card)"
            :demand="editable ? marketStore.demandFromOthers(card.id).length : 0"
            :wanted="wantedStore.wantedQty(card.id) > 0"
            :editable="editable"
            dim-missing
            @open="$emit('open', $event)"
            @change="onChange"
          />
        </section>
        <div v-if="shown.length < visible.length" class="more">
          <button type="button" class="btn" @click="limit += 60">Show more ({{ visible.length - shown.length }} left)</button>
        </div>
        <p v-if="!visible.length" class="empty">No cards match these filters.</p>
      </template>
    </section>
  `,
};
