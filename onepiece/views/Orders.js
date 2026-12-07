import MainHeader from 'components/MainHeader.js';
import OrderCard from 'components/OrderCard.js';
import ShopTabs from 'components/ShopTabs.js';
import template from 'templates/Orders.js';

import { authStore, ordersStore } from 'store';
import { notifyStore } from 'data/notify.js';

// Received (I'm the seller) and My purchases (I'm the buyer). The lists update live (store.js).
export default {
  components: { MainHeader, OrderCard, ShopTabs },
  data() {
    return {
      authStore,
      ordersStore,
      notifyStore,
      tab: 'received',
      busy: '', // order id being updated
      error: '',
      showClosed: false,
    };
  },
  computed: {
    list() {
      const list = this.tab === 'received' ? this.ordersStore.received : this.ordersStore.placed;
      return this.showClosed ? list : list.filter(order => order.status === 'pending' || order.status === 'accepted');
    },
    hiddenCount() {
      const list = this.tab === 'received' ? this.ordersStore.received : this.ordersStore.placed;
      return list.length - list.filter(order => order.status === 'pending' || order.status === 'accepted').length;
    },
  },
  created() {
    // the listener is already running; only retry after an error
    if (this.authStore.uid && this.ordersStore.status === 'error') this.ordersStore.load();
  },
  // the 'New' marks are for this visit
  unmounted() {
    this.ordersStore.fresh = {};
  },
  methods: {
    async act(order, status) {
      this.busy = order.id;
      this.error = '';
      try {
        await this.ordersStore.setStatus(order, status);
      } catch (error) {
        console.warn('[orders] update failed', error);
        this.error = error?.code === 'permission-denied'
          ? 'Firestore refused the change (check the rules).'
          : 'Could not update the order. Are you offline?';
      } finally {
        this.busy = '';
      }
    },
  },
  template,
};
