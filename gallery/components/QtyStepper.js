import { cartStore } from 'store';

// Quantity controls of one scene in the cart: remove all / -1 / qty / +1.
// Shows a single "Add" button while the scene isn't in the cart.
export default {
  props: {
    id: { type: String, required: true },
    size: { type: String, default: 'md' }, // 'sm' | 'md'
  },
  data: () => ({ cartStore }),
  computed: {
    qty() {
      return this.cartStore.qty(this.id);
    },
    btn() {
      return this.size === 'sm'
        ? 'h-7 min-w-7 px-2 text-xs'
        : 'h-9 min-w-9 px-3 text-sm';
    },
  },
  template: /*html*/`
    <div class="flex items-center gap-1.5" @click.stop>
      <template v-if="qty > 0">
        <button type="button" title="Remove from cart"
          class="rounded-full bg-black/70 backdrop-blur border border-white/10 hover:bg-red-600/80 transition cursor-pointer"
          :class="btn"
          @click="cartStore.removeAll(id)"
        >&times;</button>
        <button type="button" title="One less"
          class="rounded-full bg-black/70 backdrop-blur border border-white/10 hover:bg-zinc-700 transition cursor-pointer"
          :class="btn"
          @click="cartStore.remove(id)"
        >&minus;</button>
        <Transition
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="scale-75 opacity-0"
          leave-active-class="transition duration-100 ease-in"
          leave-to-class="scale-75 opacity-0"
          mode="out-in"
        >
          <span :key="qty"
            class="rounded-full bg-white text-black font-semibold flex items-center justify-center tabular-nums"
            :class="btn"
            :aria-label="qty + ' in cart'"
          >{{ qty }}</span>
        </Transition>
        <button type="button" title="One more"
          class="rounded-full bg-black/70 backdrop-blur border border-white/10 hover:bg-zinc-700 transition cursor-pointer"
          :class="btn"
          @click="cartStore.add(id)"
        >+</button>
      </template>
      <button v-else type="button"
        class="rounded-full bg-white text-black font-medium hover:bg-zinc-200 transition cursor-pointer shadow"
        :class="btn"
        @click="cartStore.add(id)"
      >+ Add</button>
    </div>
  `,
};
