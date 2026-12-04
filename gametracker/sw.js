// Same cache name as before: install re-fetches every file below into it.
const CACHE_NAME = 'gametracker-store';
const CACHE_ASSETS = [
  '/common.js',
  '/gametracker/',
  '/gametracker/index.html',
  '/gametracker/manifest.webmanifest',
  '/gametracker/register.js',
  '/gametracker/scripts.js',
  '/gametracker/store.js',
  '/gametracker/styles.css',
  '/gametracker/images/favicon-prinny.ico',
  '/gametracker/components/AppHeader.js',
  '/gametracker/components/BackupPanel.js',
  '/gametracker/components/ChecklistSection.js',
  '/gametracker/components/CodeOutput.js',
  '/gametracker/components/FilterSelect.js',
  '/gametracker/components/GameCard.js',
  '/gametracker/components/ProgressBar.js',
  '/gametracker/components/SourceLinks.js',
  '/gametracker/components/TierSection.js',
  '/gametracker/components/tools/DisgaeaDsAr.js',
  '/gametracker/data/ar-codes.js',
  '/gametracker/data/disgaea-ds-ar.js',
  '/gametracker/data/games.js',
  '/gametracker/data/helpers.js',
  '/gametracker/data/games/disgaea-ds.js',
  '/gametracker/data/games/disgaea-2.js',
  '/gametracker/data/games/disgaea-3.js',
  '/gametracker/data/games/disgaea-4.js',
  '/gametracker/data/games/disgaea-5.js',
  '/gametracker/data/games/disgaea-6.js',
  '/gametracker/templates/Game.js',
  '/gametracker/templates/Home.js',
  '/gametracker/views/Game.js',
  '/gametracker/views/Home.js',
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
        .filter((key) => key.startsWith('gametracker-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;

  // fonts go to the network: only own files go through here
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // the big Disgaea 3 sprite sheet: kept once it's been seen
  if (url.pathname.startsWith('/gametracker/images/')) {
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
