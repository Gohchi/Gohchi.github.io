import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';

import Collection from 'views/Collection.js';
import Manage from 'views/Manage.js';

const app = createApp({});

const NotFound = {
  template: /*html*/`<main class="page"><div class="empty"><h2>404</h2><p>That route doesn’t exist.</p><router-link to="/">Back to the collection</router-link></div></main>`
};

const routes = [
  { path: '/', component: Collection, name: 'collection' },
  { path: '/manage/:source?', component: Manage, name: 'manage', props: true },
  { path: '/:pathMatch(.*)*', name: '404', component: NotFound },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior() { return { top: 0 }; },
});

app.use(router);
app.mount('#app');
