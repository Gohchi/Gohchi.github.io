import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';

import Collection from 'views/Collection.js';
import Browse from 'views/Browse.js';
import Groups from 'views/Groups.js';

const app = createApp({});

const NotFound = {
  template: /*html*/`<main class="page"><div class="empty"><h2>404</h2><p>That route doesn’t exist.</p><router-link to="/">Back to the collection</router-link></div></main>`
};

const routes = [
  { path: '/', component: Collection, name: 'collection' },
  { path: '/browse/:set?', component: Browse, name: 'browse', props: true },
  { path: '/groups/:groupId?', component: Groups, name: 'groups', props: true },
  { path: '/:pathMatch(.*)*', name: '404', component: NotFound },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior() { return { top: 0 }; },
});

app.use(router);
app.mount('#app');
