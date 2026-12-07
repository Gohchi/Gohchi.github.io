import MainHeader from 'components/MainHeader.js';
import CardFilters from 'components/CardFilters.js';
import CardTile from 'components/CardTile.js';
import CardModal from 'components/CardModal.js';
import QrShare from 'components/QrShare.js';
import VisitTheme from 'components/VisitTheme.js';
import SaleBulkEdit from 'components/SaleBulkEdit.js';
import SaleGroupBoard from 'components/SaleGroupBoard.js';
import template from 'templates/Sale.js';
import publicPage from 'views/publicPage.js';

import { collectionStore, saleStore, cartStore, wantedStore, marketStore } from 'store';
import { fromItem, sortedGroups, listingTag, GROUP_NAME_MAX, NOTE_MAX, DEFAULT_GROUP_NAME } from 'data/sale.js';
import { publicLink } from 'data/profile.js';
import { emptyFilters, filterCards, sortCards, formatPrice, SALE_SORTS } from 'data/cards.js';

const PAGE = 60;
const RANGES = ['ask', 'cost', 'power', 'counter', 'life'];
// #/sale/:username/ungrouped: the cards in no group
const UNGROUPED = 'ungrouped';

// #/sale/:username — public showcase of someone's cards for sale / trade, searchable by every
// card property. Visitors add cards to their cart; the owner edits listings in the dialog.
// #/sale/:username/:groupId shows one group of cards (each group has its own link + QR).
export default {
  mixins: [publicPage('sale')],
  components: { MainHeader, CardFilters, CardTile, CardModal, QrShare, VisitTheme, SaleBulkEdit, SaleGroupBoard },
  props: {
    groupId: String, // optional: a group id, or 'ungrouped'
  },
  data() {
    return {
      collectionStore,
      saleStore,
      nameMax: GROUP_NAME_MAX,
      noteMax: NOTE_MAX,
      newGroup: '',
      editing: null, // { name, note } of the open group
      ungrouped: UNGROUPED,
      cartStore,
      wantedStore,
      marketStore,
      filters: emptyFilters(RANGES),
      sort: 'added',
      sorts: SALE_SORTS,
      limit: PAGE,
      selectedId: null,
      added: '', // short confirmation after "Add to cart"
      selecting: false, // owner: "Select" mode, to edit many listings at once
      picked: [], // card ids
      arranging: false, // owner: two-pane board to move cards between groups
    };
  },
  computed: {
    allCards() {
      return Object.entries(this.pageData.items).map(([id, item]) => fromItem(id, item));
    },
    groups() {
      return sortedGroups(this.pageData).map(group => ({
        ...group,
        count: this.allCards.filter(card => card.groupId === group.id).length,
      }));
    },
    ungroupedCount() {
      return this.allCards.filter(card => !card.groupId).length;
    },
    // the open group (null = all cards or ungrouped)
    single() {
      return this.groupId && this.groupId !== UNGROUPED
        ? this.groups.find(group => group.id === this.groupId) || null
        : null;
    },
    missingGroup() {
      return !!this.groupId && this.groupId !== UNGROUPED && !this.single;
    },
    cards() {
      if (!this.groupId) return this.allCards;
      if (this.groupId === UNGROUPED) return this.allCards.filter(card => !card.groupId);
      return this.single ? this.allCards.filter(card => card.groupId === this.groupId) : [];
    },
    heading() {
      if (this.single) return this.single.name;
      if (this.groupId === UNGROUPED) return 'Not in a group';
      return this.isMine ? 'My cards for sale & trade' : this.ownerName + '’s cards for sale & trade';
    },
    basePath() {
      return '/sale/' + this.owner.profile.username;
    },
    // QR of what's shown: all cards, or the open group
    shareLink() {
      return this.groupId ? publicLink('sale', this.owner.profile.username, this.groupId) : this.pageLink;
    },
    shareFile() {
      return 'optcg-sale-' + this.owner.profile.username + (this.groupId ? '-' + this.groupId : '');
    },
    // reselect from the live list, so the dialog follows edits
    selected() {
      return (this.arranging ? this.allCards : this.cards).find(card => card.id === this.selectedId) || null;
    },
    visible() {
      return sortCards(filterCards(this.cards, this.filters), this.sort);
    },
    shown() {
      return this.visible.slice(0, this.limit);
    },
    visibleIds() {
      return this.visible.map(card => card.id);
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
    groupId() {
      this.limit = PAGE;
      this.editing = null;
      this.picked = [];
    },
    // unlisted / moved out of the open group: no longer selected
    cards(list) {
      if (!this.picked.length) return;
      const ids = new Set(list.map(card => card.id));
      if (this.picked.some(id => !ids.has(id))) this.picked = this.picked.filter(id => ids.has(id));
    },
    isMine(mine) {
      if (!mine) {
        this.stopSelecting();
        this.arranging = false;
      }
    },
  },
  created() {
    // demand badges on my own sale page
    this.$watch('isMine', isMine => { if (isMine) this.marketStore.load(); }, { immediate: true });
  },
  methods: {
    priceTag(card) {
      return listingTag(card.ask, card, formatPrice);
    },
    groupPath(id) {
      return this.basePath + '/' + id;
    },
    // --- owner only ---
    addGroup() {
      if (!this.isMine) return;
      const id = this.saleStore.addGroup(this.newGroup || DEFAULT_GROUP_NAME);
      this.newGroup = '';
      this.$router.push(this.groupPath(id));
    },
    startEdit() {
      this.editing = { name: this.single.name, note: this.single.note };
    },
    saveEdit() {
      if (!this.editing || !this.single) return;
      this.saleStore.updateGroup(this.single.id, this.editing);
      this.editing = null;
    },
    removeGroup() {
      const group = this.single;
      if (!group) return;
      const what = group.count ? ` Its ${group.count} ${group.count === 1 ? 'card stays' : 'cards stay'} listed, without a group.` : '';
      if (!confirm(`Delete the group “${group.name}”?${what}`)) return;
      this.saleStore.removeGroup(group.id);
      this.$router.replace(this.basePath);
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
    // tile click: open the dialog, or (in "Select" mode) select the card
    onTile(card) {
      if (!this.selecting) {
        this.selectedId = card.id;
        return;
      }
      this.picked = this.picked.includes(card.id)
        ? this.picked.filter(id => id !== card.id)
        : [...this.picked, card.id];
    },
    startArranging() {
      this.stopSelecting();
      this.arranging = true;
    },
    stopSelecting() {
      this.selecting = false;
      this.picked = [];
    },
    onChange(card, qty) {
      if (this.isMine) this.collectionStore.setQty(card, qty);
    },
  },
  template,
};
