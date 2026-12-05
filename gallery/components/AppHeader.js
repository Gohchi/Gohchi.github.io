import { authStore, cartStore, chatStore } from 'store';

// Sticky header: logo, search (on every screen size), cart and account menu.
// The search lives in the Home route's query (?q=), so a search is a shareable link.
export default {
  data: () => ({ authStore, cartStore, chatStore, menuOpen: false, searchOpen: false }),
  computed: {
    // a reply the customer hasn't seen (from their chat doc, already watched)
    unreadChat() {
      return this.chatStore.unread(this.chatStore.mine, 'buyer');
    },
    query() {
      return this.$route.name === 'home' ? String(this.$route.query.q || '') : '';
    },
    user() {
      return this.authStore.user;
    },
    initial() {
      return (this.user?.displayName || this.user?.email || '?').charAt(0).toUpperCase();
    },
  },
  watch: {
    '$route.fullPath'() {
      this.menuOpen = false;
      if (this.$route.name !== 'home') this.searchOpen = false;
    },
  },
  methods: {
    search(value) {
      const query = { ...(this.$route.name === 'home' ? this.$route.query : {}), q: value || undefined };
      if (this.$route.name === 'home') this.$router.replace({ name: 'home', query });
      else this.$router.push({ name: 'home', query });
    },
    toggleSearch() {
      this.searchOpen = !this.searchOpen;
      if (this.searchOpen) this.$nextTick(() => this.$refs.mobileSearch?.focus());
    },
    async signOut() {
      this.menuOpen = false;
      await this.authStore.signOut();
      if (['orders', 'admin'].includes(this.$route.name)) this.$router.push({ name: 'home' });
    },
  },
  template: /*html*/`
    <header class="border-b border-zinc-800 sticky top-0 z-30 backdrop-blur bg-zinc-950/85">
      <div class="max-w-7xl mx-auto px-4 md:px-6 py-3 flex items-center gap-3">
        <router-link :to="{ name: 'home' }" class="mr-auto min-w-0">
          <h1 class="text-xl md:text-2xl font-semibold tracking-tight">DatSin</h1>
          <p class="text-xs md:text-sm text-zinc-400 truncate">Cinematic stills, made stickers</p>
        </router-link>

        <label class="max-md:hidden relative">
          <span class="sr-only">Search</span>
          <input type="search"
            placeholder="Search show, mood, color..."
            class="bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-4 py-2 text-sm w-72 outline-none focus:border-zinc-500"
            :value="query"
            @input="search($event.target.value)"
          />
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" aria-hidden="true">⌕</span>
        </label>

        <button type="button"
          class="md:hidden rounded-xl bg-zinc-900 border border-zinc-800 h-10 w-10 text-zinc-200 hover:bg-zinc-800 transition cursor-pointer"
          :aria-expanded="searchOpen"
          @click="toggleSearch"
        >
          <span class="sr-only">Search</span><span aria-hidden="true">⌕</span>
        </button>

        <router-link :to="{ name: 'cart' }"
          class="relative rounded-xl bg-zinc-900 border border-zinc-800 h-10 px-3 flex items-center gap-2 text-zinc-200 hover:bg-zinc-800 transition"
          :class="{ 'border-zinc-500': $route.name === 'cart' }"
        >
          <span aria-hidden="true">🛒</span>
          <span class="max-sm:sr-only text-sm">Cart</span>
          <Transition
            enter-active-class="transition duration-200 ease-out"
            enter-from-class="scale-50 opacity-0"
            mode="out-in"
          >
            <span v-if="cartStore.count" :key="cartStore.count"
              class="absolute -top-2 -right-2 rounded-full bg-emerald-500 text-black text-xs font-semibold min-w-5 h-5 px-1 flex items-center justify-center tabular-nums"
            >{{ cartStore.count }}</span>
          </Transition>
        </router-link>

        <div class="relative">
          <button v-if="!user" type="button"
            class="rounded-xl bg-white text-black h-10 px-3 text-sm font-medium whitespace-nowrap hover:bg-zinc-200 transition cursor-pointer disabled:opacity-60"
            :disabled="authStore.status === 'signing-in' || authStore.status === 'checking'"
            @click="authStore.signIn()"
          >
            {{ authStore.status === 'signing-in' ? 'Signing in…' : 'Sign in' }}
          </button>
          <button v-else type="button"
            class="relative rounded-full h-10 w-10 border border-zinc-700 bg-zinc-800 flex items-center justify-center cursor-pointer"
            :aria-expanded="menuOpen"
            @click="menuOpen = !menuOpen"
          >
            <span class="sr-only">Account menu<template v-if="unreadChat"> (new message)</template></span>
            <img v-if="user.photoURL" :src="user.photoURL" alt="" referrerpolicy="no-referrer" class="w-full h-full object-cover rounded-full" />
            <span v-else class="font-semibold">{{ initial }}</span>
            <span v-if="unreadChat" class="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 border-2 border-zinc-950"></span>
          </button>

          <div v-if="menuOpen && user"
            class="absolute right-0 mt-2 w-60 rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl p-2 text-sm"
          >
            <p class="px-3 py-2 text-zinc-400 truncate">{{ user.email }}</p>
            <router-link :to="{ name: 'orders' }" class="block rounded-xl px-3 py-2 hover:bg-zinc-800">My orders</router-link>
            <button v-if="chatStore.mine" type="button"
              class="w-full text-left rounded-xl px-3 py-2 hover:bg-zinc-800 flex items-center justify-between cursor-pointer"
              @click="menuOpen = false; chatStore.open(user.uid, 'buyer')"
            >
              Chat with DatSin
              <span v-if="unreadChat" class="h-2.5 w-2.5 rounded-full bg-emerald-400"></span>
            </button>
            <router-link v-if="authStore.isOwner" :to="{ name: 'admin' }" class="block rounded-xl px-3 py-2 hover:bg-zinc-800">Admin</router-link>
            <button type="button" class="w-full text-left rounded-xl px-3 py-2 hover:bg-zinc-800 text-zinc-300 cursor-pointer" @click="signOut">
              Sign out
            </button>
          </div>
        </div>
      </div>

      <div v-if="searchOpen" class="md:hidden px-4 pb-3">
        <input ref="mobileSearch" type="search"
          placeholder="Search show, mood, color..."
          class="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-sm w-full outline-none focus:border-zinc-500"
          :value="query"
          @input="search($event.target.value)"
          @keyup.enter="$event.target.blur()"
        />
      </div>
    </header>
  `,
};
