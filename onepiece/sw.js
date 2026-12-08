const CACHE_NAME = 'onepiece-store-v1.17';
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
  '/onepiece/components/ChatThread.js',
  '/onepiece/components/CardModal.js',
  '/onepiece/components/CardTile.js',
  '/onepiece/components/CollectionImport.js',
  '/onepiece/components/FolderBoard.js',
  '/onepiece/components/GotItDialog.js',
  '/onepiece/components/GroupPicker.js',
  '/onepiece/components/MainHeader.js',
  '/onepiece/components/NotificationToasts.js',
  '/onepiece/components/OfferList.js',
  '/onepiece/components/OrderCard.js',
  '/onepiece/components/PersonActions.js',
  '/onepiece/components/ProfileSection.js',
  '/onepiece/components/QrShare.js',
  '/onepiece/components/QtyViewSwitch.js',
  '/onepiece/components/SaleBulkEdit.js',
  '/onepiece/components/SaleGroupBoard.js',
  '/onepiece/components/SetBrowser.js',
  '/onepiece/components/StarterDeckAdd.js',
  '/onepiece/views/cardLink.js',
  '/onepiece/components/ShopTabs.js',
  '/onepiece/components/RelatedCards.js',
  '/onepiece/components/SaleForm.js',
  '/onepiece/components/ThemePicker.js',
  '/onepiece/components/TradePicker.js',
  '/onepiece/components/VisitTheme.js',
  '/onepiece/components/StackImage.js',
  '/onepiece/components/StatTable.js',
  '/onepiece/components/WantedBox.js',
  '/onepiece/data/admin.js',
  '/onepiece/data/adminStats.js',
  '/onepiece/data/cards.js',
  '/onepiece/data/cart.js',
  '/onepiece/data/collection.js',
  '/onepiece/data/firebase.js',
  '/onepiece/data/importer.js',
  '/onepiece/data/related.js',
  '/onepiece/data/cardLink.js',
  '/onepiece/data/starterDecks.js',
  '/onepiece/data/market.js',
  '/onepiece/data/migrate.js',
  '/onepiece/data/optcg-api.js',
  '/onepiece/data/notify.js',
  '/onepiece/data/orders.js',
  '/onepiece/data/profile.js',
  '/onepiece/data/public.js',
  '/onepiece/data/qrcode.js',
  '/onepiece/data/sale.js',
  '/onepiece/data/social.js',
  '/onepiece/data/storage.js',
  '/onepiece/data/themes.js',
  '/onepiece/data/wanted.js',
  '/onepiece/templates/Admin.js',
  '/onepiece/templates/Cart.js',
  '/onepiece/templates/Chats.js',
  '/onepiece/templates/Collection.js',
  '/onepiece/templates/Friends.js',
  '/onepiece/templates/Home.js',
  '/onepiece/templates/Market.js',
  '/onepiece/templates/Orders.js',
  '/onepiece/templates/Person.js',
  '/onepiece/templates/Profile.js',
  '/onepiece/templates/Sale.js',
  '/onepiece/templates/Wanted.js',
  '/onepiece/views/Admin.js',
  '/onepiece/views/Cart.js',
  '/onepiece/views/Chats.js',
  '/onepiece/views/Collection.js',
  '/onepiece/views/Friends.js',
  '/onepiece/views/Home.js',
  '/onepiece/views/Market.js',
  '/onepiece/views/Orders.js',
  '/onepiece/views/Person.js',
  '/onepiece/views/Profile.js',
  '/onepiece/views/publicPage.js',
  '/onepiece/views/Sale.js',
  '/onepiece/views/Wanted.js',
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
  // our card data copy changes after each sync: data/optcg-api.js caches it for a day
  if (url.pathname.startsWith('/onepiece/data/db/')) return;

  e.respondWith(
    caches.match(request).then(res => res || fetch(request))
  );
});

// order notifications (data/notify.js): open the app on the Orders page
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const hash = event.notification.data?.hash || '#/orders';
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const tab = tabs.find(client => new URL(client.url).pathname.startsWith('/onepiece/'));
    if (!tab) return self.clients.openWindow('/onepiece/' + hash);
    tab.postMessage({ type: 'open', hash }); // register.js routes there
    return tab.focus();
  })());
});
