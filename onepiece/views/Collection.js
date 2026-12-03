import MainHeader from 'components/MainHeader.js';
import CardFilters from 'components/CardFilters.js';
import CardTile from 'components/CardTile.js';
import CardModal from 'components/CardModal.js';
import QrShare from 'components/QrShare.js';
import VisitTheme from 'components/VisitTheme.js';
import template from 'templates/Collection.js';
import publicPage from 'views/publicPage.js';

import { collectionStore, saleStore } from 'store';
import { fromEntry } from 'data/collection.js';
import { emptyFilters, filterCards, sortCards, formatPrice } from 'data/cards.js';

const PAGE = 60; // render in chunks: big collections stay smooth on phones

// #/collection/:username — public, read-only. The owner can edit from the card dialog.
export default {
  mixins: [publicPage('collection')],
  components: { MainHeader, CardFilters, CardTile, CardModal, QrShare, VisitTheme },
  data() {
    return {
      collectionStore,
      saleStore,
      filters: emptyFilters(['cost', 'power', 'counter', 'life', 'price']),
      sort: 'code',
      limit: PAGE,
      selected: null,
    };
  },
  computed: {
    cards() {
      const { cards, sets } = this.pageData;
      return Object.entries(cards).map(([id, entry]) => fromEntry(id, entry, sets));
    },
    visible() {
      return sortCards(filterCards(this.cards, this.filters), this.sort);
    },
    shown() {
      return this.visible.slice(0, this.limit);
    },
    totals() {
      let copies = 0;
      let value = 0;
      for (const card of this.cards) {
        const q = this.qty(card.id);
        copies += q;
        value += q * (Number(card.price) || 0);
      }
      return { unique: this.cards.length, copies, value: formatPrice(value) };
    },
    // one tile per set with owned cards, with completion when the size is known
    setProgress() {
      const bySet = new Map();
      for (const card of this.cards) {
        if (!bySet.has(card.setId)) bySet.set(card.setId, { id: card.setId, name: card.setName, owned: 0 });
        bySet.get(card.setId).owned++;
      }
      return [...bySet.values()]
        .map(set => {
          const size = this.pageData.sets[set.id]?.size || 0;
          return { ...set, size, percent: size ? Math.min(100, Math.round((set.owned / size) * 100)) : null };
        })
        .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
    },
    setOptions() {
      return this.setProgress.map(({ id, name }) => ({ id, name }));
    },
  },
  watch: {
    filters: { deep: true, handler() { this.limit = PAGE; } },
    sort() { this.limit = PAGE; },
  },
  methods: {
    qty(id) {
      return this.pageData.cards[id]?.q || 0;
    },
    // price tags only on my own page (visitors see prices in the sale page)
    priceTag(card) {
      if (!this.isMine) return '';
      const item = this.saleStore.item(card.id);
      if (!item) return '';
      return item.price != null ? formatPrice(item.price) : 'For sale';
    },
    toggleSet(id) {
      this.filters.set = this.filters.set === id ? '' : id;
    },
    onChange(card, qty) {
      if (this.isMine) this.collectionStore.setQty(card, qty);
    },
  },
  template,
};
