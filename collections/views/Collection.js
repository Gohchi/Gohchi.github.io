import AppHeader from 'components/AppHeader.js';
import PageFooter from 'components/PageFooter.js';
import StatusBanner from 'components/StatusBanner.js';
import ProgressBar from 'components/ProgressBar.js';
import BookCover from 'components/BookCover.js';
import BookModal from 'components/BookModal.js';
import ModalShell from 'components/ModalShell.js';
import CollectionForm from 'components/CollectionForm.js';
import { authStore, collectionsStore } from 'store';
import { STATUSES, SORTS, stats, matches, sortItems, wantList, nextStatus } from 'data/collections.js';

import template from 'templates/Collection.js';

// #/:id         the collection
// #/:id/:book   the same, with a book open (shareable link)
export default {
  components: { AppHeader, PageFooter, StatusBanner, ProgressBar, BookCover, BookModal, ModalShell, CollectionForm },
  props: {
    id: { type: String, required: true },
    book: String,
  },
  data: () => ({
    authStore,
    collectionsStore,
    STATUSES,
    SORTS,
    nextStatus,
    query: '',
    filter: 'all', // 'all' | 'have' | 'want' | 'none'
    sort: 'number',
    draft: null,   // a new book being added
    editingCollection: false,
    openedHere: false, // the modal was opened from the list: closing it goes back
    copied: false,
  }),
  computed: {
    collection() {
      return this.collectionsStore.get(this.id);
    },
    editable() {
      return this.authStore.isOwner;
    },
    stats() {
      return this.collection ? stats(this.collection) : { total: 0, have: 0, want: 0 };
    },
    filters() {
      return [
        { key: 'all', label: 'All', count: this.stats.total },
        { key: 'have', label: 'Have', count: this.stats.have },
        { key: 'want', label: 'Want', count: this.stats.want },
        { key: 'none', label: STATUSES.none.label, count: this.stats.none, title: 'Neither have nor want' },
      ].filter(f => f.key === 'all' || f.count || this.filter === f.key);
    },
    visible() {
      if (!this.collection) return [];
      const items = this.collection.items
        .filter(item => this.filter === 'all' || item.status === this.filter)
        .filter(item => matches(item, this.query));
      return sortItems(items, this.sort);
    },
    current() {
      if (this.draft) return this.draft;
      if (!this.book || !this.collection) return null;
      return this.collection.items.find(item => item.id === this.book) || null;
    },
    // prev / next walk what's on screen; a book opened by link may be filtered out
    navList() {
      if (!this.current?.id) return [];
      return this.visible.some(item => item.id === this.current.id)
        ? this.visible
        : sortItems(this.collection.items, this.sort);
    },
    navIndex() {
      return this.navList.findIndex(item => item.id === this.current?.id);
    },
    position() {
      return this.navIndex >= 0 ? `${this.navIndex + 1} / ${this.navList.length}` : '';
    },
    metaLine() {
      const c = this.collection;
      return c ? [c.subtitle, c.publisher, c.country].filter(Boolean).join(' · ') : '';
    },
  },
  watch: {
    'collection.name': {
      immediate: true,
      handler(name) {
        document.title = name ? `${name} · Collections` : 'Collections';
      },
    },
  },
  methods: {
    open(item) {
      this.openedHere = true;
      this.$router.push({ name: 'collection', params: { id: this.id, book: item.id } });
    },
    close() {
      if (this.draft) {
        this.draft = null;
        return;
      }
      if (this.openedHere) this.$router.back();
      else this.$router.replace({ name: 'collection', params: { id: this.id } });
      this.openedHere = false;
    },
    step(delta) {
      const next = this.navList[this.navIndex + delta];
      if (next) this.$router.replace({ name: 'collection', params: { id: this.id, book: next.id } });
    },
    add() {
      const numbers = this.collection.items.map(item => item.number).filter(n => n != null);
      this.draft = { number: numbers.length ? Math.max(...numbers) + 1 : null, status: 'want' };
    },
    async saveItem(item) {
      const savedId = await this.collectionsStore.saveItem(this.id, item);
      if (savedId && this.draft) {
        this.draft = null;
        this.$router.replace({ name: 'collection', params: { id: this.id, book: savedId } });
      }
    },
    async removeItem(item) {
      if (await this.collectionsStore.removeItem(this.id, item.id)) this.close();
    },
    setStatus(status) {
      this.collectionsStore.setStatus(this.id, this.current.id, status);
    },
    toggle(item) {
      this.collectionsStore.setStatus(this.id, item.id, nextStatus(item.status));
    },
    async saveCollection(form) {
      if (await this.collectionsStore.saveCollection(form)) this.editingCollection = false;
    },
    async removeCollection() {
      if (await this.collectionsStore.removeCollection(this.id)) this.$router.replace('/');
    },
    async copyWantList() {
      const text = wantList(this.collection);
      try {
        await navigator.clipboard.writeText(text);
        this.copied = true;
        setTimeout(() => { this.copied = false; }, 2000);
      } catch {
        prompt('Copy the list:', text);
      }
    },
  },
  template,
};
