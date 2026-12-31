import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';

import Home from 'views/Home.js';
import Regular from 'views/Regular.js';
import Quest from 'views/Quest.js';
import History from 'views/History.js';
import Settings from 'views/Settings.js';
import AccessGate from 'components/AccessGate.js';
import PixelIcon from 'components/PixelIcon.js';
import UndoToast from 'components/UndoToast.js';
import { authStore } from 'store';
import 'data/settings.js'; // applies the saved font and theme

const routes = [
  { path: '/', component: Regular, name: 'regular' },
  { path: '/activas', component: Home, name: 'home' },
  { path: '/quest/:id', component: Quest, name: 'quest', props: true },
  { path: '/historial', component: History, name: 'history' },
  { path: '/ajustes', component: Settings, name: 'settings' },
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

app.component('PixelIcon', PixelIcon); // used by almost every component

authStore.init();

app.use(router);
app.mount('#app');
