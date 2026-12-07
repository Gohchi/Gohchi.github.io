import MainHeader from 'components/MainHeader.js';
import QrShare from 'components/QrShare.js';
import VisitTheme from 'components/VisitTheme.js';
import ProfileSection from 'components/ProfileSection.js';
import template from 'templates/Person.js';
import publicPage from 'views/publicPage.js';

import { collectionStore, saleStore, wantedStore, marketStore, profileStore, socialStore } from 'store';
import { loadPublicDoc } from 'data/public.js';
import { sanitizeCollection, fromEntry } from 'data/collection.js';
import { sanitizeSale, fromItem, sortedGroups } from 'data/sale.js';
import { sanitizeWanted, sortedLists, fromWantedItem } from 'data/wanted.js';
import { formatPrice } from 'data/cards.js';
import { isPrivate, defaultVisibility, nameOf } from 'data/profile.js';

const STRIP = 6; // card pictures per section
const SECTIONS = {
  collection: { store: collectionStore, sanitize: sanitizeCollection },
  sale: { store: saleStore, sanitize: sanitizeSale },
  wanted: { store: wantedStore, sanitize: sanitizeWanted },
  friends: { store: null, sanitize: value => ({ list: Array.isArray(value?.list) ? value.list : [] }) },
};
const idle = () => Object.fromEntries(Object.keys(SECTIONS).map(key => [key, { status: 'idle', data: null }]));
const byPrice = (a, b) => (Number(b.price) || 0) - (Number(a.price) || 0);

// #/profile/:username — someone's public profile: their collection, cards for sale & trade,
// "looking for" lists and friends. Each section can be private (only the owner sees it);
// the owner switches them here (profileStore.setVisibility). My own settings stay in #/profile.
export default {
  mixins: [publicPage(null)],
  components: { MainHeader, QrShare, VisitTheme, ProfileSection },
  data() {
    return { profileStore, socialStore, marketStore, loaded: idle(), saving: '' };
  },
  computed: {
    // mine: my live profile (the switches update it right away)
    profile() {
      if (this.isMine && this.profileStore.profile) return this.profileStore.profile;
      return this.owner?.profile || null;
    },
    visibility() {
      return this.profile?.visibility || defaultVisibility();
    },
    initial() {
      return (this.profile?.displayName || this.profile?.username || '?').charAt(0).toUpperCase();
    },
    collection() {
      const doc = this.docOf('collection');
      if (!doc) return null;
      const cards = Object.entries(doc.cards).map(([id, entry]) => fromEntry(id, entry, doc.sets));
      let copies = 0;
      let value = 0;
      for (const entry of Object.values(doc.cards)) {
        copies += entry.q || 0;
        value += (entry.q || 0) * (Number(entry.p) || 0);
      }
      return {
        unique: cards.length,
        copies,
        sets: new Set(cards.map(card => card.setId)).size,
        value: formatPrice(value),
        strip: [...cards].sort(byPrice).slice(0, STRIP),
      };
    },
    sale() {
      const doc = this.docOf('sale');
      if (!doc) return null;
      const cards = Object.entries(doc.items).map(([id, item]) => fromItem(id, item));
      return {
        listings: cards.length,
        copies: cards.reduce((sum, card) => sum + card.forSale, 0),
        trade: cards.filter(card => card.trade).length,
        groups: sortedGroups(doc).length,
        strip: [...cards].sort((a, b) => (Number(b.ask ?? b.price) || 0) - (Number(a.ask ?? a.price) || 0)).slice(0, STRIP),
      };
    },
    wanted() {
      const doc = this.docOf('wanted');
      if (!doc) return null;
      const lists = sortedLists(doc).map(list => ({
        id: list.id,
        name: list.name,
        cards: Object.entries(list.items).map(([id, item]) => fromWantedItem(id, item)),
      }));
      const ids = new Set(lists.flatMap(list => list.cards.map(card => card.id)));
      const available = [...ids].filter(id => this.marketStore.offers(id).some(offer => offer.uid !== this.owner?.uid)).length;
      const seen = new Set();
      const strip = lists.flatMap(list => list.cards).filter(card => !seen.has(card.id) && seen.add(card.id));
      return { lists, cards: ids.size, available, strip: strip.sort(byPrice).slice(0, STRIP) };
    },
    anyShown() {
      return Object.keys(SECTIONS).some(key => this.shows(key));
    },
    // [{ uid, username, displayName }]: mine live, theirs from the list their app publishes
    friends() {
      if (this.isMine) {
        return this.socialStore.friends
          .map(uid => ({ uid, ...(this.socialStore.person(uid) || {}) }))
          .filter(person => person.username)
          .sort((a, b) => a.username.localeCompare(b.username));
      }
      const doc = this.loaded.friends.data;
      return doc ? doc.list.filter(person => person?.username && !this.socialStore.hides(person.uid)) : null;
    },
  },
  watch: {
    owner: {
      handler(owner) {
        this.loaded = idle();
        if (owner) this.loadSections();
      },
    },
  },
  created() {
    this.marketStore.load(); // "for sale by others" on the wanted lists
  },
  methods: {
    nameOf,
    // a section is hidden from me (I'm not the owner and it's private)
    hidden(key) {
      return !this.isMine && isPrivate(this.profile, key);
    },
    // visitors don't see private sections at all
    shows(key) {
      return this.isMine || this.statusOf(key) !== 'private';
    },
    docOf(key) {
      if (this.hidden(key)) return null;
      if (this.isMine) return SECTIONS[key].store.data;
      return this.loaded[key].data;
    },
    statusOf(key) {
      if (this.hidden(key)) return 'private';
      if (this.isMine) return 'ready';
      return this.loaded[key].status;
    },
    // their public sections (mine come from my stores)
    loadSections() {
      if (this.isMine) return;
      const owner = this.owner;
      for (const key of Object.keys(SECTIONS)) {
        if (isPrivate(owner.profile, key)) continue;
        this.loaded[key] = { status: 'loading', data: null };
        loadPublicDoc(owner.uid, key)
          .then(value => {
            if (this.owner !== owner) return;
            this.loaded[key] = { status: 'ready', data: SECTIONS[key].sanitize(value) };
          })
          .catch(error => {
            if (this.owner !== owner) return;
            // made private after we read their profile
            this.loaded[key] = { status: error?.code === 'permission-denied' ? 'private' : 'error', data: null };
          });
      }
    },
    async setVisibility(key, value) {
      if (!this.isMine) return;
      this.saving = key;
      try {
        await this.profileStore.setVisibility(key, value);
      } catch (error) {
        console.warn('[profile] could not save the privacy', error);
        alert('Could not save it. Are you offline?');
      } finally {
        this.saving = '';
      }
    },
  },
  template,
};
