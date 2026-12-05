export default /*html*/`
  <main class="max-w-5xl mx-auto px-4 md:px-6 py-6 md:py-8">
    <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
      <h2 class="text-2xl md:text-3xl font-semibold tracking-tight">My orders</h2>
      <ChatButton v-if="authStore.user && chatStore.mine" :uid="authStore.user.uid" label="Chat with DatSin" />
    </div>

    <p v-if="authStore.status === 'checking'" class="text-zinc-400">Checking your session…</p>

    <div v-else-if="!authStore.user" class="rounded-3xl border border-zinc-800 bg-zinc-900 p-8 text-center">
      <p class="text-zinc-400">Sign in to see the orders you've sent.</p>
      <button type="button"
        class="mt-4 rounded-xl bg-white text-black px-4 py-2 text-sm font-medium hover:bg-zinc-200 cursor-pointer disabled:opacity-60"
        :disabled="authStore.status === 'signing-in'"
        @click="authStore.signIn()"
      >Sign in with Google</button>
    </div>

    <template v-else>
      <p v-if="ordersStore.mineStatus === 'loading'" class="text-zinc-400">Loading your orders…</p>
      <p v-else-if="ordersStore.mineStatus === 'error'" class="text-red-400">
        Could not load your orders. Check your connection and reload.
      </p>
      <div v-else-if="!ordersStore.mine.length" class="rounded-3xl border border-dashed border-zinc-800 p-10 text-center">
        <p class="text-zinc-400">You haven't sent any orders yet.</p>
        <router-link :to="{ name: 'home' }" class="inline-block mt-4 rounded-xl bg-white text-black px-4 py-2 text-sm font-medium">
          Browse scenes
        </router-link>
      </div>
      <div v-else class="space-y-4">
        <OrderCard v-for="order in ordersStore.mine" :key="order.id" :order="order" />
      </div>
    </template>
  </main>
`;
