import OrderCard from 'components/OrderCard.js';
import UploadTool from 'components/UploadTool.js';

import template from 'templates/Admin.js';

import { authStore, ordersStore, chatStore, toastStore, ORDER_STATUSES } from 'store';
import { byId } from 'data/scenes.js';

// Orders that still need stickers printed.
const TO_PRINT = ['pending', 'accepted'];

// #/admin (owner only): every order, live; status changes; what to print; the chats.
// Upload: prepares new pictures as a zip to add to the repo.
export default {
  components: { OrderCard, UploadTool },
  data: () => ({
    authStore, ordersStore, chatStore, toastStore,
    tab: 'open', view: 'orders', statuses: ORDER_STATUSES,
  }),
  methods: {
    when(date) {
      if (!date) return '';
      return new Date().toDateString() === date.toDateString()
        ? date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    },
  },
  computed: {
    tabs() {
      const count = status => this.ordersStore.all.filter(o => o.status === status).length;
      return [
        { key: 'open', label: 'Open', count: this.ordersStore.all.filter(o => TO_PRINT.includes(o.status) || o.status === 'printed').length },
        ...ORDER_STATUSES.map(status => ({ key: status, label: status, count: count(status) })),
        { key: 'all', label: 'All', count: this.ordersStore.all.length },
      ];
    },
    shown() {
      const all = this.ordersStore.all;
      if (this.tab === 'all') return all;
      if (this.tab === 'open') return all.filter(o => TO_PRINT.includes(o.status) || o.status === 'printed');
      return all.filter(o => o.status === this.tab);
    },
    // stickers to print, summed over pending + accepted orders, most wanted first
    printList() {
      const totals = {};
      this.ordersStore.all
        .filter(o => TO_PRINT.includes(o.status))
        .forEach(o => (o.items || []).forEach(item => {
          totals[item.id] = (totals[item.id] || 0) + item.qty;
        }));
      return Object.entries(totals)
        .map(([id, qty]) => ({ id, qty, title: byId[id]?.title || id, show: byId[id]?.show || '', thumb: byId[id]?.thumb || '' }))
        .sort((a, b) => b.qty - a.qty);
    },
    printTotal() {
      return this.printList.reduce((sum, line) => sum + line.qty, 0);
    },
  },
  watch: {
    'authStore.isOwner': {
      immediate: true,
      handler(owner) {
        if (owner) {
          this.ordersStore.watchAll();
          this.chatStore.watchList(); // one listener on the 50 latest chats: badges + list
        }
      },
    },
  },
  unmounted() {
    this.ordersStore.stopAll();
    this.chatStore.stopList();
  },
  template,
};
