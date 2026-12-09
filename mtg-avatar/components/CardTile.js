import QtyStepper from 'components/QtyStepper.js';
import { displayStore, collectionStore } from 'store';
import { qtyLevel, QTY_LEVELS, RARITY_LABELS, FINISH_MARKS } from 'data/cards.js';

// One card in a grid: image, badges for the copies of each finish (×2 regular, ✦1 foil)
// or, with the "Stack" view, the card piled once per copy (up to 5).
// editable: −/+ for every finish the printing comes in (copies in the group picked for −/+,
// displayStore.targetGroup, or all of them); cards I don't own are dimmed.
export default {
  components: { QtyStepper },
  props: {
    card: { type: Object, required: true },
    counts: { type: Object, default: () => ({}) }, // { nonfoil, foil, etched }
    editable: Boolean,
    dimMissing: Boolean,
  },
  emits: ['open', 'step'], // step: (card, finish, delta): −1 / +1 in displayStore.targetGroup
  data() {
    return { displayStore, collectionStore };
  },
  computed: {
    total() {
      return (this.counts.nonfoil || 0) + (this.counts.foil || 0) + (this.counts.etched || 0);
    },
    stacked() {
      return this.displayStore.qtyView === 'stack';
    },
    layers() {
      return this.stacked ? Math.max(0, qtyLevel(this.total) - 1) : 0;
    },
    // badges: one per finish I own
    badges() {
      return this.card.finishes
        .map(finish => ({ finish, q: this.counts[finish] || 0, mark: FINISH_MARKS[finish] || '×' }))
        .filter(badge => badge.q > 0);
    },
    rarity() {
      return RARITY_LABELS[this.card.rarity] || '';
    },
    label() {
      return `Open ${this.card.name} ${this.card.set.toUpperCase()} ${this.card.number}${this.total ? `, ${this.total} ${this.total === 1 ? 'copy' : 'copies'}` : ''}`;
    },
  },
  methods: {
    qtyLevel,
    stepQty(finish) {
      const group = this.displayStore.targetGroup;
      return group ? this.collectionStore.qtyInGroup(this.card.id, finish, group) : this.counts[finish] || 0;
    },
  },
  template: /*html*/`
    <article class="card-tile" :class="{ missing: (editable || dimMissing) && !total, owned: total > 0, stacked }">
      <div class="card-stack" :style="{ '--max-layers': ${QTY_LEVELS - 1} }">
        <img
          v-for="n in layers" :key="n"
          class="stack-layer"
          :style="{ '--i': layers - n + 1 }"
          :src="card.image" alt="" aria-hidden="true" loading="lazy" decoding="async" width="488" height="680"
        />
        <button type="button" class="card-image" @click="$emit('open', card)" :aria-label="label">
          <img :src="card.image" :alt="card.name" loading="lazy" decoding="async" width="488" height="680" />
          <span v-if="badges.length && !stacked" class="qty-badges">
            <span
              v-for="badge in badges" :key="badge.finish"
              class="qty-badge" :class="'finish-' + badge.finish"
              :data-qty="badge.finish === 'nonfoil' ? qtyLevel(badge.q) : null"
            >{{ badge.mark }}{{ badge.q }}</span>
          </span>
          <span v-else-if="stacked && (counts.foil || counts.etched)" class="qty-badges">
            <span class="qty-badge finish-foil">✦</span>
          </span>
          <span v-if="rarity" class="rarity-badge" :data-rarity="card.rarity">{{ rarity }}</span>
        </button>
      </div>
      <div class="card-meta">
        <span class="card-name" :title="card.name">{{ card.name }}</span>
        <span class="card-code">
          {{ card.set.toUpperCase() }} {{ card.number }}<template v-if="card.treatment"> · {{ card.treatment }}</template>
        </span>
      </div>
      <div v-if="editable" class="tile-steppers">
        <QtyStepper
          v-for="finish in card.finishes" :key="finish"
          :finish="finish"
          :qty="stepQty(finish)"
          :name="card.name"
          @change="$emit('step', card, finish, $event - stepQty(finish))"
        />
      </div>
    </article>
  `,
};
