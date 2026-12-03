const CACHE_NAME = 'collections-v1.1';
const CACHE_ASSETS = [
  '/common.js',
  '/collections/',
  '/collections/index.html',
  '/collections/manifest.webmanifest',
  '/collections/register.js',
  '/collections/scripts.js',
  '/collections/store.js',
  '/collections/styles.css',
  '/collections/favicon.svg',
  '/collections/images/scifi.jpg',
  '/collections/components/AppHeader.js',
  '/collections/components/BookCover.js',
  '/collections/components/BookForm.js',
  '/collections/components/BookModal.js',
  '/collections/components/CollectionCard.js',
  '/collections/components/CollectionForm.js',
  '/collections/components/ModalShell.js',
  '/collections/components/PageFooter.js',
  '/collections/components/ProgressBar.js',
  '/collections/components/StatusBanner.js',
  '/collections/data/admin.js',
  '/collections/data/collections.js',
  '/collections/data/firebase.js',
  '/collections/data/seed.json',
  '/collections/templates/Collection.js',
  '/collections/templates/Home.js',
  '/collections/views/Collection.js',
  '/collections/views/Home.js',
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
        .filter((key) => key.startsWith('collections-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;

  // Firebase and fonts go to the network: only own files go through here.
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // book covers: too many to precache, kept once they've been seen
  if (url.pathname.startsWith('/collections/images/')) {
    e.respondWith(
      caches.open(CACHE_NAME).then(cache => cache.match(request).then(cached => cached || fetch(request).then(response => {
        if (response.ok) cache.put(request, response.clone());
        return response;
      })))
    );
    return;
  }

  e.respondWith(
    caches.match(request).then(res => res || fetch(request))
  );
});
