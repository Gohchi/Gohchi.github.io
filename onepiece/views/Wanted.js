import MainHeader from 'components/MainHeader.js';
import CardTile from 'components/CardTile.js';
import CardModal from 'components/CardModal.js';
import QrShare from 'components/QrShare.js';
import StackImage from 'components/StackImage.js';
import VisitTheme from 'components/VisitTheme.js';
import QtyViewSwitch from 'components/QtyViewSwitch.js';
import GotItDialog from 'components/GotItDialog.js';
import template from 'templates/Wanted.js';
import publicPage from 'views/publicPage.js';
import cardLink from 'views/cardLink.js';

import { collectionStore, wantedStore, marketStore } from 'store';
import { sortedLists, fromWantedItem, LIST_NAME_MAX, LIST_NOTE_MAX, DEFAULT_LIST_NAME } from 'data/wanted.js';
import { formatPrice } from 'data/cards.js';
import { publicLink } from 'data/profile.js';

// #/wanted/:username — public "looking for" lists; #/wanted/:username/:listId shows one list
// (each has its own link + QR). Each card shows who sells it
// (from the Market). On my own page I can manage the lists.
export default {
  mixins: [publicPage('wanted'), cardLink],
  components: { MainHeader, CardTile, CardModal, QrShare, StackImage, VisitTheme, QtyViewSwitch, GotItDialog },
  props: {
    listId: String, // optional: show only this list
  },
  data() {
    return {
      collectionStore,
      wantedStore,
      marketStore,
      nameMax: LIST_NAME_MAX,
      noteMax: LIST_NOTE_MAX,
      newList: '',
      editing: null, // { id, name, note }
      gotNotice: '', // after "Got it"
    };
  },
  computed: {
    lists() {
      return sortedLists(this.pageData).map(list => {
        const cards = Object.entries(list.items)
          .map(([id, item]) => fromWantedItem(id, item))
          .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
        return {
          ...list,
          cards,
          available: cards.filter(card => this.offers(card.id).length).length,
          copies: cards.reduce((sum, card) => sum + card.wanted, 0),
          // wanted-poster bounty (One Piece theme): market value of every copy wanted
          bounty: cards.reduce((sum, card) => sum + (Number(card.price) || 0) * card.wanted, 0),
        };
      });
    },
    // #/wanted/:username/:listId: just that list (null = all lists)
    single() {
      return this.listId ? this.lists.find(list => list.id === this.listId) || null : null;
    },
    missingList() {
      return !!this.listId && !this.single;
    },
    // the card dialog (views/cardLink.js) looks the URL's card up here
    cardPool() {
      return this.lists.flatMap(list => list.cards);
    },
    shownLists() {
      return this.listId ? (this.single ? [this.single] : []) : this.lists;
    },
    totals() {
      const ids = new Set(this.shownLists.flatMap(list => list.cards.map(card => card.id)));
      const available = [...ids].filter(id => this.offers(id).length).length;
      return { cards: ids.size, available, lists: this.lists.length };
    },
  },
  created() {
    this.marketStore.load();
  },
  methods: {
    // sellers of a card, except the owner of this page
    offers(cardId) {
      return this.marketStore.offers(cardId).filter(offer => offer.uid !== this.owner?.uid);
    },
    priceTag(card) {
      const offers = this.offers(card.id);
      if (!offers.length) return '';
      const prices = offers.map(offer => offer.price).filter(price => price != null);
      return prices.length ? (offers.length > 1 ? 'from ' : '') + formatPrice(Math.min(...prices)) : 'Ask';
    },
    caption(card) {
      const offers = this.offers(card.id);
      if (!offers.length) return 'Not for sale yet';
      return offers.length === 1
        ? `For sale by ${offers[0].displayName || '@' + offers[0].username}`
        : `${offers.length} sellers`;
    },
    open(card) {
      this.openCard(card);
    },
    // "1,234.50" (no currency: the poster shows it in berries ฿)
    bountyLabel(value) {
      return value.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    listPath(list) {
      return `/wanted/${this.owner.profile.username}/${list.id}`;
    },
    // what StackImage draws: the cards piled by copies wanted
    stackCards(list) {
      return list.cards.map(card => ({ image: card.image, name: card.name, qty: card.wanted }));
    },
    listLink(list) {
      return publicLink('wanted', this.owner.profile.username, list.id);
    },
    // --- owner only ---
    addList() {
      if (!this.isMine) return;
      this.wantedStore.addList(this.newList || DEFAULT_LIST_NAME);
      this.newList = '';
    },
    startEdit(list) {
      this.editing = { id: list.id, name: list.name, note: list.note };
    },
    saveEdit() {
      if (!this.editing) return;
      this.wantedStore.updateList(this.editing.id, { name: this.editing.name, note: this.editing.note });
      this.editing = null;
    },
    removeList(list) {
      const count = Object.keys(list.items).length;
      if (count && !confirm(`Delete “${list.name}” and its ${count} ${count === 1 ? 'card' : 'cards'}?`)) return;
      this.wantedStore.removeList(list.id);
      if (this.listId === list.id) this.$router.replace('/wanted/' + this.owner.profile.username);
    },
    setQty(list, card, q) {
      this.wantedStore.setItem(list.id, card, q);
    },
    gotIt(list, card) {
      if (this.isMine) this.$refs.gotIt.show(list.id, card);
    },
    onGot(message) {
      this.gotNotice = message;
      clearTimeout(this.gotTimer);
      this.gotTimer = setTimeout(() => { this.gotNotice = ''; }, 6000);
    },
  },
  template,
};
