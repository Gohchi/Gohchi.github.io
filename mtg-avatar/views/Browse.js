import MainHeader from 'components/MainHeader.js';
import PageFooter from 'components/PageFooter.js';
import CardFilters from 'components/CardFilters.js';
import CardTile from 'components/CardTile.js';
import CardModal from 'components/CardModal.js';
import JumpstartAdd from 'components/JumpstartAdd.js';
import EditGroupPicker from 'components/EditGroupPicker.js';
import template from 'templates/Browse.js';

import { authStore, cardsStore, collectionStore, displayStore } from 'store';
import { emptyFilters, filterCards, sortCards, cardLine } from 'data/cards.js';
import { entryKey } from 'data/collection.js';

const PAGE = 90;
const NONE = Object.freeze({ nonfoil: 0, foil: 0, etched: 0 });

// #/browse/:set? — every card of the Avatar sets, owned or not. The owner sets the copies
// here (−/+ per finish); anyone can see and copy the list of missing cards.
export default {
  components: { MainHeader, PageFooter, CardFilters, CardTile, CardModal, JumpstartAdd, EditGroupPicker },
  props: {
    set: String, // route param: "tla", "tle"… (none = every set)
  },
  data() {
    return {
      authStore,
      cardsStore,
      collectionStore,
      filters: { ...emptyFilters(), set: this.set || '' },
      sort: 'number',
      limit: PAGE,
      selected: null,
      copied: '',
    };
  },
  computed: {
    isOwner() {
      return this.authStore.isOwner;
    },
    current() {
      return this.cardsStore.sets.find(set => set.code === this.filters.set) || null;
    },
    // a Jumpstart pack picked in the filters
    pack() {
      return this.cardsStore.deck(this.filters.jumpstart);
    },
    // the cards of the picked pack / set (or all), before the other filters: for the progress bar
    pool() {
      if (this.pack) return this.cardsStore.list.filter(card => this.cardsStore.decksOf(card.id).includes(this.pack.id));
      return this.filters.set ? this.cardsStore.list.filter(card => card.set === this.filters.set) : this.cardsStore.list;
    },
    visible() {
      const decks = card => this.cardsStore.decksOf(card.id);
      return sortCards(filterCards(this.cardsStore.list, this.filters, this.countsOf, decks), this.sort, card => this.addedOf(card));
    },
    shown() {
      return this.visible.slice(0, this.limit);
    },
    progress() {
      const owned = this.pool.filter(card => this.collectionStore.total(card.id) > 0).length;
      const size = this.pool.length;
      return { owned, size, percent: size ? Math.round((owned / size) * 100) : 0 };
    },
    missingShown() {
      return this.visible.filter(card => !this.collectionStore.total(card.id));
    },
  },
  watch: {
    set(code) {
      if ((code || '') !== this.filters.set) this.filters.set = code || '';
    },
    'filters.set'(code) {
      if ((this.set || '') !== code) this.$router.replace({ name: 'browse', params: { set: code || undefined } });
    },
    filters: { deep: true, handler() { this.limit = PAGE; } },
    sort() { this.limit = PAGE; },
  },
  methods: {
    countsOf(card) {
      return this.collectionStore.counts[card.id] || NONE;
    },
    addedOf(card) {
      return ['nonfoil', 'foil', 'etched'].map(finish => this.collectionStore.cards[entryKey(card.id, finish)]?.a || '').sort().pop();
    },
    onStep(card, finish, delta) {
      this.collectionStore.stepCopies(card, finish, delta, displayStore.targetGroup);
    },
    // one regular copy (or the first finish it comes in) of every missing card on screen
    addMissing() {
      const missing = this.missingShown;
      if (!missing.length || !confirm(`Add 1 copy of ${missing.length} ${missing.length === 1 ? 'card' : 'cards'}?`)) return;
      missing.forEach(card => this.collectionStore.setQty(card, card.finishes[0], 1));
    },
    async copyMissing() {
      const text = this.missingShown.map(card => cardLine(card)).join('\n');
      try {
        await navigator.clipboard.writeText(text);
        this.say(`Copied ${this.missingShown.length} missing ${this.missingShown.length === 1 ? 'card' : 'cards'}.`);
      } catch {
        // no clipboard access (http, old browser): download it instead
        this.download(text, 'text/plain', `mtg-avatar-missing${this.filters.set ? '-' + this.filters.set : ''}.txt`);
        this.say('Downloaded the missing list.');
      }
    },
    exportJson() {
      this.download(JSON.stringify(this.collectionStore.data, null, 2), 'application/json',
        `mtg-avatar-collection-${new Date().toISOString().slice(0, 10)}.json`);
    },
    download(text, type, filename) {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([text], { type }));
      link.download = filename;
      link.click();
      URL.revokeObjectURL(link.href);
    },
    onPackAdded(message) {
      this.say(message);
    },
    say(text) {
      this.copied = text;
      clearTimeout(this.sayTimer);
      this.sayTimer = setTimeout(() => { this.copied = ''; }, 4000);
    },
  },
  unmounted() {
    clearTimeout(this.sayTimer);
  },
  template,
};
