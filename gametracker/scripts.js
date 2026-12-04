import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';

import Home from 'views/Home.js';
import Game from 'views/Game.js';

const app = createApp({});

const routes = [
  { path: '/', component: Home, name: 'home' },
  { path: '/:game/:section?', component: Game, name: 'game', props: true },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  // switching sections of the same game keeps the tabs in view
  scrollBehavior(to, from, saved) {
    if (saved) return saved;
    if (to.name === 'game' && from.name === 'game' && to.params.game === from.params.game) return false;
    return { top: 0 };
  },
});

app.use(router);
app.mount('#app');
