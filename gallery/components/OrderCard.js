import ChatButton from 'components/ChatButton.js';

import { ordersStore, ORDER_STATUSES } from 'store';
import { byId } from 'data/scenes.js';

const STATUS_STYLES = {
  pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  accepted: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  printed: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  delivered: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  cancelled: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
};

// One order, for the customer ("My orders") or the owner (admin: buyer details + status).
export default {
  components: { ChatButton },
  props: {
    order: { type: Object, required: true },
    admin: { type: Boolean, default: false },
  },
  data: () => ({ statuses: ORDER_STATUSES, busy: false }),
  computed: {
    lines() {
      return (this.order.items || []).map(item => ({ ...item, image: byId[item.id]?.image || '' }));
    },
    statusClass() {
      return STATUS_STYLES[this.order.status] || STATUS_STYLES.pending;
    },
    date() {
      return this.order.createdAt
        ? this.order.createdAt.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
        : 'just now';
    },
  },
  methods: {
    async setStatus(status) {
      if (status === this.order.status) return;
      if (status === 'cancelled' && !this.admin && !confirm('Cancel this order?')) return;
      this.busy = true;
      await ordersStore.setStatus(this.order, status);
      this.busy = false;
    },
  },
  template: /*html*/`
    <article class="rounded-3xl border border-zinc-800 bg-zinc-900 p-4 md:p-5">
      <header class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0">
          <p class="text-sm text-zinc-400">{{ date }} · <span class="font-mono text-xs">#{{ order.id.slice(0, 6) }}</span></p>
          <p class="font-medium mt-0.5">{{ order.totalItems }} sticker{{ order.totalItems === 1 ? '' : 's' }}</p>
          <div v-if="admin" class="text-sm text-zinc-300 mt-2 space-y-0.5">
            <p>{{ order.buyerName || '—' }} · <span class="text-zinc-400">{{ order.buyerEmail }}</span></p>
            <p>Contact: <span class="select-all">{{ order.contact }}</span></p>
          </div>
        </div>
        <span class="rounded-full border px-3 py-1 text-xs font-medium capitalize" :class="statusClass">{{ order.status }}</span>
      </header>

      <p v-if="order.note" class="mt-3 text-sm text-zinc-300 bg-zinc-950 rounded-xl px-3 py-2 whitespace-pre-line">{{ order.note }}</p>

      <ul class="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
        <li v-for="line in lines" :key="line.id" class="relative rounded-xl overflow-hidden border border-zinc-800 bg-zinc-800">
          <router-link :to="{ name: 'scene', params: { id: line.id } }">
            <img v-if="line.image" :src="line.image" :alt="line.title" loading="lazy" class="w-full aspect-video object-cover" />
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
            <div class="absolute bottom-0 inset-x-0 p-2">
              <p class="text-xs font-medium truncate">{{ line.title }}</p>
              <p class="text-[11px] text-zinc-400 truncate">{{ line.show }}</p>
            </div>
            <span class="absolute top-1.5 right-1.5 rounded-full bg-white text-black text-xs font-semibold px-2">&times;{{ line.qty }}</span>
          </router-link>
        </li>
      </ul>

      <footer v-if="admin" class="mt-4 flex flex-wrap items-center gap-2">
        <button v-for="status in statuses" :key="status" type="button"
          class="rounded-full border px-3 py-1 text-xs capitalize transition cursor-pointer disabled:opacity-50"
          :class="status === order.status ? 'bg-white text-black border-white' : 'border-zinc-700 text-zinc-300 hover:border-zinc-500'"
          :disabled="busy"
          @click="setStatus(status)"
        >{{ status }}</button>
        <ChatButton class="ml-auto" :uid="order.buyerUid" role="admin" :orderId="order.id" />
      </footer>
      <footer v-else class="mt-4 flex flex-wrap items-center gap-4">
        <ChatButton :uid="order.buyerUid" role="buyer" :orderId="order.id" label="Ask about this order" variant="link" />
        <button v-if="order.status === 'pending'" type="button"
          class="text-sm text-zinc-400 hover:text-red-400 underline underline-offset-4 cursor-pointer disabled:opacity-50"
          :disabled="busy"
          @click="setStatus('cancelled')"
        >Cancel order</button>
      </footer>
    </article>
  `,
};
