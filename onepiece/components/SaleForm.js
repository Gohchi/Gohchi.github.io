import { CONDITIONS, MODES, NOTE_MAX, GROUP_NAME_MAX, forMoney } from 'data/sale.js';
import { formatPrice } from 'data/cards.js';

// Owner form to list a card for sale and/or trade (or update / remove the listing).
// Emits save({ q, mode, price, cond, note, group, newGroup }): group 'new' = create `newGroup` first.
export default {
  props: {
    item: Object, // current listing or null
    owned: { type: Number, default: 0 }, // copies in the collection (just a hint)
    market: [Number, String], // market price (hint)
    busy: Boolean, // card details still loading: don't save a half snapshot
    groups: { type: Array, default: () => [] }, // [{ id, name }] my sale groups
  },
  emits: ['save', 'remove'],
  data() {
    return {
      conditions: CONDITIONS,
      modes: MODES,
      noteMax: NOTE_MAX,
      groupMax: GROUP_NAME_MAX,
      form: this.initial(),
    };
  },
  computed: {
    dirty() {
      return JSON.stringify(this.form) !== JSON.stringify(this.initial());
    },
    money() {
      return forMoney(this.form.mode);
    },
    valid() {
      return Number(this.form.q) >= 1 && (!this.money || this.form.price === '' || Number(this.form.price) >= 0);
    },
    marketLabel() {
      return this.market != null && this.market !== '' ? formatPrice(this.market) : '';
    },
    saveLabel() {
      if (this.busy) return 'Loading card…';
      if (this.item) return 'Update listing';
      return this.form.mode === 'trade' ? 'List for trade' : this.form.mode === 'both' ? 'List for sale & trade' : 'List for sale';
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
        mode: item?.mode ?? 'sale',
        price: item?.price ?? '',
        cond: item?.cond ?? 'NM',
        note: item?.note ?? '',
        group: item?.group ?? '',
        newGroup: '',
      };
    },
    save() {
      if (!this.valid) return;
      this.$emit('save', { ...this.form, price: this.money ? this.form.price : '' });
    },
  },
  template: /*html*/`
    <form class="sale-form" @submit.prevent="save">
      <p class="sale-form-title">
        <strong>{{ item ? 'Listed' : 'List this card' }}</strong>
        <span v-if="owned" class="muted small">· you own {{ owned }}</span>
      </p>
      <div class="segmented mode-switch" role="group" aria-label="Sale or trade">
        <button
          v-for="mode in modes" :key="mode.key"
          type="button"
          :class="{ on: form.mode === mode.key }"
          :aria-pressed="form.mode === mode.key"
          @click="form.mode = mode.key"
        >{{ mode.label }}</button>
      </div>
      <div class="sale-grid">
        <label>
          <span>Copies</span>
          <input v-model="form.q" type="number" min="1" max="999" step="1" required />
        </label>
        <label v-if="money">
          <span>Price $</span>
          <input v-model="form.price" type="number" min="0" step="0.01" inputmode="decimal" :placeholder="marketLabel ? 'market ' + marketLabel : 'ask me'" />
        </label>
        <label>
          <span>Condition</span>
          <select v-model="form.cond">
            <option v-for="cond in conditions" :key="cond.key" :value="cond.key">{{ cond.label }}</option>
          </select>
        </label>
        <label :class="{ full: form.group === 'new' }">
          <span>Group <span class="muted">(optional)</span></span>
          <select v-model="form.group">
            <option value="">No group</option>
            <option v-for="group in groups" :key="group.id" :value="group.id">{{ group.name }}</option>
            <option value="new">+ New group…</option>
          </select>
        </label>
        <label v-if="form.group === 'new'" class="full">
          <span>New group name</span>
          <input v-model="form.newGroup" type="text" :maxlength="groupMax" placeholder="e.g. Binder A, Leaders" />
        </label>
        <label class="full">
          <span>Note <span class="muted">(optional)</span></span>
          <input v-model="form.note" type="text" :maxlength="noteMax" :placeholder="form.mode === 'sale' ? 'e.g. Japanese print, sleeved since opening' : 'e.g. Japanese print · want Zoro leaders in exchange'" />
        </label>
      </div>
      <div class="sale-actions">
        <button type="submit" class="btn small" :disabled="busy || !valid || (item && !dirty)">{{ saveLabel }}</button>
        <button v-if="item" type="button" class="btn ghost small" @click="$emit('remove')">Remove listing</button>
      </div>
    </form>
  `,
};
