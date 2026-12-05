import { socialStore, CHAT_LIMITS } from 'data/social.js';

// One conversation (socialStore.openChat(uid) loads it): the messages and the box to write.
// Enter sends, Shift+Enter adds a line. Only the last 30 messages are read; older ones on demand.
export default {
  props: {
    uid: { type: String, required: true }, // the other person
  },
  data() {
    return { socialStore, text: '', max: CHAT_LIMITS.TEXT };
  },
  computed: {
    messages() {
      return this.socialStore.messages;
    },
    lastMessage() {
      return this.messages[this.messages.length - 1] || null;
    },
    blockReason() {
      return this.socialStore.messageBlock(this.uid);
    },
    canSend() {
      return !this.blockReason && !!this.text.trim() && !this.socialStore.sending;
    },
    name() {
      return this.socialStore.nameOf(this.uid);
    },
  },
  watch: {
    uid: {
      immediate: true,
      handler(uid) {
        this.socialStore.openChat(uid);
        this.text = '';
        this.$nextTick(() => this.$refs.input?.focus());
      },
    },
    // a new message at the bottom: follow it when I was already there, on the first load or when it's mine
    'lastMessage.id'(id, before) {
      const list = this.$refs.list;
      const message = this.lastMessage;
      if (!list || !message) return;
      const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 120;
      if (!before || nearBottom || message.from === this.socialStore.uid) {
        this.$nextTick(() => { list.scrollTop = list.scrollHeight; });
      }
    },
  },
  beforeUnmount() {
    this.socialStore.closeChat();
  },
  methods: {
    onEnter(event) {
      if (event.shiftKey || event.isComposing) return;
      event.preventDefault();
      this.send();
    },
    async send() {
      if (!this.canSend) return;
      const text = this.text;
      this.text = '';
      const ok = await this.socialStore.send(this.uid, text);
      if (!ok) this.text = text;
      this.$nextTick(() => this.$refs.input?.focus());
    },
    mine(message) {
      return message.from === this.socialStore.uid;
    },
    time(date) {
      if (!date) return '';
      const sameDay = new Date().toDateString() === date.toDateString();
      return sameDay
        ? date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' });
    },
  },
  template: /*html*/`
    <div class="chat-thread">
      <div ref="list" class="chat-messages" aria-live="polite">
        <div v-if="socialStore.mayHaveOlder" class="chat-older">
          <button type="button" class="btn ghost small" @click="socialStore.loadOlder()">Load older messages</button>
        </div>
        <div v-if="socialStore.messagesStatus === 'loading'" class="empty"><div class="spinner"></div></div>
        <p v-else-if="socialStore.messagesStatus === 'error'" class="banner error small" role="alert">
          Could not load the messages.
        </p>
        <p v-else-if="!messages.length" class="muted small chat-hint">
          No messages yet. Say hi to {{ name }}: a card you want, a trade, a meeting place…
        </p>
        <div v-for="message in messages" :key="message.id" class="chat-row" :class="{ mine: mine(message) }">
          <div class="chat-bubble">
            <p class="chat-text">{{ message.text }}</p>
            <p class="chat-time">{{ time(message.createdAt) }}</p>
          </div>
        </div>
      </div>

      <form class="chat-compose" @submit.prevent="send">
        <p v-if="socialStore.error" class="error small" role="alert">{{ socialStore.error }}</p>
        <p v-else-if="blockReason" class="muted small">{{ blockReason }}</p>
        <div class="chat-compose-row">
          <label class="chat-input">
            <span class="sr-only">Message</span>
            <textarea
              ref="input"
              v-model="text"
              rows="2"
              :maxlength="max"
              :disabled="!!blockReason"
              placeholder="Write a message…"
              @keydown.enter="onEnter"
            ></textarea>
          </label>
          <button type="submit" class="btn" :disabled="!canSend">{{ socialStore.sending ? '…' : 'Send' }}</button>
        </div>
        <p class="chat-count muted">{{ text.length }}/{{ max }}</p>
      </form>
    </div>
  `,
};
