import { CONDITIONS, NOTE_MAX } from 'data/sale.js';
import { formatPrice } from 'data/cards.js';

// Owner form to list a card for sale (or update / remove the listing).
export default {
  props: {
    item: Object, // current listing or null
    owned: { type: Number, default: 0 }, // copies in the collection (just a hint)
    market: [Number, String], // market price (hint)
    busy: Boolean, // card details still loading: don't save a half snapshot
  },
  emits: ['save', 'remove'],
  data() {
    return { conditions: CONDITIONS, noteMax: NOTE_MAX, form: this.initial() };
  },
  computed: {
    dirty() {
      return JSON.stringify(this.form) !== JSON.stringify(this.initial());
    },
    valid() {
      return Number(this.form.q) >= 1 && (this.form.price === '' || Number(this.form.price) >= 0);
    },
    marketLabel() {
      return this.market != null && this.market !== '' ? formatPrice(this.market) : '';
    },
  },
  watch: {
    item() {
      this.form = this.initial();
    },
  },
  methods: {
    initial() {
      const item = this.item;
      return {
        q: item?.q ?? 1,
        price: item?.price ?? '',
        cond: item?.cond ?? 'NM',
        note: item?.note ?? '',
      };
    },
    save() {
      if (!this.valid) return;
      this.$emit('save', { ...this.form });
    },
  },
  template: /*html*/`
    <form class="sale-form" @submit.prevent="save">
      <p class="sale-form-title">
        <strong>{{ item ? 'Listed for sale' : 'Sell this card' }}</strong>
        <span v-if="owned" class="muted small">· you own {{ owned }}</span>
      </p>
      <div class="sale-grid">
        <label>
          <span>Copies</span>
          <input v-model="form.q" type="number" min="1" max="999" step="1" required />
        </label>
        <label>
          <span>Price $</span>
          <input v-model="form.price" type="number" min="0" step="0.01" inputmode="decimal" :placeholder="marketLabel ? 'market ' + marketLabel : 'ask me'" />
        </label>
        <label>
          <span>Condition</span>
          <select v-model="form.cond">
            <option v-for="cond in conditions" :key="cond.key" :value="cond.key">{{ cond.label }}</option>
          </select>
        </label>
        <label class="full">
          <span>Note <span class="muted">(optional)</span></span>
          <input v-model="form.note" type="text" :maxlength="noteMax" placeholder="e.g. Japanese print, sleeved since opening" />
        </label>
      </div>
      <div class="sale-actions">
        <button type="submit" class="btn small" :disabled="busy || !valid || (item && !dirty)">
          {{ busy ? 'Loading card…' : item ? 'Update listing' : 'List for sale' }}
        </button>
        <button v-if="item" type="button" class="btn ghost small" @click="$emit('remove')">Remove from sale</button>
      </div>
    </form>
  `,
};
