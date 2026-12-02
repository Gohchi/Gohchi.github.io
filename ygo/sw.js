const CACHE_NAME = 'ygo-store-v1.1';
const CACHE_ASSETS = [
  '/common.js',
  '/ygo/',
  '/ygo/index.html',
  '/ygo/manifest.webmanifest',
  '/ygo/register.js',
  '/ygo/scripts.js',
  '/ygo/store.js',
  '/ygo/styles.css',
  '/ygo/favicon.png',
  '/ygo/images/icons/icon.svg',
  '/ygo/assets/fonts/Yu-Gi-Oh! Matrix Regular Small Caps 1.ttf',
  '/ygo/assets/fonts/Yu-Gi-Oh! Matrix Book.ttf',
  '/ygo/assets/fonts/Yu-Gi-Oh! ITC Stone Serif Small Caps Bold.ttf',
  '/ygo/assets/fonts/Yu-Gi-Oh! ITC Stone Serif LT Italic.ttf',
  '/ygo/assets/img/Level_Star.svg',
  '/ygo/assets/img/Rank_Star.svg',
  '/ygo/assets/img/attributes.png',
  '/ygo/assets/img/card-back.png',
  '/ygo/assets/img/xyz-bg.png',
  '/ygo/assets/img/xyz-bg-v.png',
  '/ygo/components/CardFilters.js',
  '/ygo/components/CardModal.js',
  '/ygo/components/CardTile.js',
  '/ygo/components/MainHeader.js',
  '/ygo/components/OfferList.js',
  '/ygo/components/OrderCard.js',
  '/ygo/components/PageFooter.js',
  '/ygo/components/QrShare.js',
  '/ygo/components/QtyViewSwitch.js',
  '/ygo/components/SaleForm.js',
  '/ygo/components/SetPicker.js',
  '/ygo/components/StatTable.js',
  '/ygo/components/TradePicker.js',
  '/ygo/components/WantedBox.js',
  '/ygo/data/admin.js',
  '/ygo/data/adminStats.js',
  '/ygo/data/cards.js',
  '/ygo/data/cart.js',
  '/ygo/data/collection.js',
  '/ygo/data/firebase.js',
  '/ygo/data/market.js',
  '/ygo/data/orders.js',
  '/ygo/data/profile.js',
  '/ygo/data/public.js',
  '/ygo/data/qrcode.js',
  '/ygo/data/sale.js',
  '/ygo/data/storage.js',
  '/ygo/data/wanted.js',
  '/ygo/data/ygo-api.js',
  '/ygo/tools/sync-core.mjs',
  '/ygo/templates/Admin.js',
  '/ygo/templates/Cart.js',
  '/ygo/templates/Collection.js',
  '/ygo/templates/Home.js',
  '/ygo/templates/Manage.js',
  '/ygo/templates/Market.js',
  '/ygo/templates/Orders.js',
  '/ygo/templates/Profile.js',
  '/ygo/templates/Sale.js',
  '/ygo/templates/Wanted.js',
  '/ygo/views/Admin.js',
  '/ygo/views/Cart.js',
  '/ygo/views/Collection.js',
  '/ygo/views/Home.js',
  '/ygo/views/Manage.js',
  '/ygo/views/Market.js',
  '/ygo/views/Orders.js',
  '/ygo/views/Profile.js',
  '/ygo/views/publicPage.js',
  '/ygo/views/Sale.js',
  '/ygo/views/Wanted.js',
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
        .filter((key) => key.startsWith('ygo-store-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Card images use the browser HTTP cache, API JSON is cached by data/ygo-api.js
  // and Firebase must always hit the network: only own files go through here.
  if (url.origin !== self.location.origin) return;
  // our card data copy changes after each sync: data/ygo-api.js caches it for a day
  if (url.pathname.startsWith('/ygo/data/db/')) return;

  e.respondWith(
    caches.match(request).then(res => res || fetch(request))
  );
});
