// import common.js
registerServiceWorker('/onepiece/sw.js');

// A new version took over this open page (sw.js calls skipWaiting + clients.claim):
// reload once so the page runs the new files instead of the old modules in memory.
// (The stores flush pending saves on beforeunload.)
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    location.reload();
  });
}

// a click on an order notification (sw.js) opens that page here
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', event => {
    const hash = event.data?.type === 'open' && event.data.hash;
    if (typeof hash === 'string' && hash.startsWith('#/')) location.hash = hash;
  });
}
