// In-app notifications (toasts) + system notifications while the app is open in a background
// tab, + the pending count on the tab title and the installed app's icon.
// No push server: nothing arrives while the app is closed.

import { reactive } from 'vue';

const SHOW_FOR = 7000;
const MAX = 3;
const ICON = '/onepiece/images/icons/favicon.svg';

const supported = typeof Notification !== 'undefined';
let nextId = 1;
const timers = new Map();

export const notifyStore = reactive({
  toasts: [], // [{ id, title, body, to }]
  // 'default' | 'granted' | 'denied' | 'unsupported'
  permission: supported ? Notification.permission : 'unsupported',

  // call from a click: browsers only ask after a user gesture
  async askPermission() {
    if (!supported) return this.permission;
    try {
      this.permission = await Notification.requestPermission();
    } catch {
      this.permission = Notification.permission;
    }
    return this.permission;
  },

  // { title, body, to: route (default /orders), tag: replaces a notification with the same tag }
  push({ title, body = '', to = '/orders', tag = '' }) {
    if (document.hidden && this.permission === 'granted') showSystem({ title, body, to, tag });
    const toast = { id: nextId++, title, body, to };
    this.toasts = [...this.toasts, toast].slice(-MAX);
    // a toast that arrives in a background tab waits until I'm back to start its timer
    if (!document.hidden) startTimer(toast.id);
  },

  dismiss(id) {
    clearTimeout(timers.get(id));
    timers.delete(id);
    this.toasts = this.toasts.filter(toast => toast.id !== id);
  },
});

function startTimer(id) {
  if (timers.has(id)) return;
  timers.set(id, setTimeout(() => notifyStore.dismiss(id), SHOW_FOR));
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  notifyStore.toasts.forEach(toast => startTimer(toast.id));
  // the setting may have changed in the browser meanwhile
  if (supported) notifyStore.permission = Notification.permission;
});

async function showSystem({ title, body, to, tag }) {
  const options = { body, tag: tag || undefined, icon: ICON, badge: ICON, data: { hash: '#' + to } };
  try {
    const registration = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration('/onepiece/');
    if (registration) {
      await registration.showNotification(title, options); // a click opens the page (sw.js)
      return;
    }
    const notification = new Notification(title, options);
    notification.onclick = () => {
      window.focus();
      location.hash = '#' + to;
      notification.close();
    };
  } catch (error) {
    console.warn('[notify] could not show the notification', error);
  }
}

// "(2) One Piece TCG | …" and the number on the installed app's icon
const baseTitle = document.title.replace(/^\(\d+\) /, '');
export function setAttention(count) {
  document.title = count > 0 ? `(${count}) ${baseTitle}` : baseTitle;
  try {
    if (count > 0) navigator.setAppBadge?.(count)?.catch(() => {});
    else navigator.clearAppBadge?.()?.catch(() => {});
  } catch {
    // not supported
  }
}
