const CACHE_NAME = 'onepiece-store-v1.0';
const CACHE_ASSETS = [
  '/common.js',
  '/onepiece/',
  '/onepiece/index.html',
  '/onepiece/manifest.webmanifest',
  '/onepiece/register.js',
  '/onepiece/scripts.js',
  '/onepiece/store.js',
  '/onepiece/styles.css',
  '/onepiece/images/icons/favicon.svg',
  '/onepiece/components/CardFilters.js',
  '/onepiece/components/CardModal.js',
  '/onepiece/components/CardTile.js',
  '/onepiece/components/MainHeader.js',
  '/onepiece/data/cards.js',
  '/onepiece/data/collection.js',
  '/onepiece/data/firebase.js',
  '/onepiece/data/optcg-api.js',
  '/onepiece/data/owner.js',
  '/onepiece/templates/Collection.js',
  '/onepiece/templates/Manage.js',
  '/onepiece/views/Collection.js',
  '/onepiece/views/Manage.js',
  '/cdn/vue.esm-browser.prod.js',
  '/cdn/vue-router.esm-browser.prod.js',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(CACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys
        .filter((key) => key.startsWith('onepiece-store-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Card images use the browser HTTP cache, API JSON is cached by data/optcg-api.js
  // and Firebase must always hit the network: only own files go through here.
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    caches.match(request).then(res => res || fetch(request))
  );
});
