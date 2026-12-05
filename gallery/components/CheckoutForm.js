import { authStore, cartStore, ordersStore } from 'store';

// Sends the cart as an order. The customer signs in with Google first, so every
// order belongs to an account (and they can follow it in "My orders").
export default {
  emits: ['placed'],
  data() {
    return {
      authStore,
      cartStore,
      ordersStore,
      name: '',
      contact: '',
      note: '',
    };
  },
  computed: {
    user() {
      return this.authStore.user;
    },
    canSend() {
      return !!this.user && this.cartStore.count > 0 && this.contact.trim().length >= 3 && !this.ordersStore.saving;
    },
  },
  watch: {
    user: {
      immediate: true,
      handler(user) {
        if (user && !this.name) this.name = user.displayName || '';
      },
    },
  },
  methods: {
    async submit() {
      if (!this.canSend) return;
      const result = await this.ordersStore.placeOrder({ name: this.name, contact: this.contact, note: this.note });
      if (result) {
        this.note = '';
        this.$emit('placed', result); // { id, chatted }
      }
    },
  },
  template: /*html*/`
    <div class="rounded-3xl border border-zinc-800 bg-zinc-900 p-5">
      <h3 class="font-medium text-lg">Place your order</h3>

      <div v-if="!user" class="mt-3 space-y-3">
        <p class="text-sm text-zinc-400">
          Sign in with Google to send the order. You'll be able to follow its status in "My orders".
        </p>
        <button type="button"
          class="w-full rounded-2xl bg-white text-black px-4 py-3 text-sm font-medium hover:bg-zinc-200 transition cursor-pointer disabled:opacity-60"
          :disabled="authStore.status === 'signing-in'"
          @click="authStore.signIn()"
        >
          {{ authStore.status === 'signing-in' ? 'Signing in…' : 'Sign in with Google' }}
        </button>
        <p v-if="authStore.error" class="text-sm text-red-400">{{ authStore.error }}</p>
      </div>

      <form v-else class="mt-4 space-y-4" @submit.prevent="submit">
        <p class="text-xs text-zinc-500">Signed in as {{ user.email }}</p>

        <label class="block">
          <span class="text-sm text-zinc-300">Name</span>
          <input v-model="name" maxlength="80" autocomplete="name"
            class="mt-1 w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-zinc-500" />
        </label>

        <label class="block">
          <span class="text-sm text-zinc-300">How can I reach you? <span class="text-red-400">*</span></span>
          <input v-model="contact" maxlength="120" required placeholder="Instagram, WhatsApp or email"
            class="mt-1 w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-zinc-500" />
        </label>

        <label class="block">
          <span class="text-sm text-zinc-300">Message <span class="text-zinc-500">(optional)</span></span>
          <textarea v-model="note" maxlength="500" rows="3" placeholder="Size, finish, delivery, questions…"
            class="mt-1 w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-zinc-500 resize-y"></textarea>
          <span class="flex justify-between text-xs text-zinc-500 mt-1">
            <span>💬 Starts a chat with me. You can keep talking in "My orders".</span>
            <span class="tabular-nums shrink-0 ml-2">{{ note.length }}/500</span>
          </span>
        </label>

        <p v-if="ordersStore.error" class="text-sm text-red-400" role="alert">{{ ordersStore.error }}</p>

        <button type="submit"
          class="w-full rounded-2xl bg-emerald-500 text-black px-4 py-3 text-sm font-semibold hover:bg-emerald-400 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="!canSend"
        >
          {{ ordersStore.saving ? 'Sending…' : 'Send order (' + cartStore.count + ' sticker' + (cartStore.count === 1 ? '' : 's') + ')' }}
        </button>
      </form>
    </div>
  `,
};
