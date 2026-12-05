import { chatStore } from 'store';
import { CHAT_LIMITS } from 'data/firebase.js';

const DAY = 24 * 60 * 60 * 1000;

// The open chat (chatStore.open(uid, role, orderId)): a drawer on desktop, full screen on
// phones. Messages are only read while it's open: the last 30, older ones on demand.
export default {
  data: () => ({ chatStore, text: '', max: CHAT_LIMITS.TEXT }),
  computed: {
    open() {
      return !!this.chatStore.openFor;
    },
    chat() {
      return this.chatStore.current;
    },
    isAdmin() {
      return this.chatStore.role === 'admin';
    },
    title() {
      if (!this.isAdmin) return 'Chat with DatSin';
      return this.chat?.buyerName || this.chat?.buyerEmail || 'Customer';
    },
    // the window: open / closes in N days / closed
    windowText() {
      const chat = this.chat;
      if (!chat) return '';
      if (chat.openOrders > 0) return `${chat.openOrders} open order${chat.openOrders === 1 ? '' : 's'}`;
      if (!this.chatStore.isOpen(chat)) return 'Closed';
      const days = Math.ceil((chat.closedAt.getTime() + CHAT_LIMITS.WINDOW_MS - this.chatStore.now) / DAY);
      return `Closes in ${days} day${days === 1 ? '' : 's'}`;
    },
    usage() {
      const chat = this.chat;
      if (!chat) return '';
      return `${chat.buyerMessages || 0} of ${this.chatStore.allowance(chat)} customer messages used`;
    },
    blocked() {
      if (this.isAdmin) return this.chat ? '' : 'This customer has no chat yet.';
      return this.chatStore.blockedReason(this.chat);
    },
    // typing is fine during the cooldown; only a closed or used-up chat locks the box
    inputDisabled() {
      return !this.isAdmin && !!this.blocked && !this.chatStore.cooldownLeft(this.chat);
    },
    lastMessage() {
      return this.messages[this.messages.length - 1] || null;
    },
    canSend() {
      return !this.blocked && !!this.text.trim() && !this.chatStore.sending;
    },
    messages() {
      return this.chatStore.messages;
    },
  },
  watch: {
    open(value) {
      document.body.style.overflow = value ? 'hidden' : '';
      if (value) this.$nextTick(() => this.$refs.input?.focus());
      else this.text = '';
    },
    // a new message at the bottom (not "load older" at the top): follow it when the reader
    // was already at the bottom, on the first load, or when it's their own
    'lastMessage.id'(id, before) {
      const list = this.$refs.list;
      const message = this.lastMessage;
      if (!list || !message) return;
      const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 120;
      if (!before || nearBottom || this.mine(message)) {
        this.$nextTick(() => { list.scrollTop = list.scrollHeight; });
      }
    },
    '$route.fullPath'() {
      this.chatStore.close();
    },
  },
  mounted() {
    window.addEventListener('keydown', this.onKey);
  },
  unmounted() {
    window.removeEventListener('keydown', this.onKey);
  },
  methods: {
    onKey(event) {
      if (event.key === 'Escape' && this.open) this.chatStore.close();
    },
    onEnter(event) {
      if (event.shiftKey || event.isComposing) return;
      event.preventDefault();
      this.send();
    },
    async send() {
      if (!this.canSend) return;
      const text = this.text;
      this.text = '';
      const ok = await this.chatStore.send(text);
      if (!ok) this.text = text;
      this.$nextTick(() => this.$refs.input?.focus());
    },
    mine(message) {
      return message.from === this.chatStore.role;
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
    <Teleport to="body">
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0"
        leave-active-class="transition duration-150 ease-in"
        leave-to-class="opacity-0"
      >
        <div v-if="open" class="fixed inset-0 z-40 flex justify-end">
          <div class="max-md:hidden absolute inset-0 bg-black/60" @click="chatStore.close()"></div>

          <section role="dialog" aria-modal="true" :aria-label="title"
            class="relative w-full md:w-[26rem] h-[100dvh] bg-zinc-950 md:border-l border-zinc-800 flex flex-col text-zinc-100"
          >
            <header class="flex items-start gap-3 px-4 py-3 border-b border-zinc-800">
              <div class="flex-1 min-w-0">
                <h2 class="font-semibold truncate">{{ title }}</h2>
                <p class="text-xs text-zinc-400 truncate">
                  <template v-if="isAdmin && chat">{{ chat.buyerEmail }} · </template>{{ windowText }}
                </p>
                <p v-if="isAdmin && chat" class="text-xs text-zinc-500">{{ usage }}</p>
              </div>
              <button type="button" class="h-9 w-9 rounded-full hover:bg-zinc-800 text-xl cursor-pointer" @click="chatStore.close()">
                <span class="sr-only">Close chat</span>&times;
              </button>
            </header>

            <div ref="list" class="flex-1 overflow-y-auto px-4 py-3 space-y-2" aria-live="polite">
              <div v-if="chatStore.mayHaveOlder" class="text-center">
                <button type="button"
                  class="text-xs text-zinc-400 hover:text-white underline underline-offset-4 cursor-pointer disabled:opacity-50"
                  :disabled="chatStore.loadingOlder"
                  @click="chatStore.loadOlder()"
                >{{ chatStore.loadingOlder ? 'Loading…' : 'Load older messages' }}</button>
              </div>

              <p v-if="chatStore.loading" class="text-center text-sm text-zinc-500 py-6">Loading…</p>
              <p v-else-if="!messages.length" class="text-center text-sm text-zinc-500 py-6">
                <template v-if="isAdmin">No messages yet.</template>
                <template v-else>Ask anything about your order: sizes, finish, delivery…</template>
              </p>

              <div v-for="message in messages" :key="message.id"
                class="flex" :class="mine(message) ? 'justify-end' : 'justify-start'"
              >
                <div class="max-w-[85%] rounded-2xl px-3 py-2 text-sm"
                  :class="mine(message) ? 'bg-emerald-500 text-black rounded-br-md' : 'bg-zinc-800 text-zinc-100 rounded-bl-md'"
                >
                  <p class="whitespace-pre-wrap break-words">{{ message.text }}</p>
                  <p class="mt-1 text-[11px] opacity-60 flex gap-2 justify-end">
                    <span v-if="message.orderId" class="font-mono">#{{ message.orderId.slice(0, 6) }}</span>
                    <span>{{ time(message.createdAt) }}</span>
                  </p>
                </div>
              </div>
            </div>

            <footer class="border-t border-zinc-800 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <p v-if="chatStore.error" class="text-xs text-red-400 mb-2" role="alert">{{ chatStore.error }}</p>
              <p v-else-if="blocked" class="text-xs text-amber-300 mb-2">{{ blocked }}</p>
              <p v-if="chatStore.orderId" class="text-xs text-zinc-500 mb-2">
                About order <span class="font-mono">#{{ chatStore.orderId.slice(0, 6) }}</span>
                <button type="button" class="ml-1 underline cursor-pointer" @click="chatStore.orderId = ''">remove</button>
              </p>
              <form class="flex items-end gap-2" @submit.prevent="send">
                <label class="flex-1">
                  <span class="sr-only">Message</span>
                  <textarea ref="input" v-model="text" rows="2" :maxlength="max"
                    :disabled="inputDisabled"
                    placeholder="Write a message…"
                    class="w-full resize-none bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-zinc-500 disabled:opacity-50"
                    @keydown.enter="onEnter"
                  ></textarea>
                </label>
                <button type="submit"
                  class="rounded-xl bg-white text-black h-10 px-4 text-sm font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  :disabled="!canSend"
                >{{ chatStore.sending ? '…' : 'Send' }}</button>
              </form>
              <p class="mt-1 text-[11px] text-zinc-500 flex justify-between">
                <span v-if="!isAdmin && chat">{{ chatStore.remaining(chat) }} messages left</span><span v-else></span>
                <span class="tabular-nums">{{ text.length }}/{{ max }}</span>
              </p>
            </footer>
          </section>
        </div>
      </Transition>
    </Teleport>
  `,
};
