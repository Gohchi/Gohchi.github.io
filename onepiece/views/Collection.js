import MainHeader from 'components/MainHeader.js';
import CardFilters from 'components/CardFilters.js';
import CardTile from 'components/CardTile.js';
import CardModal from 'components/CardModal.js';
import QrShare from 'components/QrShare.js';
import VisitTheme from 'components/VisitTheme.js';
import CollectionImport from 'components/CollectionImport.js';
import FolderBoard from 'components/FolderBoard.js';
import SetBrowser from 'components/SetBrowser.js';
import template from 'templates/Collection.js';
import publicPage from 'views/publicPage.js';
import cardLink from 'views/cardLink.js';

import { collectionStore, saleStore } from 'store';
import { fromEntry, qtyIn, sortedGroups, groupsLabel, NO_GROUP, NO_GROUP_NAME } from 'data/collection.js';
import { emptyFilters, filterCards, sortCards, formatPrice } from 'data/cards.js';

const PAGE = 60; // render in chunks: big collections stay smooth on phones
const SETS_OPEN_KEY = 'optcg-sets-open'; // the set list: one scrolling row, or every set

// #/collection/:username — public, read-only. The owner can edit from the card dialog.
// #/collection/:username/sets/:source: a whole set next to their copies (SetBrowser); the owner
// adds cards there (it used to be the Manage page).
export default {
  mixins: [publicPage('collection'), cardLink],
  props: {
    source: String, // Sets view: "OP-01", "all"…
  },
  components: { MainHeader, CardFilters, CardTile, CardModal, QrShare, VisitTheme, CollectionImport, FolderBoard, SetBrowser },
  data() {
    return {
      collectionStore,
      saleStore,
      filters: emptyFilters(['cost', 'power', 'counter', 'life', 'price']),
      sort: 'code',
      limit: PAGE,
      group: '', // '' = all the cards, NO_GROUP or a group id
      view: 'grid', // 'grid' | 'folders' (owner only); the Sets view comes from the route
      setCards: [], // Sets view: the cards of the set on screen (for the card dialog)
      folder: NO_GROUP, // open folder of the folder view
      setsOpen: localStorage.getItem(SETS_OPEN_KEY) === '1',
    };
  },
  computed: {
    cards() {
      const { cards, sets } = this.pageData;
      return Object.entries(cards).map(([id, entry]) => fromEntry(id, entry, sets));
    },
    // the card dialog (views/cardLink.js) looks the URL's card up here
    // (Sets view: also the cards of the set on screen, owned or not)
    cardPool() {
      return this.isSets ? [...this.setCards, ...this.cards] : this.cards;
    },
    // #/collection/:username/sets/:source
    isSets() {
      return this.$route.name === 'collection-sets';
    },
    basePath() {
      return '/collection/' + (this.owner?.profile.username || this.username);
    },
    setsPath() {
      return this.basePath + '/sets';
    },
    // filters + sort, every group
    filtered() {
      return sortCards(filterCards(this.cards, this.filters), this.sort);
    },
    visible() {
      return this.group ? this.filtered.filter(card => this.qty(card.id) > 0) : this.filtered;
    },
    // All · No group · my groups, with copy counts (the chips only show up when there are groups)
    groupChips() {
      const groups = sortedGroups(this.pageData);
      if (!groups.length) return [];
      const entries = Object.values(this.pageData.cards);
      const copies = id => entries.reduce((sum, entry) => sum + qtyIn(entry, id), 0);
      return [
        { id: '', name: 'All', copies: this.totals.copies },
        { id: NO_GROUP, name: NO_GROUP_NAME, copies: copies(NO_GROUP) },
        ...groups.map(group => ({ id: group.id, name: group.name, copies: copies(group.id) })),
      ];
    },
    // card dialog: "In: Zoro deck ×2 · No group ×2"
    selectedGroups() {
      return this.selected ? groupsLabel(this.pageData.cards[this.selected.id], this.pageData) : '';
    },
    shown() {
      return this.visible.slice(0, this.limit);
    },
    totals() {
      let copies = 0;
      let value = 0;
      for (const card of this.cards) {
        const q = this.total(card.id);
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
    group() { this.limit = PAGE; },
    setsOpen(open) {
      localStorage.setItem(SETS_OPEN_KEY, open ? '1' : '0');
    },
    // a set picked in the filters: keep its chip in view in the row
    'filters.set'(id) {
      if (!id || this.setsOpen) return;
      this.$nextTick(() => this.$refs.sets?.querySelector('.set-chip.on')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }));
    },
    // a deleted group: back to every card
    groupChips(chips) {
      if (this.group && !chips.some(chip => chip.id === this.group)) this.group = '';
    },
  },
  methods: {
    // copies in the picked group (all of them with no group picked)
    qty(id) {
      return this.group ? qtyIn(this.pageData.cards[id], this.group) : this.total(id);
    },
    total(id) {
      return this.pageData.cards[id]?.q || 0;
    },
    onImported(groupId) {
      this.folder = groupId;
      this.showView('folders');
    },
    // ▦ Cards / 📁 Folders (from the Sets view: back to the collection's own URL)
    showView(view) {
      this.view = view;
      if (this.isSets) this.$router.push(this.basePath);
    },
    // #/collection/:username/sets without a set: the first one
    onResolveSet(id) {
      if (this.isSets && !this.source) this.$router.replace(this.setsPath + '/' + encodeURIComponent(id));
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
      // Sets view: added copies go to the "Adding to" group (as SetBrowser's −/+)
      if (this.isMine) this.collectionStore.setQty(card, qty, this.isSets ? this.collectionStore.addToGroup : undefined);
    },
  },
  template,
};
