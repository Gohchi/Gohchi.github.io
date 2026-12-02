import MainHeader from 'components/MainHeader.js';
import QrShare from 'components/QrShare.js';
import template from 'templates/Home.js';

import { authStore, profileStore, cartStore, ordersStore } from 'store';
import { normalizeUsername, USERNAME_PATTERN, publicLink } from 'data/profile.js';

// Landing page: find someone by username, and (signed in) quick links to my pages.
export default {
  components: { MainHeader, QrShare },
  data() {
    return {
      authStore,
      profileStore,
      cartStore,
      ordersStore,
      search: '',
      searchError: '',
      copied: '',
    };
  },
  computed: {
    username() {
      return this.profileStore.profile?.username || '';
    },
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
