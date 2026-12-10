export default /*html*/`
  <main class="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8">
    <h2 class="text-2xl md:text-3xl font-semibold tracking-tight mb-6">Orders admin</h2>

    <p v-if="authStore.status === 'checking'" class="text-zinc-400">Checking your session…</p>

    <div v-else-if="!authStore.isOwner" class="rounded-3xl border border-zinc-800 bg-zinc-900 p-8 text-center">
      <p class="text-zinc-400">This page is only for the site owner.</p>
      <button v-if="!authStore.user" type="button"
        class="mt-4 rounded-xl bg-white text-black px-4 py-2 text-sm font-medium cursor-pointer"
        @click="authStore.signIn()"
      >Sign in</button>
      <router-link v-else :to="{ name: 'home' }" class="inline-block mt-4 underline underline-offset-4">Back to the gallery</router-link>
    </div>

    <template v-else>
      <div class="inline-flex rounded-2xl border border-zinc-800 bg-zinc-900 p-1 mb-6" role="tablist">
        <button type="button" role="tab" :aria-selected="view === 'orders'"
          class="rounded-xl px-4 py-1.5 text-sm cursor-pointer"
          :class="view === 'orders' ? 'bg-white text-black' : 'text-zinc-300'"
          @click="view = 'orders'"
        >Orders</button>
        <button type="button" role="tab" :aria-selected="view === 'chats'"
          class="rounded-xl px-4 py-1.5 text-sm cursor-pointer flex items-center gap-2"
          :class="view === 'chats' ? 'bg-white text-black' : 'text-zinc-300'"
          @click="view = 'chats'"
        >
          Chats
          <span v-if="chatStore.unreadCount" class="rounded-full bg-emerald-500 text-black text-xs font-semibold min-w-5 h-5 px-1 flex items-center justify-center">{{ chatStore.unreadCount }}</span>
        </button>
        <button type="button" role="tab" :aria-selected="view === 'upload'"
          class="rounded-xl px-4 py-1.5 text-sm cursor-pointer"
          :class="view === 'upload' ? 'bg-white text-black' : 'text-zinc-300'"
          @click="view = 'upload'"
        >Upload</button>
      </div>

      <UploadTool v-if="view === 'upload'" @notify="message => toastStore.show('Zip ready', message)" />

      <section v-else-if="view === 'chats'">
        <p v-if="chatStore.listStatus === 'loading'" class="text-zinc-400">Loading chats…</p>
        <p v-else-if="chatStore.listStatus === 'error'" class="text-red-400">Could not load the chats.</p>
        <p v-else-if="!chatStore.list.length" class="rounded-3xl border border-dashed border-zinc-800 p-8 text-center text-zinc-400">
          No chats yet. They start when a customer places an order.
        </p>
        <ul v-else class="divide-y divide-zinc-800 rounded-3xl border border-zinc-800 bg-zinc-900 overflow-hidden">
          <li v-for="chat in chatStore.list" :key="chat.id">
            <button type="button"
              class="w-full text-left flex items-center gap-3 px-4 py-3 hover:bg-zinc-800/60 transition cursor-pointer"
              @click="chatStore.open(chat.id, 'admin')"
            >
              <span class="h-2.5 w-2.5 rounded-full shrink-0" :class="chatStore.unread(chat, 'admin') ? 'bg-emerald-400' : 'bg-transparent'"></span>
              <span class="flex-1 min-w-0">
                <span class="flex items-center gap-2">
                  <span class="font-medium truncate">{{ chat.buyerName || chat.buyerEmail }}</span>
                  <span class="text-xs rounded-full border px-2 shrink-0"
                    :class="chatStore.isOpen(chat) ? 'border-emerald-500/40 text-emerald-300' : 'border-zinc-700 text-zinc-500'"
                  >{{ chatStore.isOpen(chat) ? 'open' : 'closed' }}</span>
                </span>
                <span class="block text-sm text-zinc-400 truncate">
                  <template v-if="chat.lastMessageFrom === 'admin'">You: </template>{{ chat.lastMessageText || 'No messages yet' }}
                </span>
              </span>
              <span class="text-xs text-zinc-500 shrink-0">{{ when(chat.lastMessageAt) }}</span>
            </button>
          </li>
        </ul>
        <p class="text-xs text-zinc-500 mt-3">Showing the 50 most recent chats.</p>
      </section>

      <template v-else>
      <p v-if="ordersStore.allStatus === 'loading'" class="text-zinc-400">Loading orders…</p>
      <p v-else-if="ordersStore.allStatus === 'error'" class="text-red-400">
        Could not load the orders. Are gallery/firestore.rules deployed to the DatSin Firebase project?
      </p>

      <div v-else class="grid lg:grid-cols-[1fr_20rem] gap-6 items-start">
        <section>
          <div class="flex flex-wrap gap-2 mb-4">
            <button v-for="t in tabs" :key="t.key" type="button"
              class="rounded-full border px-3 py-1.5 text-sm capitalize transition cursor-pointer"
              :class="tab === t.key ? 'bg-white text-black border-white' : 'border-zinc-800 text-zinc-300 hover:border-zinc-600'"
              @click="tab = t.key"
            >{{ t.label }} <span class="opacity-60 tabular-nums">{{ t.count }}</span></button>
          </div>

          <p v-if="!shown.length" class="rounded-3xl border border-dashed border-zinc-800 p-8 text-center text-zinc-400">
            No orders here.
          </p>
          <div v-else class="space-y-4">
            <OrderCard v-for="order in shown" :key="order.id" :order="order" admin />
          </div>
        </section>

        <aside class="rounded-3xl border border-zinc-800 bg-zinc-900 p-4 lg:sticky lg:top-24">
          <h3 class="font-medium text-lg">To print</h3>
          <p class="text-sm text-zinc-400 mb-3">{{ printTotal }} stickers across pending + accepted orders</p>
          <p v-if="!printList.length" class="text-sm text-zinc-500">Nothing to print.</p>
          <ul v-else class="space-y-2">
            <li v-for="line in printList" :key="line.id" class="flex items-center gap-3">
              <img v-if="line.thumb" :src="line.thumb" :alt="line.title" loading="lazy" class="w-16 aspect-video object-cover rounded-lg" />
              <div class="flex-1 min-w-0">
                <p class="text-sm truncate">{{ line.title }}</p>
                <p class="text-xs text-zinc-500 truncate">{{ line.show }}</p>
              </div>
              <span class="font-semibold tabular-nums">&times;{{ line.qty }}</span>
            </li>
          </ul>
        </aside>
      </div>
      </template>
    </template>
  </main>
`;
