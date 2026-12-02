import MainHeader from 'components/MainHeader.js';
import PageFooter from 'components/PageFooter.js';
import QrShare from 'components/QrShare.js';
import template from 'templates/Home.js';

import { authStore, profileStore, cartStore, ordersStore, wantedStore, marketStore } from 'store';
import { normalizeUsername, USERNAME_PATTERN, publicLink } from 'data/profile.js';

// Landing page: find someone by username, and (signed in) quick links to my pages.
export default {
  components: { MainHeader, PageFooter, QrShare },
  data() {
    return {
      authStore,
      profileStore,
      cartStore,
      ordersStore,
      wantedStore,
      marketStore,
      search: '',
      cardSearch: '',
      searchError: '',
      copied: '',
    };
  },
  computed: {
    username() {
      return this.profileStore.profile?.username || '';
    },
    wantedCount() {
      // different cards (one card can be on several lists)
      return new Set(Object.values(this.wantedStore.lists).flatMap(list => Object.keys(list.items))).size;
    },
    // cards on my lists that someone else sells
    matches() {
      if (this.marketStore.status !== 'ready') return 0;
      const ids = new Set();
      for (const list of Object.values(this.wantedStore.lists)) {
        for (const id of Object.keys(list.items)) {
          if (this.marketStore.offersFromOthers(id).length) ids.add(id);
        }
      }
      return ids.size;
    },
  },
  created() {
    // matches only matter when I have something on my lists
    this.$watch('wantedCount', count => { if (count) this.marketStore.load(); }, { immediate: true });
  },
  methods: {
    go(kind) {
      const name = normalizeUsername(this.search).replace(/^@/, '');
      if (!USERNAME_PATTERN.test(name)) {
        this.searchError = 'Usernames have 3–20 lowercase letters, numbers, “-” or “_”.';
        return;
      }
      this.searchError = '';
      this.$router.push(`/${kind}/${name}`);
    },
    findCard() {
      const q = this.cardSearch.trim();
      this.$router.push(q ? { path: '/market', query: { q } } : '/market');
    },
    link(kind) {
      return publicLink(kind, this.username);
    },
    async copy(kind) {
      try {
        await navigator.clipboard.writeText(this.link(kind));
        this.copied = kind;
        setTimeout(() => { this.copied = ''; }, 2000);
      } catch {
        prompt('Copy this link:', this.link(kind));
      }
    },
  },
  template,
};
