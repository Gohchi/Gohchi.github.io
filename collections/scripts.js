import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';

import Home from 'views/Home.js';
import Collection from 'views/Collection.js';
import { authStore, collectionsStore } from 'store';

const app = createApp({});

const routes = [
  { path: '/', component: Home, name: 'home' },
  { path: '/:id/:book?', component: Collection, name: 'collection', props: true },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  // keep the list where it was when a book opens / closes
  scrollBehavior(to, from, saved) {
    if (saved) return saved;
    if (to.name === 'collection' && from.name === 'collection' && to.params.id === from.params.id) return false;
    return { top: 0 };
  },
});

authStore.init();
collectionsStore.load();

app.use(router);
app.mount('#app');
