import MainHeader from 'components/MainHeader.js';
import template from 'templates/Friends.js';

import { authStore, socialStore } from 'store';
import { loadUser } from 'data/public.js';
import { nameOf, normalizeUsername, usernameError } from 'data/profile.js';

// A person in a list: their name, linked to their cards for sale.
const PersonLink = {
  props: { uid: { type: String, required: true } },
  data: () => ({ socialStore }),
  computed: {
    profile() {
      return this.socialStore.person(this.uid);
    },
  },
  template: /*html*/`
    <span class="person-link">
      <router-link v-if="profile" :to="'/profile/' + profile.username">{{ socialStore.nameOf(uid) }}</router-link>
      <span v-else>{{ socialStore.nameOf(uid) }}</span>
      <span v-if="profile && profile.displayName" class="muted small">@{{ profile.username }}</span>
    </span>
  `,
};

// #/friends: add by username, requests (received / sent), friends, blocked people.
export default {
  components: { MainHeader, PersonLink },
  data() {
    return {
      authStore,
      socialStore,
      search: '',
      adding: false,
      addMessage: '',
      addOk: false,
      confirmRemove: '',
    };
  },
  computed: {
    // people who blocked me don't show up anywhere
    incoming() {
      return this.socialStore.incoming.filter(uid => !this.socialStore.hides(uid));
    },
    outgoing() {
      return this.socialStore.outgoing.filter(uid => !this.socialStore.hides(uid));
    },
    friends() {
      return this.socialStore.friends.filter(uid => !this.socialStore.hides(uid));
    },
    blocking() {
      return this.socialStore.blocking.map(block => block.uid);
    },
  },
  methods: {
    chatLink(uid) {
      const profile = this.socialStore.person(uid);
      return profile ? '/chats/' + profile.username : '';
    },
    async add() {
      const name = normalizeUsername(this.search.replace(/^@/, ''));
      this.addMessage = '';
      this.addOk = false;
      const invalid = usernameError(name);
      if (invalid) {
        this.addMessage = invalid;
        return;
      }
      this.adding = true;
      try {
        const user = await loadUser(name);
        const relation = user ? this.socialStore.relation(user.uid) : '';
        if (!user || relation === 'blocked-by') this.addMessage = `@${name} not found.`;
        else if (relation === 'self') this.addMessage = 'That’s you.';
        else if (relation === 'friend') this.addMessage = `${nameOf(user.profile)} is already your friend.`;
        else if (relation === 'pending-out') this.addMessage = `You already sent ${nameOf(user.profile)} a request.`;
        else if (relation === 'blocking') this.addMessage = `You blocked ${nameOf(user.profile)}. Unblock them first.`;
        else if (relation === 'pending-in') {
          if (await this.socialStore.acceptFriend(user.uid)) {
            this.addOk = true;
            this.addMessage = `${nameOf(user.profile)} had asked you already: you’re friends now.`;
          }
        } else {
          this.socialStore.rememberPerson(user.uid, user.profile);
          if (await this.socialStore.addFriend(user.uid)) {
            this.addOk = true;
            this.addMessage = `Request sent to ${nameOf(user.profile)}.`;
            this.search = '';
          }
        }
      } catch {
        this.addMessage = 'Could not look that up. Are you offline?';
      } finally {
        this.adding = false;
      }
    },
    async remove(uid) {
      await this.socialStore.removeFriend(uid);
      this.confirmRemove = '';
    },
  },
  template,
};
