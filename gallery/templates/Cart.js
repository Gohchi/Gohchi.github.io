export default /*html*/`
  <main class="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8">
    <div class="flex flex-wrap items-end justify-between gap-3 mb-6">
      <div>
        <h2 class="text-2xl md:text-3xl font-semibold tracking-tight">Your cart</h2>
        <p class="text-zinc-400 text-sm mt-1">
          <template v-if="cartStore.count">{{ cartStore.count }} sticker{{ cartStore.count === 1 ? '' : 's' }} from {{ cartStore.lines.length }} scene{{ cartStore.lines.length === 1 ? '' : 's' }}</template>
          <template v-else>Nothing here yet.</template>
        </p>
      </div>
      <div v-if="cartStore.count" class="flex gap-2">
        <button type="button"
          class="rounded-xl bg-zinc-800 px-4 py-2 text-sm font-medium hover:bg-zinc-700 transition cursor-pointer"
          @click="share"
        >Share selection</button>
        <button type="button"
          class="rounded-xl border border-zinc-800 px-4 py-2 text-sm text-zinc-400 hover:text-red-400 hover:border-red-500/50 transition cursor-pointer"
          @click="clear"
        >Empty cart</button>
      </div>
    </div>

    <div v-if="cartStore.count" class="grid lg:grid-cols-[1.5fr_1fr] gap-6 items-start">
      <SelectionPanel :lines="cartStore.lines" />
      <div class="lg:sticky lg:top-24">
        <CheckoutForm @placed="placed" />
      </div>
    </div>

    <div v-else class="rounded-3xl border border-dashed border-zinc-800 p-10 text-center">
      <p class="text-zinc-400">Pick a few scenes and they'll show up here.</p>
      <div class="mt-5 flex justify-center gap-3">
        <router-link :to="{ name: 'home' }" class="rounded-xl bg-white text-black px-4 py-2 text-sm font-medium">
          Browse scenes
        </router-link>
        <router-link :to="{ name: 'orders' }" class="rounded-xl border border-zinc-700 px-4 py-2 text-sm">
          My orders
        </router-link>
      </div>
    </div>
  </main>
`;
