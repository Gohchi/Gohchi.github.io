import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';

import Home from 'views/Home.js';
import Scene from 'views/Scene.js';
import Cart from 'views/Cart.js';
import Orders from 'views/Orders.js';
import Admin from 'views/Admin.js';

import AppHeader from 'components/AppHeader.js';
import AppFooter from 'components/AppFooter.js';
import MobileCartBar from 'components/MobileCartBar.js';
import Notifications from 'components/Notifications.js';
import ChatPanel from 'components/ChatPanel.js';

import { authStore, cartStore, toastStore } from 'store';
import { parseSelection } from 'data/scenes.js';

// Old links had no slash: #bb001:2 -> #/bb001:2
const currentHash = window.location.hash;
if (currentHash && !currentHash.startsWith('#/') && currentHash !== '#') {
  window.location.replace('#/' + currentHash.slice(1));
}

const NotFound = {
  template: /*html*/`
    <main class="max-w-7xl mx-auto px-6 py-16 text-center">
      <h2 class="text-3xl font-semibold">404</h2>
      <p class="text-zinc-400 mt-2">That page doesn't exist.</p>
      <router-link :to="{ name: 'home' }" class="inline-block mt-5 rounded-xl bg-white text-black px-4 py-2 text-sm font-medium">
        Browse scenes
      </router-link>
    </main>
  `,
};

const routes = [
  { path: '/', name: 'home', component: Home },
  { path: '/scene/:id', name: 'scene', component: Scene, props: true },
  { path: '/cart', name: 'cart', component: Cart },
  { path: '/orders', name: 'orders', component: Orders },
  { path: '/admin', name: 'admin', component: Admin },
  {
    // Shared selections: #/bb001:2,oldboy001:1 -> added to the cart
    path: '/:items([^/]*:\\d+.*)',
    name: 'shared',
    component: NotFound,
    beforeEnter(to) {
      const selection = parseSelection(to.params.items);
      if (!Object.keys(selection).length) return { name: 'home' };
      const added = cartStore.merge(selection);
      toastStore.show('Selection added', `${added} scene${added === 1 ? '' : 's'} from the shared link are in your cart.`);
      return { name: 'cart' };
    },
  },
  { path: '/:pathMatch(.*)*', name: '404', component: NotFound },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.path === from.path) return false; // typing a search / toggling a filter
    return { top: 0 };
  },
});

const app = createApp({});

app.component('AppHeader', AppHeader);
app.component('AppFooter', AppFooter);
app.component('MobileCartBar', MobileCartBar);
app.component('Notifications', Notifications);
app.component('ChatPanel', ChatPanel);

app.use(router);
app.mount('#app');

authStore.init();
