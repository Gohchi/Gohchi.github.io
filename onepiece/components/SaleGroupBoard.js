import { saleStore } from 'store';
import { listingTag, GROUP_NAME_MAX } from 'data/sale.js';
import { formatPrice } from 'data/cards.js';

const UNGROUPED = ''; // listings without a group (item.group === '')
const NEW = '__new__'; // the "+ New group…" option
const SIDES = ['left', 'right'];
const OTHER = { left: 'right', right: 'left' };

// Sale/Trade page, owner only: two groups side by side to move listings between them.
// Select cards and press → / ← (any device; stacked with ↓ / ↑ on phones), or drag a card
// (or the selection it belongs to) onto the other side (desktop). One save per move
// (saleStore.updateMany).
export default {
  props: {
    cards: { type: Array, required: true }, // every listing of mine (data/sale.js fromItem)
    groups: { type: Array, required: true }, // sortedGroups + count
    startGroup: { type: String, default: '' }, // the group open on the page: on the right
  },
  emits: ['open', 'close'],
  data() {
    const first = this.groups[0]?.id || NEW;
    const right = this.groups.some(group => group.id === this.startGroup) ? this.startGroup : first;
    return {
      sides: { left: UNGROUPED, right },
      picked: { left: [], right: [] },
      search: { left: '', right: '' },
      naming: { left: right === NEW ? '' : null, right: right === NEW ? '' : null }, // null = not naming
      dragging: null, // { from, ids }
      dropOn: '',
      notice: '',
      nameMax: GROUP_NAME_MAX,
      newOption: NEW,
      sideList: SIDES,
    };
  },
  computed: {
    // [{ value, label }] for one side: Ungrouped, my groups (not the other side's), + New group…
    options() {
      const ungrouped = this.cards.filter(card => !card.groupId).length;
      const all = [
        { value: UNGROUPED, label: `Ungrouped (${ungrouped})` },
        ...this.groups.map(group => ({ value: group.id, label: `${group.name} (${group.count})` })),
      ];
      return Object.fromEntries(SIDES.map(side => [
        side,
        [...all.filter(option => option.value !== this.sides[OTHER[side]]), { value: NEW, label: '+ New group…' }],
      ]));
    },
    // the cards on each side (after its quick search)
    paneCards() {
      return Object.fromEntries(SIDES.map(side => {
        const group = this.sides[side];
        const terms = this.search[side].trim().toLowerCase();
        const cards = group === NEW ? [] : this.cards.filter(card => (card.groupId || UNGROUPED) === group);
        const shown = terms
          ? cards.filter(card => `${card.name} ${card.code} ${card.id}`.toLowerCase().includes(terms))
          : cards;
        return [side, shown.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))];
      }));
    },
    ready() {
      return SIDES.every(side => this.sides[side] !== NEW);
    },
  },
  watch: {
    // a group deleted elsewhere: back to Ungrouped (or the first group)
    groups(list) {
      for (const side of SIDES) {
        const value = this.sides[side];
        if (value === UNGROUPED || value === NEW || list.some(group => group.id === value)) continue;
        this.pick(side, list.find(group => group.id !== this.sides[OTHER[side]])?.id ?? UNGROUPED);
      }
    },
    // the listings that left a side (moved, unlisted) are no longer selected there
    paneCards(panes) {
      for (const side of SIDES) {
        const ids = new Set(panes[side].map(card => card.id));
        if (this.picked[side].some(id => !ids.has(id))) this.picked[side] = this.picked[side].filter(id => ids.has(id));
      }
    },
  },
  methods: {
    tag(card) {
      return listingTag(card.ask, card, formatPrice);
    },
    groupName(value) {
      if (value === UNGROUPED) return 'Ungrouped';
      return this.groups.find(group => group.id === value)?.name || 'the group';
    },
    pick(side, value) {
      this.sides = { ...this.sides, [side]: value };
      this.picked[side] = [];
      this.search[side] = '';
      this.naming[side] = value === NEW ? '' : null;
      if (value === NEW) this.$nextTick(() => this.$refs['name-' + side]?.[0]?.focus());
    },
    createGroup(side) {
      const name = String(this.naming[side] ?? '').trim();
      if (!name) return;
      const id = saleStore.addGroup(name);
      this.naming[side] = null;
      this.sides = { ...this.sides, [side]: id };
    },
    cancelNaming(side) {
      const fallback = side === 'left' ? UNGROUPED : this.groups.find(group => group.id !== this.sides.left)?.id;
      this.pick(side, fallback ?? (this.sides.left === UNGROUPED ? NEW : UNGROUPED));
    },
    toggle(side, id) {
      const list = this.picked[side];
      this.picked[side] = list.includes(id) ? list.filter(item => item !== id) : [...list, id];
    },
    allPicked(side) {
      const cards = this.paneCards[side];
      return cards.length > 0 && cards.every(card => this.picked[side].includes(card.id));
    },
    toggleAll(side) {
      this.picked[side] = this.allPicked(side) ? [] : this.paneCards[side].map(card => card.id);
    },
    // move ids from one side to the other; they stay selected on their new side
    move(from, ids = this.picked[from]) {
      const to = OTHER[from];
      if (!ids.length || !this.ready) return;
      const target = this.sides[to];
      const moved = saleStore.updateMany(ids, { group: target });
      if (!moved) return;
      this.picked[from] = this.picked[from].filter(id => !ids.includes(id));
      this.picked[to] = [...new Set([...this.picked[to], ...ids])];
      this.say(`${moved} ${moved === 1 ? 'card' : 'cards'} moved to ${this.groupName(target)}.`);
    },
    swap() {
      this.sides = { left: this.sides.right, right: this.sides.left };
      this.picked = { left: this.picked.right, right: this.picked.left };
      this.search = { left: this.search.right, right: this.search.left };
      this.naming = { left: this.naming.right, right: this.naming.left };
    },
    say(text) {
      this.notice = text;
      clearTimeout(this.noticeTimer);
      this.noticeTimer = setTimeout(() => { this.notice = ''; }, 4000);
    },
    // --- drag and drop (desktop): a card, or the whole selection it belongs to ---
    onDragStart(event, side, card) {
      const ids = this.picked[side].includes(card.id) ? [...this.picked[side]] : [card.id];
      this.dragging = { from: side, ids };
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', ids.join(','));
    },
    onDragEnd() {
      this.dragging = null;
      this.dropOn = '';
    },
    onDragOver(event, side) {
      if (!this.dragging || this.dragging.from === side || !this.ready) return;
      event.preventDefault();
      this.dropOn = side;
    },
    onDragLeave(event, side) {
      if (this.dropOn === side && !event.currentTarget.contains(event.relatedTarget)) this.dropOn = '';
    },
    onDrop(event, side) {
      event.preventDefault();
      const drag = this.dragging;
      this.onDragEnd();
      if (!drag || drag.from === side) return;
      this.move(drag.from, drag.ids);
    },
  },
  template: /*html*/`
    <section class="group-board" aria-label="Move cards between groups">
      <header class="group-board-head">
        <div>
          <h2>Move cards between groups</h2>
          <p class="muted small">Select cards and use the arrows, or drag them to the other side.</p>
        </div>
        <button type="button" class="btn small" @click="$emit('close')">Done</button>
      </header>
      <p v-if="notice" class="banner ok small" role="status">{{ notice }}</p>

      <div class="group-board-grid">
        <section
          v-for="side in sideList" :key="side"
          class="board-pane"
          :class="['pane-' + side, { drop: dropOn === side }]"
          @dragover="onDragOver($event, side)"
          @dragleave="onDragLeave($event, side)"
          @drop="onDrop($event, side)"
        >
          <div class="board-pane-head">
            <select :value="sides[side]" :aria-label="(side === 'left' ? 'Left' : 'Right') + ' group'" @change="pick(side, $event.target.value)">
              <option v-for="option in options[side]" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
            <div v-if="naming[side] !== null" class="board-new-group">
              <input
                :ref="'name-' + side"
                v-model="naming[side]"
                type="text"
                :maxlength="nameMax"
                placeholder="New group name"
                aria-label="New group name"
                @keydown.enter.prevent="createGroup(side)"
                @keydown.esc.stop.prevent="cancelNaming(side)"
              />
              <button type="button" class="btn small" :disabled="!String(naming[side]).trim()" @click="createGroup(side)">Create</button>
              <button type="button" class="btn ghost small" @click="cancelNaming(side)">Cancel</button>
            </div>
            <template v-else>
              <input v-model="search[side]" type="search" class="board-search" placeholder="Filter by name or number" aria-label="Filter this side" />
              <div class="board-pane-tools small">
                <label class="pick-check">
                  <input type="checkbox" :checked="allPicked(side)" :disabled="!paneCards[side].length" @change="toggleAll(side)" />
                  Select all ({{ paneCards[side].length }})
                </label>
                <span v-if="picked[side].length" class="muted">{{ picked[side].length }} selected</span>
              </div>
            </template>
          </div>

          <div v-if="naming[side] === null" class="board-cards">
            <div
              v-for="card in paneCards[side]" :key="card.id"
              class="board-card"
              :class="{ picked: picked[side].includes(card.id), dragging: dragging && dragging.ids.includes(card.id) }"
              draggable="true"
              @dragstart="onDragStart($event, side, card)"
              @dragend="onDragEnd"
            >
              <button
                type="button" class="board-card-image"
                :aria-pressed="picked[side].includes(card.id)"
                :aria-label="'Select ' + card.name + ' ' + card.id"
                @click="toggle(side, card.id)"
                @dblclick="$emit('open', card)"
              >
                <img :src="card.image" :alt="card.name" loading="lazy" decoding="async" width="300" height="419" draggable="false" />
                <span class="qty-badge" data-qty="1">×{{ card.forSale }}</span>
              </button>
              <button type="button" class="board-card-info" :aria-label="'Open ' + card.name" title="Open" @click="$emit('open', card)">ⓘ</button>
              <span class="board-card-name" :title="card.name">{{ card.name }}</span>
              <span class="board-card-tag muted">{{ tag(card) }}</span>
            </div>
            <p v-if="!paneCards[side].length" class="muted small board-empty">
              {{ search[side] ? 'No cards match.' : 'No cards here. Drag cards here or use the buttons.' }}
            </p>
          </div>
        </section>

        <div class="board-actions">
          <button type="button" class="btn small" :disabled="!picked.left.length || !ready" @click="move('left')">
            <span class="arrow-wide">→</span><span class="arrow-narrow">↓</span> Move {{ picked.left.length || '' }}
          </button>
          <button type="button" class="btn small" :disabled="!picked.right.length || !ready" @click="move('right')">
            <span class="arrow-wide">←</span><span class="arrow-narrow">↑</span> Move {{ picked.right.length || '' }}
          </button>
          <button type="button" class="btn ghost small" @click="swap" title="Swap the two sides">⇄ Swap</button>
        </div>
      </div>
    </section>
  `,
};
