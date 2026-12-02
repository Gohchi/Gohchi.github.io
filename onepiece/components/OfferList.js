import { authStore, cartStore } from 'store';
import { formatPrice } from 'data/cards.js';
import { conditionLabel } from 'data/sale.js';

// Who sells a card: one row per seller, cheapest first, with "Add to cart".
export default {
  props: {
    card: { type: Object, required: true }, // data/cards.js shape (snapshot)
    offers: { type: Array, required: true }, // [{ uid, username, displayName, q, price, cond, note }]
    compact: Boolean, // smaller rows (Wanted page)
  },
  data() {
    return { authStore, cartStore, added: '' };
  },
  methods: {
    formatPrice,
    conditionLabel,
    inCart(offer) {
      return this.cartStore.qtyOf(offer.uid, this.card.id);
    },
    add(offer) {
      const seller = { uid: offer.uid, username: offer.username, displayName: offer.displayName };
      this.cartStore.add(seller, { ...this.card, ask: offer.price, forSale: offer.q }, 1);
      this.added = offer.uid;
      setTimeout(() => { if (this.added === offer.uid) this.added = ''; }, 2000);
    },
  },
  template: /*html*/`
    <ul class="offer-list" :class="{ compact }">
      <li v-for="offer in offers" :key="offer.uid" class="offer">
        <div class="offer-who">
          <router-link :to="'/sale/' + offer.username" class="offer-seller">{{ offer.displayName || '@' + offer.username }}</router-link>
          <span class="muted small">{{ conditionLabel(offer.cond) }} · {{ offer.q }} available</span>
          <span v-if="offer.note && !compact" class="offer-note small">{{ offer.note }}</span>
        </div>
        <strong class="offer-price">{{ offer.price != null ? formatPrice(offer.price) : 'To agree' }}</strong>
        <span v-if="offer.uid === authStore.uid" class="muted small offer-action">Yours</span>
        <button v-else-if="!authStore.uid" type="button" class="btn ghost small offer-action" @click="authStore.signIn()">Sign in to buy</button>
        <button
          v-else
          type="button"
          class="btn small offer-action"
          :disabled="inCart(offer) >= offer.q"
          @click="add(offer)"
        >{{ added === offer.uid ? 'Added ✓' : inCart(offer) >= offer.q ? 'In cart' : inCart(offer) ? 'Add 1 more' : 'Add to cart' }}</button>
      </li>
    </ul>
  `,
};
