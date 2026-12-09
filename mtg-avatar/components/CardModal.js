import QtyStepper from 'components/QtyStepper.js';
import EditGroupPicker from 'components/EditGroupPicker.js';
import { collectionStore, displayStore } from 'store';
import {
  FINISH_LABELS, FINISH_MARKS, RARITY_LABELS, COLORS,
  formatPrice, priceOf, qtyLevel, manaSymbols,
} from 'data/cards.js';
import { entryKey, qtyIn, sortedGroups, NO_GROUP, NO_GROUP_NAME } from 'data/collection.js';

// Big image (with a flip button for double-faced cards) + details, prices and copies per finish.
// The owner gets −/+ per finish; visitors see what I own.
export default {
  components: { QtyStepper, EditGroupPicker },
  props: {
    card: Object, // null = closed
    editable: Boolean,
  },
  emits: ['close'],
  data() {
    return { collectionStore, displayStore, back: false, RARITY_LABELS };
  },
  computed: {
    counts() {
      return this.collectionStore.counts[this.card?.id] || {};
    },
    finishes() {
      return this.card.finishes.map(finish => ({
        finish,
        label: FINISH_LABELS[finish],
        mark: FINISH_MARKS[finish],
        price: priceOf(this.card, finish),
        q: this.counts[finish] || 0,
      }));
    },
    total() {
      return this.finishes.reduce((sum, item) => sum + item.q, 0);
    },
    colors() {
      return (this.card.colors || []).map(key => COLORS.find(color => color.key === key)).filter(Boolean);
    },
    mana() {
      return manaSymbols(this.card.mana);
    },
    // "Aang deck ×2 · No group ×1", per finish when I have foils too
    inGroups() {
      const groups = sortedGroups(this.collectionStore.data);
      if (!groups.length) return '';
      const parts = [];
      for (const { finish, mark } of this.finishes) {
        const entry = this.collectionStore.cards[entryKey(this.card.id, finish)];
        if (!entry) continue;
        for (const [name, n] of [...groups.map(group => [group.name, qtyIn(entry, group.id)]), [NO_GROUP_NAME, qtyIn(entry, NO_GROUP)]]) {
          if (n > 0) parts.push(`${name} ×${n}${mark ? ' ' + mark : ''}`);
        }
      }
      return parts.join(' · ');
    },
    groupName() {
      const id = this.displayStore.targetGroup;
      return id === NO_GROUP ? NO_GROUP_NAME : this.collectionStore.groups[id]?.name || '';
    },
    image() {
      return this.back && this.card.imageBack ? this.card.imageBack : this.card.image;
    },
    scryfallUrl() {
      return `https://scryfall.com/card/${this.card.set}/${encodeURIComponent(this.card.number)}`;
    },
  },
  watch: {
    card: {
      immediate: true,
      handler(card) {
        this.back = false;
        if (card) document.addEventListener('keydown', this.onKey);
        else document.removeEventListener('keydown', this.onKey);
      },
    },
  },
  unmounted() {
    document.removeEventListener('keydown', this.onKey);
  },
  methods: {
    formatPrice,
    qtyLevel,
    close() {
      this.$emit('close');
    },
    onKey(event) {
      if (event.key === 'Escape') this.close();
    },
    // copies the stepper shows: in the picked group, or all of them (automatic)
    stepQty(finish) {
      const group = this.displayStore.targetGroup;
      return group ? this.collectionStore.qtyInGroup(this.card.id, finish, group) : this.counts[finish] || 0;
    },
    change(finish, qty) {
      this.collectionStore.stepCopies(this.card, finish, qty - this.stepQty(finish), this.displayStore.targetGroup);
    },
  },
  template: /*html*/`
    <Teleport to="body">
    <div v-if="card" class="modal-backdrop" @click.self="close">
      <div class="modal" role="dialog" aria-modal="true" :aria-label="card.name">
        <button type="button" class="modal-close" @click="close" aria-label="Close">✕</button>
        <aside class="modal-side">
          <img class="modal-image" :src="image" :alt="card.name + (back ? ' (back face)' : '')" />
          <button v-if="card.imageBack" type="button" class="btn ghost small flip" @click="back = !back">↻ {{ back ? 'Front face' : 'Back face' }}</button>
        </aside>
        <div class="modal-body">
          <p class="eyebrow">{{ card.set.toUpperCase() }} · {{ card.setName }} · #{{ card.number }}</p>
          <h2>{{ card.name }}</h2>
          <p class="modal-tags">
            <span v-if="mana.length" class="mana-cost" :title="card.mana">
              <span v-for="(symbol, i) in mana" :key="i" class="mana-symbol" :class="'sym-' + symbol.replace('/', '')">{{ symbol }}</span>
            </span>
            <span class="tag rarity" :data-rarity="card.rarity">{{ card.rarity }} ({{ RARITY_LABELS[card.rarity] }})</span>
            <span v-if="card.treatment" class="tag">{{ card.treatment }}</span>
            <span v-for="color in colors" :key="color.key" class="tag color" :style="{ '--chip': color.hex }">{{ color.label }}</span>
          </p>
          <p class="type-line">{{ card.type }}</p>
          <p v-if="card.text" class="card-text">{{ card.text }}</p>

          <EditGroupPicker v-if="editable" />
          <table class="finish-table">
            <thead>
              <tr>
                <th>Finish</th><th class="num">Price</th>
                <th v-if="editable && displayStore.targetGroup" class="num">Owned</th>
                <th class="num">{{ !editable ? 'Owned' : displayStore.targetGroup ? 'In ' + groupName : 'Copies' }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in finishes" :key="item.finish" :class="'finish-' + item.finish">
                <td><span v-if="item.mark" aria-hidden="true">{{ item.mark }} </span>{{ item.label }}</td>
                <td class="num">{{ formatPrice(item.price) }}</td>
                <td v-if="editable && displayStore.targetGroup" class="num">{{ item.q || '—' }}</td>
                <td class="num">
                  <QtyStepper v-if="editable" :finish="item.finish" :qty="stepQty(item.finish)" :name="card.name" big @change="change(item.finish, $event)" />
                  <span v-else-if="item.q" class="owned-pill" :data-qty="qtyLevel(item.q)">×{{ item.q }}</span>
                  <span v-else class="muted">—</span>
                </td>
              </tr>
            </tbody>
          </table>
          <p v-if="inGroups && total" class="muted small modal-groups">In: {{ inGroups }}</p>
          <p class="small"><a :href="scryfallUrl" target="_blank" rel="noopener">See it on Scryfall ↗</a></p>
        </div>
      </div>
    </div>
    </Teleport>
  `,
};
