import { FINISH_LABELS, FINISH_MARKS, qtyLevel } from 'data/cards.js';

// −  2  +  for one finish of a card (card tiles and the card dialog).
export default {
  props: {
    finish: { type: String, default: 'nonfoil' },
    qty: { type: Number, default: 0 },
    name: { type: String, default: '' }, // card name, for the button labels
    big: Boolean,
  },
  emits: ['change'], // (newQty)
  computed: {
    label() {
      return FINISH_LABELS[this.finish];
    },
    mark() {
      return FINISH_MARKS[this.finish];
    },
    level() {
      return qtyLevel(this.qty);
    },
  },
  template: /*html*/`
    <div class="qty-stepper" :class="['finish-' + finish, { big }]">
      <span v-if="!big" class="qty-finish" :title="label"><span v-if="mark" aria-hidden="true">{{ mark }} </span>{{ mark ? label : 'Reg.' }}</span>
      <button type="button" class="qty-btn" :disabled="!qty" @click="$emit('change', qty - 1)" :aria-label="'Remove one ' + label.toLowerCase() + ' ' + name">−</button>
      <span class="qty-value" :class="{ big }" :data-qty="big ? level : null" aria-live="polite">{{ qty }}</span>
      <button type="button" class="qty-btn add" @click="$emit('change', qty + 1)" :aria-label="'Add one ' + label.toLowerCase() + ' ' + name">+</button>
    </div>
  `,
};
