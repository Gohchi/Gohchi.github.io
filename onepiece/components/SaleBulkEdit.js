import { saleStore } from 'store';
import { MODES, CONDITIONS, sortedGroups } from 'data/sale.js';

// Bulk edit of my listings (Sale page, "Select" mode): the selected cards change to
// Sell / Trade / Both, move to a sale group, change condition, or stop being listed.
export default {
  props: {
    selected: { type: Array, required: true }, // card ids
    shownIds: { type: Array, required: true }, // every card that matches the filters
  },
  emits: ['update:selected', 'close'],
  data() {
    return { modes: MODES, conditions: CONDITIONS, group: '', cond: '', confirmRemove: false, notice: '' };
  },
  computed: {
    groups() {
      return sortedGroups(saleStore.data);
    },
    allSelected() {
      return this.shownIds.length > 0 && this.shownIds.every(id => this.selected.includes(id));
    },
    // modes of the selection, to show the one they all share
    currentMode() {
      const modes = new Set(this.selected.map(id => saleStore.item(id)?.mode || 'sale'));
      return modes.size === 1 ? [...modes][0] : '';
    },
    losesPrice() {
      return this.selected.some(id => saleStore.item(id)?.price != null);
    },
  },
  watch: {
    selected() {
      this.confirmRemove = false;
    },
  },
  unmounted() {
    clearTimeout(this.timer);
  },
  methods: {
    toggleAll() {
      this.$emit('update:selected', this.allSelected ? [] : [...this.shownIds]);
    },
    say(text) {
      this.notice = text;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => { this.notice = ''; }, 4000);
    },
    count(n) {
      return `${n} ${n === 1 ? 'card' : 'cards'}`;
    },
    setMode(mode) {
      const n = saleStore.updateMany(this.selected, { mode });
      const label = MODES.find(item => item.key === mode)?.label || mode;
      this.say(n ? `${this.count(n)} changed to ${label}.` : `Already ${label}.`);
    },
    moveTo() {
      const n = saleStore.updateMany(this.selected, { group: this.group === 'none' ? '' : this.group });
      this.say(n ? `${this.count(n)} moved.` : 'Nothing to move.');
      this.group = '';
    },
    setCond() {
      const n = saleStore.updateMany(this.selected, { cond: this.cond });
      this.say(n ? `${this.count(n)} changed to ${this.cond}.` : 'Nothing changed.');
      this.cond = '';
    },
    remove() {
      const n = saleStore.unlistMany(this.selected);
      this.$emit('update:selected', []);
      this.say(`${this.count(n)} no longer listed (still in your collection).`);
    },
  },
  template: /*html*/`
    <div class="bulk-bar" role="region" aria-label="Edit the selected cards">
      <div class="bulk-row">
        <label class="move-all small">
          <input type="checkbox" :checked="allSelected" @change="toggleAll" /> Select all ({{ shownIds.length }})
        </label>
        <span class="small"><strong>{{ selected.length }}</strong> selected</span>
        <button type="button" class="btn ghost small bulk-done" @click="$emit('close')">Done</button>
      </div>

      <div v-if="selected.length" class="bulk-row">
        <div class="segmented" role="group" aria-label="Sell or trade">
          <button
            v-for="mode in modes" :key="mode.key"
            type="button"
            :class="{ on: currentMode === mode.key }"
            :aria-pressed="currentMode === mode.key"
            @click="setMode(mode.key)"
          >{{ mode.label }}</button>
        </div>
        <select v-model="group" aria-label="Move to group" @change="group && moveTo()">
          <option value="" disabled>Move to group…</option>
          <option value="none">No group</option>
          <option v-for="item in groups" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
        <select v-model="cond" aria-label="Condition" @change="cond && setCond()">
          <option value="" disabled>Condition…</option>
          <option v-for="item in conditions" :key="item.key" :value="item.key">{{ item.key }} · {{ item.label }}</option>
        </select>
        <button v-if="!confirmRemove" type="button" class="btn ghost small" @click="confirmRemove = true">Stop listing</button>
        <template v-else>
          <button type="button" class="btn small danger" @click="remove">Stop listing {{ count(selected.length) }}</button>
          <button type="button" class="btn ghost small" @click="confirmRemove = false">Cancel</button>
        </template>
      </div>
      <p v-if="selected.length && losesPrice" class="muted small bulk-hint">“Trade” removes the price of the cards that have one.</p>
      <p v-if="notice" class="ok small" role="status">{{ notice }}</p>
    </div>
  `,
};
