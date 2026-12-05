import MainHeader from 'components/MainHeader.js';
import ChatThread from 'components/ChatThread.js';
import PersonActions from 'components/PersonActions.js';
import template from 'templates/Chats.js';

import { authStore, socialStore } from 'store';
import { loadUser } from 'data/public.js';
import { nameOf, normalizeUsername } from 'data/profile.js';

// #/chats: my conversations; #/chats/<username>: one of them (phones show one or the other).
export default {
  components: { MainHeader, ChatThread, PersonActions },
  props: {
    username: String,
  },
  data() {
    return {
      authStore,
      socialStore,
      openUid: '',
      openProfile: null,
      lookup: 'idle', // 'idle' | 'loading' | 'ready' | 'notfound' | 'self' | 'blocked-by'
    };
  },
  computed: {
    rows() {
      const me = this.socialStore.uid;
      return this.socialStore.visibleChats.map(chat => {
        const uid = this.socialStore.other(chat.members);
        const profile = this.socialStore.person(uid);
        return {
          chat,
          uid,
          name: this.socialStore.nameOf(uid),
          link: profile ? '/chats/' + profile.username : '/chats',
          unread: this.socialStore.unread(chat) && uid !== this.openUid,
          mine: chat.lastFrom === me,
          blocking: this.socialStore.isBlocking(uid),
        };
      });
    },
    openName() {
      return this.openProfile ? nameOf(this.openProfile) : '';
    },
  },
  watch: {
    username: { immediate: true, handler: 'resolve' },
    'authStore.uid': 'resolve',
    // blocked while the chat is open
    'socialStore.blockedBy'() {
      if (this.openUid && this.socialStore.isBlockedBy(this.openUid)) {
        this.openUid = '';
        this.lookup = 'blocked-by';
      }
    },
  },
  methods: {
    async resolve() {
      const username = this.username;
      this.openUid = '';
      this.openProfile = null;
      if (!username || !this.authStore.uid) {
        this.lookup = 'idle';
        return;
      }
      this.lookup = 'loading';
      try {
        const user = await loadUser(normalizeUsername(username));
        if (username !== this.username) return;
        if (!user) {
          this.lookup = 'notfound';
        } else if (user.uid === this.authStore.uid) {
          this.lookup = 'self';
        } else if (this.socialStore.isBlockedBy(user.uid)) {
          this.lookup = 'blocked-by';
        } else {
          this.openProfile = user.profile;
          this.socialStore.rememberPerson(user.uid, user.profile);
          this.openUid = user.uid;
          this.lookup = 'ready';
        }
      } catch {
        if (username === this.username) this.lookup = 'notfound';
      }
    },
    when(date) {
      if (!date) return '';
      const sameDay = new Date().toDateString() === date.toDateString();
      return sameDay
        ? date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    },
  },
  template,
};
