import MainHeader from 'components/MainHeader.js';
import CardFilters from 'components/CardFilters.js';
import CardTile from 'components/CardTile.js';
import CardModal from 'components/CardModal.js';
import QrShare from 'components/QrShare.js';
import template from 'templates/Sale.js';
import publicPage from 'views/publicPage.js';

import { collectionStore, cartStore, wantedStore, marketStore } from 'store';
import { fromItem } from 'data/sale.js';
import { emptyFilters, filterCards, sortCards, formatPrice, SALE_SORTS } from 'data/cards.js';

const PAGE = 60;
const RANGES = ['ask', 'cost', 'power', 'counter', 'life'];

// #/sale/:username — public showcase of someone's cards for sale, searchable by every
// card property. Visitors add cards to their cart; the owner edits listings in the dialog.
export default {
  mixins: [publicPage('sale')],
  components: { MainHeader, CardFilters, CardTile, CardModal, QrShare },
  data() {
    return {
      collectionStore,
      cartStore,
      wantedStore,
      marketStore,
      filters: emptyFilters(RANGES),
      sort: 'added',
      sorts: SALE_SORTS,
      limit: PAGE,
      selectedId: null,
      added: '', // short confirmation after "Add to cart"
    };
  },
  computed: {
    cards() {
      return Object.entries(this.pageData.items).map(([id, item]) => fromItem(id, item));
    },
    // reselect from the live list, so the dialog follows edits
    selected() {
      return this.cards.find(card => card.id === this.selectedId) || null;
    },
    visible() {
      return sortCards(filterCards(this.cards, this.filters), this.sort);
    },
    shown() {
      return this.visible.slice(0, this.limit);
    },
    totals() {
      const copies = this.cards.reduce((sum, card) => sum + card.forSale, 0);
      return { listings: this.cards.length, copies };
    },
    setOptions() {
      const sets = new Map();
      for (const card of this.cards) {
        if (card.setId && !sets.has(card.setId)) sets.set(card.setId, { id: card.setId, name: card.setName || card.setId });
      }
      return [...sets.values()].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
    },
    seller() {
      return this.owner ? { uid: this.owner.uid, ...this.owner.profile } : null;
    },
  },
  watch: {
    filters: { deep: true, handler() { this.limit = PAGE; } },
    sort() { this.limit = PAGE; },
  },
  created() {
    // demand badges on my own sale page
    this.$watch('isMine', isMine => { if (isMine) this.marketStore.load(); }, { immediate: true });
  },
  methods: {
    priceTag(card) {
      return card.ask != null ? formatPrice(card.ask) : 'Ask';
    },
    cartQty(card) {
      return this.seller ? this.cartStore.qtyOf(this.seller.uid, card.id) : 0;
    },
    addToCart(card, q) {
      if (!this.seller || this.isMine) return;
      this.cartStore.add(this.seller, card, q);
      this.added = `${card.name} added to your cart.`;
      clearTimeout(this.addedTimer);
      this.addedTimer = setTimeout(() => { this.added = ''; }, 3000);
    },
    onChange(card, qty) {
      if (this.isMine) this.collectionStore.setQty(card, qty);
    },
  },
  template,
};
