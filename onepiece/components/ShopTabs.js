import { cartStore, ordersStore } from 'store';

// Cart and Orders are one screen (the header's 🛒 icon): #/cart and #/orders are its two tabs.
export default {
  data() {
    return { cartStore, ordersStore };
  },
  template: /*html*/`
    <nav class="tabs shop-tabs" aria-label="Cart and orders">
      <router-link to="/cart" role="tab" :aria-selected="$route.path === '/cart'" :class="{ on: $route.path === '/cart' }">
        🛒 Cart <span v-if="cartStore.count" class="nav-badge">{{ cartStore.count }}</span>
      </router-link>
      <router-link to="/orders" role="tab" :aria-selected="$route.path === '/orders'" :class="{ on: $route.path === '/orders' }">
        📦 Orders <span v-if="ordersStore.pendingReceived" class="nav-badge alert" :title="ordersStore.pendingReceived + ' new'">{{ ordersStore.pendingReceived }}</span>
      </router-link>
    </nav>
  `,
};
