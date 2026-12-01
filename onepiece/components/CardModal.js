import { getSourceCards } from 'data/optcg-api.js';
import { fromApi, colorList, COLOR_HEX, formatPrice } from 'data/cards.js';

// Big image + details. The collection doc only keeps a few fields, so the full card
// (text, cost, power…) is looked up in its set from the API (cached).
export default {
  props: {
    card: Object, // null = closed
    qty: { type: Number, default: 0 },
    editable: Boolean,
  },
  emits: ['close', 'change'],
  data() {
    return { full: null, loadingDetails: false };
  },
  computed: {
    details() {
      return { ...this.card, ...(this.full || {}) };
    },
    colors() {
      return colorList(this.details.color).map(name => ({ name, hex: COLOR_HEX[name] }));
    },
    stats() {
      const d = this.details;
      return [
        ['Type', d.type],
        ['Cost', d.cost],
        ['Life', d.life],
        ['Power', d.power],
        ['Counter', d.counter],
        ['Attribute', d.attribute],
        ['Market', d.price != null ? formatPrice(d.price) : null],
      ].filter(([, value]) => value != null && value !== '');
    },
  },
  watch: {
    card: {
      immediate: true,
      async handler(card) {
        this.full = null;
        if (!card) return;
        document.addEventListener('keydown', this.onKey);
        if (card.text != null || !card.setId) return;
        this.loadingDetails = true;
        try {
          const list = await getSourceCards(card.setId);
          const match = list.find(item => (item.card_image_id || item.card_set_id) === card.id);
          if (match && this.card?.id === card.id) this.full = fromApi(match);
        } catch {
          // offline: show what the collection doc has
        } finally {
          this.loadingDetails = false;
        }
      },
    },
  },
  unmounted() {
    document.removeEventListener('keydown', this.onKey);
  },
  methods: {
    close() {
      document.removeEventListener('keydown', this.onKey);
      this.$emit('close');
    },
    onKey(event) {
      if (event.key === 'Escape') this.close();
    },
  },
  template: /*html*/`
    <div v-if="card" class="modal-backdrop" @click.self="close">
      <div class="modal" role="dialog" aria-modal="true" :aria-label="details.name">
        <button type="button" class="modal-close" @click="close" aria-label="Close">✕</button>
        <img class="modal-image" :src="details.image" :alt="details.name" />
        <div class="modal-body">
          <p class="eyebrow">{{ details.setId }} · {{ details.setName }}</p>
          <h2>{{ details.name }}</h2>
          <p class="modal-tags">
            <span class="tag">{{ details.id }}</span>
            <span class="tag rarity" :data-rarity="details.rarity">{{ details.rarity }}</span>
            <span v-for="color in colors" :key="color.name" class="tag color" :style="{ '--chip': color.hex }">{{ color.name }}</span>
          </p>
          <dl class="stats">
            <template v-for="[label, value] in stats" :key="label">
              <dt>{{ label }}</dt><dd>{{ value }}</dd>
            </template>
          </dl>
          <p v-if="details.subTypes" class="subtypes">{{ details.subTypes }}</p>
          <p v-if="details.text" class="card-text">{{ details.text }}</p>
          <p v-else-if="loadingDetails" class="muted small">Loading card text…</p>

          <div class="modal-qty">
            <template v-if="editable">
              <button type="button" class="qty-btn" :disabled="!qty" @click="$emit('change', details, qty - 1)" aria-label="Remove one">−</button>
              <span class="qty-value big">{{ qty }}</span>
              <button type="button" class="qty-btn add" @click="$emit('change', details, qty + 1)" aria-label="Add one">+</button>
              <span class="muted small">in collection</span>
            </template>
            <span v-else-if="qty" class="owned-pill">Owned ×{{ qty }}</span>
          </div>
        </div>
      </div>
    </div>
  `,
};
