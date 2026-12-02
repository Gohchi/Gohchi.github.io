import MainHeader from 'components/MainHeader.js';
import PageFooter from 'components/PageFooter.js';
import CardFilters from 'components/CardFilters.js';
import CardTile from 'components/CardTile.js';
import CardModal from 'components/CardModal.js';
import template from 'templates/Market.js';

import { authStore, collectionStore, wantedStore, marketStore } from 'store';
import { marketCard } from 'data/market.js';
import { forMoney, forTrade, listingTag } from 'data/sale.js';
import { emptyFilters, filterCards, sortCards, formatPrice, MARKET_SORTS } from 'data/cards.js';

const PAGE = 60;
const RANGES = ['ask', 'level', 'atk', 'def', 'linkval'];

// Views of the market:
//  sale     every card someone sells
//  matches  cards on my "looking for" lists that someone sells
//  wanted   cards collectors are looking for (useful for sellers)
const VIEWS = [
  { key: 'sale', label: 'For sale' },
  { key: 'matches', label: 'On my lists', needsUser: true },
  { key: 'wanted', label: 'Wanted by collectors' },
];

// #/market — every card for sale from every user, and who is looking for what.
// ?q=LOB-EN001 pre-fills the search, ?view=matches opens a view.
export default {
  components: { MainHeader, PageFooter, CardFilters, CardTile, CardModal },
  data() {
    const query = this.$route.query;
    const filters = emptyFilters(RANGES);
    filters.query = String(query.q || '');
    return {
      authStore,
      collectionStore,
      wantedStore,
      marketStore,
      filters,
      sort: 'sellers',
      sorts: MARKET_SORTS,
      view: VIEWS.some(view => view.key === query.view) ? query.view : 'sale',
      limit: PAGE,
      selectedId: null,
    };
  },
  computed: {
    views() {
      return VIEWS.filter(view => !view.needsUser || this.authStore.uid);
    },
    cards() {
      return Object.entries(this.marketStore.index).map(([id, item]) => {
        // my own offers / wishes don't count in the numbers I see
        const offers = this.marketStore.offersFromOthers(id);
        const money = offers.filter(offer => forMoney(offer.mode));
        const prices = money.map(offer => offer.price).filter(price => price != null);
        return {
          ...marketCard(id, item),
          sellers: offers.length,
          ask: prices.length ? Math.min(...prices) : null,
          sale: money.length > 0,
          trade: offers.some(offer => forTrade(offer.mode)),
          demand: this.marketStore.demandFromOthers(id).length,
        };
      });
    },
    inView() {
      if (this.view === 'wanted') return this.cards.filter(card => card.demand > 0);
      const forSale = this.cards.filter(card => card.sellers > 0);
      if (this.view === 'matches') return forSale.filter(card => this.wantedStore.wantedQty(card.id) > 0);
      return forSale;
    },
    visible() {
      return sortCards(filterCards(this.inView, this.filters), this.sort);
    },
    shown() {
      return this.visible.slice(0, this.limit);
    },
    selected() {
      return this.cards.find(card => card.id === this.selectedId) || null;
    },
    totals() {
      const forSale = this.cards.filter(card => card.sellers > 0);
      const sellers = new Set(Object.keys(this.marketStore.index).flatMap(id => this.marketStore.offersFromOthers(id).map(offer => offer.uid)));
      return {
        cards: forSale.length,
        sellers: sellers.size,
        wanted: this.cards.filter(card => card.demand > 0).length,
        matches: forSale.filter(card => this.wantedStore.wantedQty(card.id) > 0).length,
      };
    },
    setOptions() {
      const sets = new Map();
      for (const card of this.inView) {
        if (card.setId && !sets.has(card.setId)) sets.set(card.setId, { id: card.setId, name: card.setName || card.setId });
      }
      return [...sets.values()].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
    },
  },
  watch: {
    filters: { deep: true, handler() { this.limit = PAGE; } },
    sort() { this.limit = PAGE; },
    view(view) {
      this.limit = PAGE;
      if (view === 'wanted' && this.sort === 'sellers') this.sort = 'demand';
      if (view !== 'wanted' && this.sort === 'demand') this.sort = 'sellers';
      this.$router.replace({ query: { ...this.$route.query, view: view === 'sale' ? undefined : view } });
    },
  },
  created() {
    this.marketStore.load();
  },
  methods: {
    priceTag(card) {
      if (!card.sellers) return '';
      const money = this.marketStore.offersFromOthers(card.id).filter(offer => forMoney(offer.mode));
      const format = price => (money.length > 1 ? 'from ' : '') + formatPrice(price);
      return listingTag(card.ask, card, format);
    },
    caption(card) {
      if (this.view === 'wanted' && !card.sellers) return `♥ ${card.demand} looking · not for sale`;
      return card.sellers === 1 ? '1 seller' : `${card.sellers} sellers`;
    },
  },
  template,
};
