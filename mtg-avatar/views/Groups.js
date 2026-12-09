import MainHeader from 'components/MainHeader.js';
import PageFooter from 'components/PageFooter.js';
import CardFilters from 'components/CardFilters.js';
import CardTile from 'components/CardTile.js';
import CardModal from 'components/CardModal.js';
import GroupBoard from 'components/GroupBoard.js';
import template from 'templates/Groups.js';

import { authStore, cardsStore, collectionStore } from 'store';
import { emptyFilters, filterCards, sortCards, formatPrice, priceOf, coverCards, FINISHES } from 'data/cards.js';
import { entryKey, groupEntries, sortedGroups, NO_GROUP, NO_GROUP_NAME, GROUP_NAME_MAX, COVER_MAX } from 'data/collection.js';

const PAGE = 60;

// the preview: the picked cards still in the group, then the automatic picks up to 3
function groupCover(picked = [], cards) {
  const chosen = picked.map(id => cards.find(card => card.id === id)).filter(Boolean);
  return [...chosen, ...coverCards(cards.filter(card => !chosen.includes(card)), COVER_MAX - chosen.length)];
}

// #/groups — my groups (decks, Jumpstart packs, binders…) as tiles with their 3 main cards;
// #/groups/:groupId — the cards of one group. The owner creates, renames and deletes groups
// and moves copies between two groups side by side (GroupBoard).
export default {
  components: { MainHeader, PageFooter, CardFilters, CardTile, CardModal, GroupBoard },
  props: {
    groupId: { type: String, default: '' },
  },
  data() {
    return {
      authStore,
      cardsStore,
      collectionStore,
      filters: emptyFilters(),
      sort: 'number',
      limit: PAGE,
      selected: null,
      arranging: false,
      newName: '',
      editing: null, // the new name while renaming
      picking: null, // card ids while choosing the preview cards (owner)
      coverMax: COVER_MAX,
      confirmDelete: false,
      notice: '',
      nameMax: GROUP_NAME_MAX,
      noGroup: NO_GROUP,
    };
  },
  computed: {
    isOwner() {
      return this.authStore.isOwner;
    },
    loading() {
      return this.cardsStore.status === 'loading' || this.cardsStore.status === 'idle' ||
        (this.collectionStore.status !== 'ready' && !Object.keys(this.collectionStore.cards).length);
    },
    // every group (+ No group when it has copies): name, copies, unique cards, value, cover cards
    groups() {
      const named = sortedGroups(this.collectionStore.data);
      const all = [...named, { id: NO_GROUP, name: NO_GROUP_NAME, system: true }];
      return all
        .map(group => {
          const items = groupEntries(this.collectionStore.cards, group.id)
            .map(item => ({ ...item, card: this.cardsStore.byId[item.id] }))
            .filter(item => item.card);
          const cards = [...new Set(items.map(item => item.card))];
          const value = items.reduce((sum, item) => sum + item.n * (priceOf(item.card, item.finish) ?? priceOf(item.card) ?? 0), 0);
          return {
            ...group,
            copies: items.reduce((sum, item) => sum + item.n, 0),
            unique: cards.length,
            value: formatPrice(value),
            chosen: (group.cover || []).length > 0,
            cover: groupCover(group.cover, cards),
          };
        })
        .filter(group => !group.system || group.copies);
    },
    current() {
      return this.groupId ? this.groups.find(group => group.id === this.groupId) || null : null;
    },
    missing() {
      return Boolean(this.groupId) && !this.loading && !this.current &&
        !(this.groupId === NO_GROUP); // an empty No group is just empty
    },
    // copies per card and finish in the open group
    counts() {
      const counts = {};
      if (!this.groupId) return counts;
      for (const item of groupEntries(this.collectionStore.cards, this.groupId)) {
        (counts[item.id] ||= { nonfoil: 0, foil: 0, etched: 0 })[item.finish] = item.n;
      }
      return counts;
    },
    cards() {
      return Object.keys(this.counts).map(id => this.cardsStore.byId[id]).filter(Boolean);
    },
    visible() {
      const counts = card => this.counts[card.id];
      const decks = card => this.cardsStore.decksOf(card.id);
      return sortCards(filterCards(this.cards, this.filters, counts, decks), this.sort, card => this.addedOf(card));
    },
    shown() {
      return this.visible.slice(0, this.limit);
    },
  },
  watch: {
    groupId() {
      this.limit = PAGE;
      this.editing = null;
      this.confirmDelete = false;
      this.arranging = false;
      this.picking = null;
      this.filters = emptyFilters();
    },
    filters: { deep: true, handler() { this.limit = PAGE; } },
    isOwner(owner) {
      if (!owner) this.arranging = false;
    },
  },
  unmounted() {
    clearTimeout(this.noticeTimer);
  },
  methods: {
    // --- preview cards: start from what shows now (picked or automatic) ---
    startPicking() {
      this.arranging = false;
      this.picking = this.current.cover.map(card => card.id);
    },
    pickedIndex(card) {
      return this.picking ? this.picking.indexOf(card.id) : -1;
    },
    // a click on a card while choosing: add it (up to 3) or take it out
    togglePick(card) {
      const list = this.picking;
      if (list.includes(card.id)) this.picking = list.filter(id => id !== card.id);
      else if (list.length < COVER_MAX) this.picking = [...list, card.id];
      else this.say(`Up to ${COVER_MAX} cards: take one out first.`);
    },
    onTile(card) {
      if (this.picking) this.togglePick(card);
      else this.selected = card;
    },
    savePicking() {
      this.collectionStore.setGroupCover(this.current.id, this.picking);
      this.picking = null;
      this.say('Preview cards saved.');
    },
    autoCover() {
      this.collectionStore.setGroupCover(this.current.id, []);
      this.picking = null;
      this.say('The preview picks its cards automatically again.');
    },
    path(id) {
      return '/groups/' + encodeURIComponent(id);
    },
    addedOf(card) {
      return FINISHES.map(finish => this.collectionStore.cards[entryKey(card.id, finish)]?.a || '').sort().pop();
    },
    addGroup() {
      const id = this.collectionStore.addGroup(this.newName);
      this.newName = '';
      if (id) this.say('Group created. Use “Arrange groups” to fill it.');
    },
    startRename() {
      this.editing = this.current.name;
      this.$nextTick(() => this.$refs.rename?.select());
    },
    saveRename() {
      if (this.editing !== null) this.collectionStore.renameGroup(this.current.id, this.editing);
      this.editing = null;
    },
    removeGroup() {
      const name = this.current.name;
      this.collectionStore.deleteGroup(this.current.id);
      this.confirmDelete = false;
      this.$router.push('/groups');
      this.say(`“${name}” deleted: its cards are back in ${NO_GROUP_NAME}.`);
    },
    say(text) {
      this.notice = text;
      clearTimeout(this.noticeTimer);
      this.noticeTimer = setTimeout(() => { this.notice = ''; }, 5000);
    },
  },
  template,
};
