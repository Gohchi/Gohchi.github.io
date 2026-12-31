const CACHE_NAME = 'quests-v1.1';
const CACHE_ASSETS = [
  '/common.js',
  '/quests/',
  '/quests/components/AccessGate.js',
  '/quests/components/AppHeader.js',
  '/quests/components/BottomNav.js',
  '/quests/components/ItemRow.js',
  '/quests/components/ModalShell.js',
  '/quests/components/NewQuestButton.js',
  '/quests/components/OptionPicker.js',
  '/quests/components/PixelIcon.js',
  '/quests/components/ProfileMenu.js',
  '/quests/components/QuestCard.js',
  '/quests/components/QuestForm.js',
  '/quests/components/SuggestInput.js',
  '/quests/components/TypePicker.js',
  '/quests/components/UndoToast.js',
  '/quests/data/firebase.js',
  '/quests/data/icons.js',
  '/quests/data/quests.js',
  '/quests/data/settings.js',
  '/quests/data/suggestions.js',
  '/quests/data/types.js',
  '/quests/fonts/atkinson-400.woff2',
  '/quests/fonts/atkinson-700.woff2',
  '/quests/fonts/fonts.css',
  '/quests/fonts/jersey-10.woff2',
  '/quests/fonts/nunito.woff2',
  '/quests/fonts/press-start-2p.woff2',
  '/quests/images/icons/apple-touch-icon.png',
  '/quests/images/icons/favicon.svg',
  '/quests/images/icons/icon-192.png',
  '/quests/images/icons/icon-512.png',
  '/quests/images/icons/icon-maskable-512.png',
  '/quests/index.html',
  '/quests/manifest.webmanifest',
  '/quests/register.js',
  '/quests/scripts.js',
  '/quests/store.js',
  '/quests/styles.css',
  '/quests/templates/History.js',
  '/quests/templates/Home.js',
  '/quests/templates/Quest.js',
  '/quests/templates/Regular.js',
  '/quests/templates/Settings.js',
  '/quests/views/History.js',
  '/quests/views/Home.js',
  '/quests/views/Quest.js',
  '/quests/views/Regular.js',
  '/quests/views/Settings.js',
  '/cdn/vue.esm-browser.prod.js',
  '/cdn/vue-router.esm-browser.prod.js',
];

// The Firebase SDK is kept too, so the app opens without signal. Same version as data/firebase.js.
const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
const SDK_ASSETS = ['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(file => SDK + file);

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => Promise.all([
      cache.addAll(CACHE_ASSETS),
      // if it fails, the SDK is cached the first time it is used
      cache.addAll(SDK_ASSETS).catch(error => console.warn('[sw] Firebase SDK not cached', error)),
    ]))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys
        .filter(key => key.startsWith('quests-') && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  if (request.url.startsWith(SDK)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache => cache.match(request, { ignoreVary: true }).then(cached => cached || fetch(request).then(response => {
        if (response.ok) cache.put(request, response.clone());
        return response;
      })))
    );
    return;
  }

  // Firestore and sign-in go to the network: only own files go through here.
  if (new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request))
  );
});
