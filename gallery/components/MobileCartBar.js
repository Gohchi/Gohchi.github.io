import { cartStore } from 'store';

// Phones only: a bar at the bottom with the cart total, while there is something in it.
export default {
  data: () => ({ cartStore }),
  template: /*html*/`
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-full"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="translate-y-full"
    >
      <div v-if="cartStore.count && $route.name !== 'cart'"
        class="md:hidden fixed bottom-0 inset-x-0 z-30 p-3 bg-gradient-to-t from-zinc-950 via-zinc-950/95 to-transparent"
      >
        <router-link :to="{ name: 'cart' }"
          class="flex items-center justify-between rounded-2xl bg-emerald-500 text-black px-5 py-3 font-medium shadow-2xl"
        >
          <span>{{ cartStore.count }} sticker{{ cartStore.count === 1 ? '' : 's' }}</span>
          <span>View cart &rarr;</span>
        </router-link>
      </div>
    </Transition>
  `,
};
