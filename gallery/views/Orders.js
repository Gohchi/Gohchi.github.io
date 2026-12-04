import OrderCard from 'components/OrderCard.js';

import template from 'templates/Orders.js';

import { authStore, ordersStore } from 'store';

// #/orders: the signed-in customer's orders, live.
export default {
  components: { OrderCard },
  data: () => ({ authStore, ordersStore }),
  template,
};
