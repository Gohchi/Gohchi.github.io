import { chatStore } from 'store';

// Opens a customer's chat, with a dot when there's a message you haven't seen.
// The dot comes from the chat doc that is already watched: no extra reads.
export default {
  props: {
    uid: { type: String, required: true },
    role: { type: String, default: 'buyer' }, // who is looking: 'buyer' | 'admin'
    orderId: { type: String, default: '' },
    label: { type: String, default: 'Chat' },
    variant: { type: String, default: 'button' }, // 'button' | 'link'
  },
  data: () => ({ chatStore }),
  computed: {
    chat() {
      return this.role === 'admin'
        ? this.chatStore.list.find(chat => chat.id === this.uid) || null
        : this.chatStore.mine;
    },
    unread() {
      return this.chatStore.unread(this.chat, this.role);
    },
  },
  template: /*html*/`
    <button type="button"
      class="relative inline-flex items-center gap-2 cursor-pointer transition"
      :class="variant === 'link'
        ? 'text-sm text-zinc-300 hover:text-white underline underline-offset-4'
        : 'rounded-xl border border-zinc-700 px-3 py-1.5 text-sm hover:border-zinc-500'"
      @click="chatStore.open(uid, role, orderId)"
    >
      <span aria-hidden="true">💬</span>
      <span>{{ label }}</span>
      <span v-if="unread" class="h-2.5 w-2.5 rounded-full bg-emerald-400" aria-label="unread messages"></span>
    </button>
  `,
};
