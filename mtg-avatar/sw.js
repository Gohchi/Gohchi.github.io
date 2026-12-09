const CACHE_NAME = 'mtg-avatar-store-v1.1';
const CACHE_ASSETS = [
  '/common.js',
  '/mtg-avatar/',
  '/mtg-avatar/index.html',
  '/mtg-avatar/manifest.webmanifest',
  '/mtg-avatar/register.js',
  '/mtg-avatar/scripts.js',
  '/mtg-avatar/store.js',
  '/mtg-avatar/styles.css',
  '/mtg-avatar/images/icons/favicon.svg',
  '/mtg-avatar/components/CardFilters.js',
  '/mtg-avatar/components/CardModal.js',
  '/mtg-avatar/components/CardTile.js',
  '/mtg-avatar/components/CollectionImport.js',
  '/mtg-avatar/components/EditGroupPicker.js',
  '/mtg-avatar/components/FolderBoard.js',
  '/mtg-avatar/components/GroupBoard.js',
  '/mtg-avatar/components/JumpstartAdd.js',
  '/mtg-avatar/components/MainHeader.js',
  '/mtg-avatar/components/PageFooter.js',
  '/mtg-avatar/components/QtyStepper.js',
  '/mtg-avatar/components/QtyViewSwitch.js',
  '/mtg-avatar/data/admin.js',
  '/mtg-avatar/data/cards.js',
  '/mtg-avatar/data/collection.js',
  '/mtg-avatar/data/db.js',
  '/mtg-avatar/data/firebase.js',
  '/mtg-avatar/data/importer.js',
  '/mtg-avatar/data/jumpstart.js',
  '/mtg-avatar/data/scryfall.js',
  '/mtg-avatar/data/storage.js',
  '/mtg-avatar/templates/Browse.js',
  '/mtg-avatar/templates/Collection.js',
  '/mtg-avatar/templates/Groups.js',
  '/mtg-avatar/views/Browse.js',
  '/mtg-avatar/views/Collection.js',
  '/mtg-avatar/views/Groups.js',
  '/cdn/vue.esm-browser.prod.js',
  '/cdn/vue-router.esm-browser.prod.js',
];

self.addEventListener('install', e => {
  e.waitUntil(
    // cache: reload skips the browser HTTP cache, so a new version never stores old files
    caches.open(CACHE_NAME).then(cache => cache.addAll(CACHE_ASSETS.map(url => new Request(url, { cache: 'reload' }))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys
        .filter(key => key.startsWith('mtg-avatar-store-') && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Card images use the browser HTTP cache, Scryfall JSON is cached by data/db.js
  // and Firebase must always hit the network: only own files go through here.
  if (url.origin !== self.location.origin) return;
  // our card data copy changes after each sync: data/db.js caches it for a day
  if (url.pathname.startsWith('/mtg-avatar/data/db/')) return;

  e.respondWith(
    caches.match(request).then(res => res || fetch(request))
  );
});
