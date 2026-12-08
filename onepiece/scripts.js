import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';

import Home from 'views/Home.js';
import Collection from 'views/Collection.js';
import Sale from 'views/Sale.js';
import Profile from 'views/Profile.js';
import Person from 'views/Person.js';
import Cart from 'views/Cart.js';
import Orders from 'views/Orders.js';
import Market from 'views/Market.js';
import Wanted from 'views/Wanted.js';
import Admin from 'views/Admin.js';
import Chats from 'views/Chats.js';
import Friends from 'views/Friends.js';
import { authStore, profileStore } from 'store';
import { splitCardParams, keepsScroll } from 'data/cardLink.js';

const app = createApp({});

const NotFound = {
  template: /*html*/`<main class="page"><div class="empty"><h2>404</h2><p>That route doesn’t exist.</p><router-link to="/">Back home</router-link></div></main>`
};

// #/sale, #/collection and #/wanted without a username: go to mine once the profile is known.
// suffix(route): what goes after it (#/manage/OP-01 -> #/collection/me/sets/OP-01).
const MyPage = (kind, suffix = () => '') => ({
  data: () => ({ authStore, profileStore }),
  computed: {
    target() {
      if (this.authStore.status === 'checking') return null;
      if (!this.authStore.uid) return '/';
      if (this.profileStore.status !== 'ready' && this.profileStore.status !== 'error') return null;
      const name = this.profileStore.profile?.username;
      return name ? `/${kind}/${name}${suffix(this.$route)}` : '/profile';
    },
  },
  watch: {
    target: {
      immediate: true,
      handler(target) {
        if (target) this.$router.replace(target);
      },
    },
  },
  template: /*html*/`<div class="empty"><div class="spinner"></div></div>`,
});

const routes = [
  { path: '/', component: Home, name: 'home' },
  // the last segment can be an open card (data/cardLink.js)
  { path: '/collection/:username/sets/:source?/:cardId?', component: Collection, name: 'collection-sets', props: true },
  { path: '/collection/:username/:cardId?', component: Collection, name: 'collection', props: true },
  { path: '/sale/:username/:groupId?/:cardId?', component: Sale, name: 'sale', props: splitCardParams('groupId'), meta: { cardSlot: 'groupId' } },
  { path: '/collection', component: MyPage('collection') },
  { path: '/wanted/:username/:listId?/:cardId?', component: Wanted, name: 'wanted', props: splitCardParams('listId'), meta: { cardSlot: 'listId' } },
  { path: '/sale', component: MyPage('sale') },
  { path: '/wanted', component: MyPage('wanted') },
  { path: '/market', component: Market, name: 'market' },
  // Manage moved into Collection → Sets: old links go there
  { path: '/manage/:source?', component: MyPage('collection', route => '/sets' + (route.params.source ? '/' + encodeURIComponent(route.params.source) : '')), name: 'manage' },
  { path: '/profile/:username', component: Person, name: 'person', props: true },
  { path: '/profile', component: Profile, name: 'profile' },
  { path: '/cart', component: Cart, name: 'cart' },
  { path: '/orders', component: Orders, name: 'orders' },
  { path: '/chats/:username?', component: Chats, name: 'chats', props: true },
  { path: '/friends', component: Friends, name: 'friends' },
  { path: '/admin', component: Admin, name: 'admin' },
  { path: '/:pathMatch(.*)*', name: '404', component: NotFound },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  // opening / closing / switching the card dialog keeps the list where it was
  scrollBehavior(to, from, saved) { return keepsScroll(to, from) ? false : saved || { top: 0 }; },
});

app.use(router);
app.mount('#app');
