// import common.js
registerServiceWorker('/mtg-avatar/sw.js');

// A new version took over this open page (sw.js calls skipWaiting + clients.claim):
// reload once so the page runs the new files instead of the old modules in memory.
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    location.reload();
  });
}
