import { collectionStore, cartStore } from 'store';
import { fromEntry } from 'data/collection.js';
import { sanitizeWanted } from 'data/wanted.js';
import { loadPublicDoc } from 'data/public.js';
import { formatPrice } from 'data/cards.js';

const SHOWN = 30;

// Pick cards from MY collection to offer a seller in exchange (cart, one seller).
// Cards on the seller's "Looking for" lists come first: those trades are the likeliest.
export default {
  props: {
    sellerUid: { type: String, required: true },
    sellerName: { type: String, default: '' },
  },
  data() {
    return { collectionStore, cartStore, search: '', wantedIds: new Set(), wantedStatus: 'loading' };
  },
  computed: {
    cards() {
      const sets = this.collectionStore.sets;
      return Object.entries(this.collectionStore.cards).map(([id, entry]) => ({
        ...fromEntry(id, entry, sets),
        owned: entry.q,
        wanted: this.wantedIds.has(id),
      }));
    },
    matches() {
      const terms = this.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
      return this.cards
        .filter(card => terms.every(term => `${card.name} ${card.code} ${card.setName}`.toLowerCase().includes(term)))
        .sort((a, b) => (b.wanted - a.wanted) || a.name.localeCompare(b.name) || a.code.localeCompare(b.code));
    },
    shown() {
      return this.matches.slice(0, SHOWN);
    },
    wantedCount() {
      return this.cards.filter(card => card.wanted).length;
    },
  },
  async created() {
    try {
      const wanted = sanitizeWanted(await loadPublicDoc(this.sellerUid, 'wanted'));
      this.wantedIds = new Set(Object.values(wanted.lists).flatMap(list => Object.keys(list.items)));
      this.wantedStatus = 'ready';
    } catch (error) {
      console.warn('[trade] could not load the seller’s lists', error);
      this.wantedStatus = 'error';
    }
  },
  methods: {
    formatPrice,
    given(card) {
      return this.cartStore.giveQty(this.sellerUid, card.id);
    },
    set(card, q) {
      this.cartStore.setGive(this.sellerUid, card, q);
    },
  },
  template: /*html*/`
    <div class="trade-picker">
      <input v-model="search" type="search" class="trade-search" placeholder="Search your collection…" aria-label="Search your collection" autocomplete="off" />
      <p class="muted small">
        <template v-if="!cards.length">Your collection is empty: add the cards you own in <router-link to="/manage">your collection → Sets</router-link> to offer them.</template>
        <template v-else-if="wantedCount">♥ {{ wantedCount }} of your cards {{ wantedCount === 1 ? 'is' : 'are' }} on {{ sellerName }}’s “Looking for” lists (shown first).</template>
        <template v-else-if="wantedStatus === 'ready'">{{ sellerName }} has no “Looking for” cards that you own.</template>
      </p>
      <ul class="trade-options">
        <li v-for="card in shown" :key="card.id" class="trade-option" :class="{ wanted: card.wanted, picked: given(card) }">
          <img :src="card.image" :alt="card.name" loading="lazy" width="40" height="56" />
          <div class="trade-option-info">
            <strong>{{ card.name }}</strong>
            <span class="muted small">{{ card.id }} · {{ card.rarity }} · you own {{ card.owned }}<template v-if="card.price != null"> · market {{ formatPrice(card.price) }}</template></span>
            <span v-if="card.wanted" class="wanted-tag small">♥ {{ sellerName }} is looking for this</span>
          </div>
          <div class="qty-controls">
            <button type="button" class="qty-btn" :disabled="!given(card)" @click="set(card, given(card) - 1)" :aria-label="'Offer one less ' + card.name">−</button>
            <span class="qty-value">{{ given(card) }}</span>
            <button type="button" class="qty-btn add" :disabled="given(card) >= card.owned" @click="set(card, given(card) + 1)" :aria-label="'Offer one more ' + card.name">+</button>
          </div>
        </li>
      </ul>
      <p v-if="matches.length > shown.length" class="muted small">{{ matches.length - shown.length }} more: search to narrow down.</p>
      <p v-else-if="cards.length && !matches.length" class="muted small">No cards in your collection match.</p>
    </div>
  `,
};
