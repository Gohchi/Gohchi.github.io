import OrderCard from 'components/OrderCard.js';
import ChatButton from 'components/ChatButton.js';

import template from 'templates/Orders.js';

import { authStore, ordersStore, chatStore } from 'store';

// #/orders: the signed-in customer's orders, live, and their chat with the owner.
export default {
  components: { OrderCard, ChatButton },
  data: () => ({ authStore, ordersStore, chatStore }),
  template,
};
