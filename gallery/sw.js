const CACHE_NAME = 'gallery-v1';
const CACHE_ASSETS = [
  '/common.js',
  '/gallery/',
  '/gallery/index.html',
  '/gallery/manifest.webmanifest',
  '/gallery/register.js',
  '/gallery/scripts.js',
  '/gallery/store.js',
  '/gallery/styles.css',
  '/gallery/favicon.svg',
  '/gallery/images/more.png',
  '/gallery/components/AppFooter.js',
  '/gallery/components/AppHeader.js',
  '/gallery/components/ChatButton.js',
  '/gallery/components/ChatPanel.js',
  '/gallery/components/CheckoutForm.js',
  '/gallery/components/ExploreSection.js',
  '/gallery/components/FilterBar.js',
  '/gallery/components/HeroScene.js',
  '/gallery/components/MobileCartBar.js',
  '/gallery/components/Notifications.js',
  '/gallery/components/OrderCard.js',
  '/gallery/components/QtyStepper.js',
  '/gallery/components/RelatedPanel.js',
  '/gallery/components/SceneCard.js',
  '/gallery/components/SelectionPanel.js',
  '/gallery/components/UploadTool.js',
  '/gallery/data/admin.js',
  '/gallery/data/breaking-bad.js',
  '/gallery/data/films.js',
  '/gallery/data/firebase.js',
  '/gallery/data/uploadKit.js',
  '/gallery/data/uploads.js',
  '/gallery/data/movies.js',
  '/gallery/data/oldboy.js',
  '/gallery/data/scenes.js',
  '/gallery/templates/Admin.js',
  '/gallery/templates/Cart.js',
  '/gallery/templates/Home.js',
  '/gallery/templates/Orders.js',
  '/gallery/templates/Scene.js',
  '/gallery/views/Admin.js',
  '/gallery/views/Cart.js',
  '/gallery/views/Home.js',
  '/gallery/views/Orders.js',
  '/gallery/views/Scene.js',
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
        .filter((key) => key.startsWith('gallery-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;

  // Firebase, Tailwind and fonts go to the network: only own files go through here.
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // running locally: always the files on disk (so added scenes show after a reload)
  if (['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return;

  // scene images and their thumbs (images/thumbs/): too many to precache, kept once seen
  if (url.pathname.startsWith('/gallery/images/')) {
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
