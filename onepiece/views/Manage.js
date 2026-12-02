import MainHeader from 'components/MainHeader.js';
import CardFilters from 'components/CardFilters.js';
import CardTile from 'components/CardTile.js';
import CardModal from 'components/CardModal.js';
import template from 'templates/Manage.js';

import { authStore, collectionStore, saleStore, profileStore, wantedStore, marketStore } from 'store';
import { getSources, getSourceCards } from 'data/optcg-api.js';
import { fromApi, emptyFilters, filterCards, sortCards, formatPrice } from 'data/cards.js';

const RANGES = ['cost', 'power', 'counter', 'life', 'price'];

// Manage mode (owner only): browse a set / starter deck from the API and set quantities.
export default {
  components: { MainHeader, CardFilters, CardTile, CardModal },
  props: {
    source: String, // route param: "OP-01", "ST-01"…
  },
  data() {
    return {
      authStore,
      collectionStore,
      saleStore,
      wantedStore,
      marketStore,
      profileStore,
      sources: [],
      sourcesError: '',
      cards: [],
      loading: false,
      error: '',
      filters: emptyFilters(RANGES),
      sort: 'code',
      selected: null,
    };
  },
  computed: {
    currentId() {
      return this.source || this.sources[0]?.id || '';
    },
    current() {
      return this.sources.find(item => item.id === this.currentId) || null;
    },
    boosters() {
      return this.sources.filter(item => item.kind === 'set');
    },
    decks() {
      return this.sources.filter(item => item.kind === 'deck');
    },
    visible() {
      return sortCards(filterCards(this.cards, this.filters, card => this.collectionStore.qty(card.id)), this.sort);
    },
    progress() {
      const owned = this.cards.filter(card => this.collectionStore.qty(card.id) > 0).length;
      const size = this.cards.length;
      return { owned, size, percent: size ? Math.round((owned / size) * 100) : 0 };
    },
    // per source, how many owned (for the select labels)
    ownedBySource() {
      const counts = {};
      for (const entry of Object.values(this.collectionStore.cards)) {
        counts[entry.s] = (counts[entry.s] || 0) + 1;
      }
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
    // the owner may sign in on this page: remember the size of the set on screen
    'authStore.uid'(uid) {
      if (uid && this.current && this.cards.length) {
        this.collectionStore.rememberSet(this.current.id, this.current.name, this.cards.length);
      }
    },
  },
  async created() {
    this.marketStore.load(); // demand badges
    try {
      this.sources = await getSources();
    } catch {
      this.sourcesError = 'Could not load the list of sets. Are you offline?';
    }
  },
  methods: {
    async loadCards(id) {
      this.loading = true;
      this.error = '';
      this.cards = [];
      try {
        const list = await getSourceCards(id);
        if (id !== this.currentId) return; // user already moved on
        this.cards = list.map(fromApi);
        const name = this.current?.name || this.cards[0]?.setName;
        if (this.authStore.uid) this.collectionStore.rememberSet(id, name, this.cards.length);
      } catch {
        this.error = 'Could not load this set. Are you offline?';
      } finally {
        this.loading = false;
      }
    },
    selectSource(id) {
      this.filters = { ...emptyFilters(RANGES), owned: this.filters.owned };
      this.$router.push({ name: 'manage', params: { source: id } });
    },
    priceTag(card) {
      const item = this.saleStore.item(card.id);
      if (!item) return '';
      return item.price != null ? formatPrice(item.price) : 'For sale';
    },
    onChange(card, qty) {
      if (this.authStore.uid) this.collectionStore.setQty(card, qty);
    },
    // one copy of every card still missing in what is on screen (after filters)
    addMissing() {
      const missing = this.visible.filter(card => !this.collectionStore.qty(card.id));
      if (!missing.length) return;
      if (!confirm(`Add 1 copy of ${missing.length} cards?`)) return;
      missing.forEach(card => this.collectionStore.setQty(card, 1));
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
  template,
};
