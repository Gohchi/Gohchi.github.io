import { displayStore } from 'store';
import { qtyLevel, QTY_LEVELS, frameClass, cardBack } from 'data/cards.js';

// One card in a grid. View mode: image + qty badge. Editable: also -/+ controls,
// and cards you don't own yet are dimmed.
//
// Copies show as a colored badge (×1…×3, ×4+ share a color) or, with the "Stack" view
// (displayStore.qtyView), as the card piled diagonally once per copy (up to 4).
export default {
  props: {
    card: { type: Object, required: true },
    qty: { type: Number, default: 0 },
    editable: Boolean,
    priceTag: String, // e.g. "$4.00" when the card is for sale
    demand: { type: Number, default: 0 }, // collectors looking for it
    wanted: Boolean, // it's on one of my "looking for" lists
    caption: String, // extra line under the name (e.g. "3 sellers")
  },
  emits: ['open', 'change'],
  methods: { cardBack },
  data() {
    return { displayStore };
  },
  computed: {
    level() {
      return qtyLevel(this.qty);
    },
    frame() {
      return frameClass(this.card.frameType);
    },
    stacked() {
      return this.displayStore.qtyView === 'stack';
    },
    // copies drawn behind the card
    layers() {
      return this.stacked ? Math.max(0, this.level - 1) : 0;
    },
    label() {
      return `Open ${this.card.name} ${this.card.code}${this.qty > 0 ? `, ${this.qty} ${this.qty === 1 ? 'copy' : 'copies'}` : ''}`;
    },
  },
  template: /*html*/`
    <article class="card-tile" :class="['frame--' + frame, { missing: editable && !qty, owned: qty > 0, stacked }]">
      <div class="card-stack" :style="{ '--max-layers': ${QTY_LEVELS - 1} }">
        <img
          v-for="n in layers" :key="n"
          class="stack-layer"
          :style="{ '--i': layers - n + 1 }"
          :src="card.image" alt="" aria-hidden="true" loading="lazy" decoding="async" width="168" height="246" @error="cardBack"
        />
        <button type="button" class="card-image" @click="$emit('open', card)" :aria-label="label">
          <img :src="card.image" :alt="card.name" loading="lazy" decoding="async" width="168" height="246" @error="cardBack" />
          <span v-if="qty > 0 && !stacked" class="qty-badge" :data-qty="level">×{{ qty }}</span>
          <span v-if="card.rarityCode" class="rarity-badge" :data-rarity="card.rarityCode" :title="card.rarity">{{ card.rarityCode }}</span>
          <span v-if="priceTag" class="price-tag">{{ priceTag }}</span>
          <span v-if="demand > 0" class="demand-badge" :title="demand + (demand === 1 ? ' collector is' : ' collectors are') + ' looking for this'">♥ {{ demand }}</span>
          <span v-if="wanted" class="wanted-badge" title="On your “looking for” list">★</span>
        </button>
      </div>
      <div class="card-meta">
        <span class="card-name" :title="card.name">{{ card.name }}</span>
        <span class="card-code">{{ card.code }}</span>
        <span v-if="caption" class="card-caption">{{ caption }}</span>
      </div>
      <div v-if="editable" class="qty-controls">
        <button type="button" class="qty-btn" :disabled="!qty" @click="$emit('change', card, qty - 1)" :aria-label="'Remove one ' + card.name">−</button>
        <span class="qty-value" aria-live="polite">{{ qty }}</span>
        <button type="button" class="qty-btn add" @click="$emit('change', card, qty + 1)" :aria-label="'Add one ' + card.name">+</button>
      </div>
    </article>
  `,
};
