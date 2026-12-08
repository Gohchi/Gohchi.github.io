import MainHeader from 'components/MainHeader.js';
import PageFooter from 'components/PageFooter.js';
import CardFilters from 'components/CardFilters.js';
import CardTile from 'components/CardTile.js';
import CardModal from 'components/CardModal.js';
import CollectionImport from 'components/CollectionImport.js';
import FolderBoard from 'components/FolderBoard.js';
import template from 'templates/Collection.js';

import { authStore, cardsStore, collectionStore } from 'store';
import { emptyFilters, filterCards, sortCards, formatPrice, priceOf, FINISHES } from 'data/cards.js';
import { entryKey, qtyIn, sortedGroups, NO_GROUP, NO_GROUP_NAME } from 'data/collection.js';

const PAGE = 60; // render in chunks: big collections stay smooth on phones
const NONE = Object.freeze({ nonfoil: 0, foil: 0, etched: 0 });

// #/ — the cards I own. Anyone can look; the owner edits from the card dialog,
// imports lists and sorts copies into folders.
export default {
  components: { MainHeader, PageFooter, CardFilters, CardTile, CardModal, CollectionImport, FolderBoard },
  data() {
    return {
      authStore,
      cardsStore,
      collectionStore,
      filters: emptyFilters(),
      sort: 'number',
      limit: PAGE,
      selected: null,
      group: '', // '' = every copy, NO_GROUP or a group id
      view: 'grid', // 'grid' | 'folders' (owner only)
      folder: NO_GROUP,
    };
  },
  computed: {
    loading() {
      return this.cardsStore.status === 'loading' || this.cardsStore.status === 'idle' ||
        (this.collectionStore.status !== 'ready' && !Object.keys(this.collectionStore.cards).length);
    },
    counts() {
      return this.collectionStore.counts;
    },
    // owned cards with their data (ids missing from the card data are counted apart)
    cards() {
      return Object.keys(this.counts).map(id => this.cardsStore.byId[id]).filter(Boolean);
    },
    unknown() {
      return this.cardsStore.status === 'ready' ? Object.keys(this.counts).filter(id => !this.cardsStore.byId[id]).length : 0;
    },
    filtered() {
      const counts = card => this.counts[card.id] || NONE;
      const decks = card => this.cardsStore.decksOf(card.id);
      return sortCards(filterCards(this.cards, this.filters, counts, decks), this.sort, card => this.addedOf(card));
    },
    visible() {
      return this.group ? this.filtered.filter(card => this.groupCounts(card).total > 0) : this.filtered;
    },
    shown() {
      return this.visible.slice(0, this.limit);
    },
    // the owned entries of the filtered cards, for the folder view
    entries() {
      return this.filtered.flatMap(card => FINISHES
        .filter(finish => this.counts[card.id]?.[finish])
        .map(finish => ({ key: entryKey(card.id, finish), card, finish })));
    },
    totals() {
      let copies = 0;
      let foils = 0;
      let value = 0;
      for (const card of this.cards) {
        for (const finish of FINISHES) {
          const q = this.counts[card.id]?.[finish] || 0;
          copies += q;
          if (finish !== 'nonfoil') foils += q;
          value += q * (priceOf(card, finish) ?? priceOf(card, 'nonfoil') ?? 0);
        }
      }
      return { unique: this.cards.length, copies, foils, value: formatPrice(value) };
    },
    // one chip per set: owned / size
    setProgress() {
      const owned = {};
      for (const card of this.cards) owned[card.set] = (owned[card.set] || 0) + 1;
      return this.cardsStore.sets
        .filter(set => set.kind !== 'extra' || owned[set.code])
        .map(set => ({
          ...set,
          owned: owned[set.code] || 0,
          percent: set.size ? Math.min(100, Math.round(((owned[set.code] || 0) / set.size) * 100)) : 0,
        }));
    },
    // All · No group · my groups, with copy counts (only when there are groups)
    groupChips() {
      const groups = sortedGroups(this.collectionStore.data);
      if (!groups.length) return [];
      const entries = Object.values(this.collectionStore.cards);
      const copies = id => entries.reduce((sum, entry) => sum + qtyIn(entry, id), 0);
      return [
        { id: '', name: 'All', copies: this.totals.copies },
        { id: NO_GROUP, name: NO_GROUP_NAME, copies: copies(NO_GROUP) },
        ...groups.map(group => ({ id: group.id, name: group.name, copies: copies(group.id) })),
      ];
    },
    isOwner() {
      return this.authStore.isOwner;
    },
  },
  watch: {
    filters: { deep: true, handler() { this.limit = PAGE; } },
    sort() { this.limit = PAGE; },
    group() { this.limit = PAGE; },
    groupChips(chips) {
      if (this.group && !chips.some(chip => chip.id === this.group)) this.group = '';
    },
    isOwner(owner) {
      if (!owner) this.view = 'grid';
    },
  },
  methods: {
    addedOf(card) {
      return FINISHES.map(finish => this.collectionStore.cards[entryKey(card.id, finish)]?.a || '').sort().pop();
    },
    // copies per finish in the picked group (all of them with no group picked)
    groupCounts(card) {
      const all = this.counts[card.id] || NONE;
      if (!this.group) return { ...all, total: all.nonfoil + all.foil + all.etched };
      const result = { total: 0 };
      for (const finish of FINISHES) {
        result[finish] = qtyIn(this.collectionStore.cards[entryKey(card.id, finish)], this.group);
        result.total += result[finish];
      }
      return result;
    },
    toggleSet(code) {
      this.filters.set = this.filters.set === code ? '' : code;
    },
    onImported(groupId) {
      this.folder = groupId;
      this.view = 'folders';
    },
  },
  template,
};
