import { authStore, socialStore } from 'store';

// On someone else's page: add as a friend (or the request's state), send a message, block.
// Signed out or on my own page it shows nothing.
export default {
  props: {
    uid: { type: String, required: true },
    profile: { type: Object, default: null }, // { username, displayName, chatFrom } when known
    inChat: Boolean, // already in our chat: no "Message" button
  },
  data() {
    return { authStore, socialStore, confirmBlock: false, busy: false };
  },
  computed: {
    shown() {
      return !!this.authStore.uid && !!this.uid && this.uid !== this.authStore.uid;
    },
    relation() {
      return this.socialStore.relation(this.uid);
    },
    messageBlock() {
      return this.socialStore.messageBlock(this.uid);
    },
    chatLink() {
      return this.profile ? '/chats/' + this.profile.username : '/chats';
    },
  },
  watch: {
    // the chat rules read the profile's chatFrom: keep the one this page loaded
    profile: {
      immediate: true,
      handler(profile) {
        this.socialStore.rememberPerson(this.uid, profile);
      },
    },
  },
  methods: {
    async act(action) {
      this.busy = true;
      await action();
      this.busy = false;
    },
    async block() {
      await this.act(() => this.socialStore.block(this.uid));
      this.confirmBlock = false;
    },
  },
  template: /*html*/`
    <span v-if="shown" class="person-actions">
      <template v-if="relation === 'none'">
        <button type="button" class="btn ghost small" :disabled="busy" @click="act(() => socialStore.addFriend(uid))">+ Add friend</button>
      </template>
      <span v-else-if="relation === 'pending-out'" class="pill small">Request sent</span>
      <template v-else-if="relation === 'pending-in'">
        <button type="button" class="btn small" :disabled="busy" @click="act(() => socialStore.acceptFriend(uid))">Accept friend request</button>
      </template>
      <span v-else-if="relation === 'friend'" class="pill ok small">✓ Friends</span>

      <template v-if="!inChat">
        <router-link v-if="!messageBlock" :to="chatLink" class="btn ghost small">💬 Message</router-link>
        <span v-else-if="relation !== 'blocking' && relation !== 'blocked-by'" class="muted small" :title="messageBlock">💬 {{ messageBlock }}</span>
      </template>

      <button v-if="relation === 'blocking'" type="button" class="btn ghost small" :disabled="busy" @click="act(() => socialStore.unblock(uid))">Unblock</button>
      <template v-else-if="relation !== 'blocked-by'">
        <button v-if="!confirmBlock" type="button" class="btn ghost small danger-link" @click="confirmBlock = true">Block</button>
        <span v-else class="confirm-block small" role="group" aria-label="Confirm block">
          Block? They won’t see your pages or reach you.
          <button type="button" class="btn small danger" :disabled="busy" @click="block">Block</button>
          <button type="button" class="btn ghost small" @click="confirmBlock = false">Cancel</button>
        </span>
      </template>
      <span v-if="socialStore.error" class="error small" role="alert">{{ socialStore.error }}</span>
    </span>
  `,
};
