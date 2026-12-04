import OrderCard from 'components/OrderCard.js';

import template from 'templates/Admin.js';

import { authStore, ordersStore, ORDER_STATUSES } from 'store';
import { byId } from 'data/scenes.js';

// Orders that still need stickers printed.
const TO_PRINT = ['pending', 'accepted'];

// #/admin (owner only): every order, live; status changes; what to print.
export default {
  components: { OrderCard },
  data: () => ({ authStore, ordersStore, tab: 'open', statuses: ORDER_STATUSES }),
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
        .map(([id, qty]) => ({ id, qty, title: byId[id]?.title || id, show: byId[id]?.show || '', image: byId[id]?.image || '' }))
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
        if (owner) this.ordersStore.watchAll();
      },
    },
  },
  unmounted() {
    this.ordersStore.stopAll();
  },
  template,
};
