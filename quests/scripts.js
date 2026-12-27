import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';

import Home from 'views/Home.js';
import Quest from 'views/Quest.js';
import History from 'views/History.js';
import AccessGate from 'components/AccessGate.js';
import UndoToast from 'components/UndoToast.js';
import { authStore } from 'store';

const routes = [
  { path: '/', component: Home, name: 'home' },
  { path: '/quest/:id', component: Quest, name: 'quest', props: true },
  { path: '/historial', component: History, name: 'history' },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior: (to, from, saved) => saved || { top: 0 },
});

const app = createApp({
  components: { AccessGate, UndoToast },
  template: /*html*/`
    <AccessGate><router-view /></AccessGate>
    <UndoToast />
  `,
});

authStore.init();

app.use(router);
app.mount('#app');
