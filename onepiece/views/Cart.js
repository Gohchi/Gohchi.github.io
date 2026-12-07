import MainHeader from 'components/MainHeader.js';
import TradePicker from 'components/TradePicker.js';
import ShopTabs from 'components/ShopTabs.js';
import template from 'templates/Cart.js';

import { authStore, profileStore, cartStore } from 'store';
import { offerOf, KIND_LABELS } from 'data/cart.js';
import { formatPrice, imageUrl } from 'data/cards.js';

// My cart, grouped by seller: one offer per seller. A plain purchase, or a trade where I
// add cards from my collection (and optionally cash). Confirming creates one order per seller.
export default {
  components: { MainHeader, TradePicker, ShopTabs },
  data() {
    return {
      authStore,
      profileStore,
      cartStore,
      kindLabels: KIND_LABELS,
      busy: '', // sellerUid being confirmed, or 'all'
      placed: [], // seller names just ordered from
      problems: {}, // sellerUid -> [message]
      problemNames: {}, // sellerUid -> name, for sellers that left the cart
      error: '',
      picking: '', // sellerUid whose trade picker is open
    };
  },
  computed: {
    groups() {
      return Object.entries(this.cartStore.sellers).map(([uid, seller]) => ({
        uid,
        seller,
        name: seller.displayName || '@' + seller.username,
        ...offerOf(seller),
      }));
    },
    grand() {
      return this.groups.reduce((sum, group) => ({
        copies: sum.copies + group.totals.copies,
        total: Math.round((sum.total + (group.trading ? group.cash : group.totals.total)) * 100) / 100,
        unpriced: sum.unpriced + (group.trading ? 0 : group.totals.unpriced),
        give: sum.give + group.give.reduce((n, item) => n + item.q, 0),
      }), { copies: 0, total: 0, unpriced: 0, give: 0 });
    },
    // problems of sellers no longer in the cart (every card was unlisted)
    goneProblems() {
      const inCart = new Set(this.groups.map(group => group.uid));
      return Object.entries(this.problems)
        .filter(([uid]) => !inCart.has(uid))
        .map(([uid, messages]) => ({ uid, name: this.problemNames[uid] || 'A seller', messages }));
    },
    blocked() {
      return this.groups.some(group => group.problem);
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
    setGive(group, item, q) {
      this.cartStore.setGive(group.uid, item, q);
    },
    setCash(group, event) {
      this.cartStore.setCash(group.uid, event.target.value);
    },
    togglePicker(group) {
      this.picking = this.picking === group.uid ? '' : group.uid;
    },
    itemLabel(item) {
      if (item.mode === 'trade') return 'Trade only';
      const price = item.price != null ? formatPrice(item.price) + ' each' : 'Price to agree';
      return item.mode === 'both' ? price + ' · or trade' : price;
    },
    confirmLabel(group) {
      if (this.busy === group.uid) return 'Sending…';
      return group.trading || group.tradeOnly ? 'Send offer' : 'Confirm order';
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
        this.problemNames = names;
        if (result.placed.includes(this.picking)) this.picking = '';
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
