import MainHeader from 'components/MainHeader.js';
import template from 'templates/Cart.js';

import { authStore, profileStore, cartStore } from 'store';
import { totalsOf } from 'data/cart.js';
import { formatPrice, imageUrl } from 'data/cards.js';

// My cart, grouped by seller. Confirming creates one order per seller.
export default {
  components: { MainHeader },
  data() {
    return {
      authStore,
      profileStore,
      cartStore,
      busy: '', // sellerUid being confirmed, or 'all'
      placed: [], // seller names just ordered from
      problems: {}, // sellerUid -> [message]
      error: '',
    };
  },
  computed: {
    groups() {
      return Object.entries(this.cartStore.sellers).map(([uid, seller]) => {
        const items = Object.entries(seller.items).map(([id, item]) => ({ id, ...item }));
        return {
          uid,
          seller,
          name: seller.displayName || '@' + seller.username,
          items,
          totals: totalsOf(items),
        };
      });
    },
    grand() {
      return totalsOf(this.groups.flatMap(group => group.items));
    },
  },
  methods: {
    formatPrice,
    imageUrl,
    sellerRef(group) {
      return { uid: group.uid, username: group.seller.username, displayName: group.seller.displayName };
    },
    // cart items don't know the copies left: the checkout checks them
    setQty(group, item, q) {
      this.cartStore.setQty(this.sellerRef(group), { ...item, ask: item.price }, q);
    },
    async confirm(sellerUids, key) {
      this.busy = key;
      this.error = '';
      this.placed = [];
      try {
        const names = Object.fromEntries(this.groups.map(group => [group.uid, group.name]));
        const result = await this.cartStore.checkout(sellerUids);
        this.placed = result.placed.map(uid => names[uid]);
        this.problems = result.problems;
      } catch (error) {
        console.warn('[cart] checkout failed', error);
        this.error = error?.code === 'permission-denied'
          ? 'Firestore refused the order (check the rules).'
          : 'Could not send the order. Are you offline?';
      } finally {
        this.busy = '';
      }
    },
  },
  template,
};
