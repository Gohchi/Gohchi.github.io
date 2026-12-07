// Mixin for the public pages #/collection/:username, #/sale/:username, #/wanted/:username and
// #/profile/:username (docName null: only the person). A private section shows pageStatus 'private'.
// Resolves the username, then shows that user's doc. When it's my own page it uses
// my reactive store instead, so my edits show up right away.

import { authStore, collectionStore, saleStore, wantedStore, displayStore, socialStore } from 'store';
import PersonActions from 'components/PersonActions.js';
import { loadUser, loadPublicDoc } from 'data/public.js';
import { sanitizeCollection } from 'data/collection.js';
import { sanitizeSale } from 'data/sale.js';
import { sanitizeWanted } from 'data/wanted.js';
import { nameOf, publicLink, normalizeUsername, isPrivate } from 'data/profile.js';

const DOCS = {
  collection: { store: collectionStore, sanitize: sanitizeCollection },
  sale: { store: saleStore, sanitize: sanitizeSale },
  wanted: { store: wantedStore, sanitize: sanitizeWanted },
};

export default docName => ({
  components: { PersonActions },
  props: {
    username: String,
  },
  data() {
    return {
      authStore,
      owner: null, // { uid, profile }
      pageStatus: 'loading', // 'loading' | 'ready' | 'notfound' | 'private' | 'error'
      pageError: '',
      publicData: null,
    };
  },
  computed: {
    isMine() {
      return !!this.owner && this.owner.uid === this.authStore.uid;
    },
    pageData() {
      if (!docName) return null;
      return this.isMine ? DOCS[docName].store.data : (this.publicData || DOCS[docName].sanitize(null));
    },
    ownerName() {
      return nameOf(this.owner?.profile) || '@' + this.username;
    },
    // their public profile (#/profile/:username)
    profilePath() {
      return '/profile/' + (this.owner?.profile.username || this.username);
    },
    // shareable link to this page (QR codes)
    pageLink() {
      return this.owner ? publicLink(docName || 'profile', this.owner.profile.username) : '';
    },
    // blocks (in the app only: the data stays public): they blocked me → the page isn't shown
    blockedByOwner() {
      return !!this.owner && !this.isMine && socialStore.isBlockedBy(this.owner.uid);
    },
    blockingOwner() {
      return !!this.owner && !this.isMine && socialStore.isBlocking(this.owner.uid);
    },
    // someone else's page shows their theme (undefined = not loaded yet: the last one seen)
    themeVisit() {
      if (this.isMine || !this.username || this.blockedByOwner) return null;
      return {
        username: normalizeUsername(this.username),
        ownerTheme: this.owner ? this.owner.profile.theme : undefined,
      };
    },
  },
  watch: {
    username: { immediate: true, handler: 'loadPage' },
    // signed in as the owner of a private page
    'authStore.uid'() {
      if (this.pageStatus === 'private') this.loadPage();
    },
    themeVisit: {
      immediate: true,
      handler(visit) {
        if (visit) displayStore.startVisit(this.$.uid, visit.username, visit.ownerTheme);
        else displayStore.endVisit(this.$.uid);
      },
    },
  },
  beforeUnmount() {
    displayStore.endVisit(this.$.uid);
  },
  methods: {
    async loadPage() {
      const username = this.username;
      this.pageStatus = 'loading';
      this.pageError = '';
      this.owner = null;
      this.publicData = null;
      try {
        const owner = await loadUser(username);
        if (username !== this.username) return;
        if (!owner) {
          this.pageStatus = 'notfound';
          return;
        }
        this.owner = owner;
        if (!docName) {
          this.pageStatus = 'ready'; // the profile page loads its sections itself
          return;
        }
        // a private section: only the owner sees it (the rules refuse the read anyway)
        if (owner.uid !== this.authStore.uid && isPrivate(owner.profile, docName)) {
          this.pageStatus = 'private';
          return;
        }
        const data = DOCS[docName].sanitize(await loadPublicDoc(owner.uid, docName));
        if (username !== this.username) return;
        this.publicData = data;
        this.pageStatus = 'ready';
      } catch (error) {
        console.warn('[public] could not load', username, error);
        if (error?.code === 'permission-denied' && this.owner) {
          this.pageStatus = 'private'; // made private after we read their profile
          return;
        }
        this.pageError = error?.code === 'permission-denied'
          ? 'This page isn’t public yet (Firestore rules).'
          : 'Could not load this page. Are you offline?';
        this.pageStatus = 'error';
      }
    },
  },
});
