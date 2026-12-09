import { collectionStore, cardsStore } from 'store';
import { NO_GROUP, NO_GROUP_NAME, GROUP_NAME_MAX, groupEntries, sortedGroups, splitKey } from 'data/collection.js';
import { FINISH_LABELS, FINISH_MARKS, qtyLevel, COLORS, TYPES, RARITIES, emptyFilters, filterCards } from 'data/cards.js';
import { deckGroups, deckLabel } from 'data/jumpstart.js';

const NEW = '__new__'; // the "+ New group…" option
const SIDES = ['left', 'right'];
const OTHER = { left: 'right', right: 'left' };
const MORE_KEYS = ['color', 'type', 'rarity', 'set']; // the filters of the "More filters" panel

// Groups page, owner only: two groups side by side to move copies between them (like the
// One Piece sale board). Regular and foil copies of a card are separate items. Move all the
// copies, 1, or a typed number; with a Jumpstart pack picked on a side, "As in the pack" moves
// as many as the pack has (6× Island…). Select + arrows (any device) or drag (desktop).
export default {
  props: {
    startGroup: { type: String, default: '' }, // the group open on the page: on the right
  },
  emits: ['open', 'close'],
  data() {
    const groups = sortedGroups(collectionStore.data);
    const right = groups.some(group => group.id === this.startGroup) ? this.startGroup : groups[0]?.id || NEW;
    return {
      collectionStore,
      cardsStore,
      sides: { left: right === NO_GROUP ? groups[0]?.id || NEW : NO_GROUP, right },
      picked: { left: [], right: [] }, // entry keys
      search: { left: '', right: '' },
      pack: { left: '', right: '' }, // Jumpstart / Beginner Box deck id: only its cards
      filters: { left: emptyFilters(), right: emptyFilters() }, // "More filters": color, type, rarity, set
      more: { left: false, right: false }, // the More filters panel is open
      colors: COLORS,
      types: TYPES,
      rarities: RARITIES,
      naming: { left: null, right: right === NEW ? '' : null }, // null = not naming
      amount: 'all', // 'all' | 'one' | 'pack' | 'count'
      count: 2,
      dragging: null, // { from, keys }
      dropOn: '',
      ask: null, // { from, key, name, max, n }: "move how many?" after dropping one card
      notice: '',
      nameMax: GROUP_NAME_MAX,
      sideList: SIDES,
    };
  },
  computed: {
    groups() {
      const copies = id => groupEntries(this.collectionStore.cards, id).reduce((sum, item) => sum + item.n, 0);
      return [
        { id: NO_GROUP, name: NO_GROUP_NAME, copies: copies(NO_GROUP) },
        ...sortedGroups(this.collectionStore.data).map(group => ({ ...group, copies: copies(group.id) })),
      ];
    },
    // [{ value, label }] for one side: No group, my groups (not the other side's), + New group…
    options() {
      return Object.fromEntries(SIDES.map(side => [side, [
        ...this.groups
          .filter(group => group.id !== this.sides[OTHER[side]])
          .map(group => ({ value: group.id, label: `${group.name} (${group.copies})` })),
        { value: NEW, label: '+ New group…' },
      ]]));
    },
    packGroups() {
      return deckGroups(this.cardsStore.decks);
    },
    // how many "More filters" are set on each side (for the button)
    moreCount() {
      return Object.fromEntries(SIDES.map(side => [side, MORE_KEYS.filter(key => this.filters[side][key]).length]));
    },
    rarityLabel() {
      return key => key[0].toUpperCase() + key.slice(1);
    },
    // the copies on each side, with their card (after the search and the pack filter)
    paneItems() {
      return Object.fromEntries(SIDES.map(side => {
        const group = this.sides[side];
        if (group === NEW) return [side, []];
        const terms = this.search[side].trim().toLowerCase();
        const pack = this.pack[side];
        let items = groupEntries(this.collectionStore.cards, group)
          .map(item => ({ ...item, card: this.cardsStore.byId[item.id] }))
          .filter(item => item.card)
          .filter(item => !pack || this.cardsStore.decksOf(item.id).includes(pack))
          .filter(item => !terms || `${item.card.name} ${item.card.set} ${item.card.number}`.toLowerCase().includes(terms));
        // "More filters": color, type, rarity, set (the shared filterCards on the cards of this side)
        if (this.moreCount[side]) {
          const keep = new Set(filterCards([...new Set(items.map(item => item.card))], this.filters[side]));
          items = items.filter(item => keep.has(item.card));
        }
        items.sort((a, b) => a.card.name.localeCompare(b.card.name) || a.finish.localeCompare(b.finish));
        return [side, items];
      }));
    },
    ready() {
      return SIDES.every(side => this.sides[side] !== NEW);
    },
    // the pack the "As in the pack" amount uses (the one picked on either side)
    activePack() {
      return this.cardsStore.deck(this.pack.left || this.pack.right);
    },
  },
  watch: {
    // a group deleted elsewhere: back to No group (or the first other group)
    groups(list) {
      for (const side of SIDES) {
        const value = this.sides[side];
        if (value === NEW || list.some(group => group.id === value)) continue;
        this.pick(side, list.find(group => group.id !== this.sides[OTHER[side]])?.id ?? NEW);
      }
    },
    // copies that left a side are no longer selected there
    paneItems(panes) {
      for (const side of SIDES) {
        const keys = new Set(panes[side].map(item => item.key));
        if (this.picked[side].some(key => !keys.has(key))) this.picked[side] = this.picked[side].filter(key => keys.has(key));
      }
    },
    activePack(deck) {
      if (!deck && this.amount === 'pack') this.amount = 'all';
    },
  },
  unmounted() {
    clearTimeout(this.noticeTimer);
  },
  methods: {
    qtyLevel,
    mark: finish => FINISH_MARKS[finish] || '×',
    finishLabel: finish => FINISH_LABELS[finish],
    packLabel: deckLabel,
    clearMore(side) {
      for (const key of MORE_KEYS) this.filters[side][key] = '';
    },
    groupName(value) {
      return this.groups.find(group => group.id === value)?.name || 'the group';
    },
    total(item) {
      return this.collectionStore.cards[item.key]?.q || 0;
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
      const id = this.collectionStore.addGroup(name);
      if (!id) return;
      this.naming[side] = null;
      this.sides = { ...this.sides, [side]: id };
    },
    cancelNaming(side) {
      this.pick(side, this.groups.find(group => group.id !== this.sides[OTHER[side]])?.id ?? NEW);
    },
    toggle(side, key) {
      const list = this.picked[side];
      this.picked[side] = list.includes(key) ? list.filter(item => item !== key) : [...list, key];
    },
    allPicked(side) {
      const items = this.paneItems[side];
      return items.length > 0 && items.every(item => this.picked[side].includes(item.key));
    },
    toggleAll(side) {
      this.picked[side] = this.allPicked(side) ? [] : this.paneItems[side].map(item => item.key);
    },
    // how many copies of an entry the picked amount means
    howMany(key) {
      if (this.amount === 'one') return 1;
      if (this.amount === 'count') return Math.max(1, Math.floor(Number(this.count) || 1));
      if (this.amount === 'pack' && this.activePack) {
        // the pack's copies of this card (any finish), 1 for its front card
        const { id } = splitKey(key);
        const deck = this.activePack;
        const inPack = deck.cards.filter(card => card.id === id).reduce((sum, card) => sum + card.qty, 0);
        return inPack || (deck.front === id ? 1 : 0);
      }
      return Infinity;
    },
    move(from, keys = this.picked[from], fixed = null) {
      const to = OTHER[from];
      if (!keys.length || !this.ready) return;
      const moves = keys.map(key => ({ key, n: fixed ?? this.howMany(key) }));
      const moved = this.collectionStore.moveMany(moves, this.sides[from], this.sides[to]);
      // cards with copies left stay selected (the paneItems watcher drops the ones that left)
      if (moved) this.say(`Moved ${moved} ${moved === 1 ? 'copy' : 'copies'} to ${this.groupName(this.sides[to])}.`);
      else this.say('Nothing to move with that amount.');
    },
    swap() {
      this.sides = { left: this.sides.right, right: this.sides.left };
      this.picked = { left: this.picked.right, right: this.picked.left };
      this.search = { left: this.search.right, right: this.search.left };
      this.pack = { left: this.pack.right, right: this.pack.left };
      this.filters = { left: this.filters.right, right: this.filters.left };
      this.more = { left: this.more.right, right: this.more.left };
      this.naming = { left: this.naming.right, right: this.naming.left };
    },
    say(text) {
      this.notice = text;
      clearTimeout(this.noticeTimer);
      this.noticeTimer = setTimeout(() => { this.notice = ''; }, 4000);
    },
    // --- drag and drop (desktop): a card, or the whole selection it belongs to ---
    onDragStart(event, side, item) {
      const keys = this.picked[side].includes(item.key) ? [...this.picked[side]] : [item.key];
      this.dragging = { from: side, keys };
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', keys.join(','));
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
      // one card with several copies here: ask how many (unless an amount other than "all" is set)
      const [key] = drag.keys;
      const item = this.paneItems[drag.from].find(entry => entry.key === key);
      if (drag.keys.length === 1 && this.amount === 'all' && item?.n > 1) {
        this.ask = { from: drag.from, key, name: item.card.name, max: item.n, n: item.n };
        this.$nextTick(() => this.$refs.askInput?.select());
        return;
      }
      this.move(drag.from, drag.keys);
    },
    finishAsk() {
      const { from, key, n } = this.ask;
      this.ask = null;
      this.move(from, [key], Math.max(1, Math.floor(Number(n) || 1)));
    },
  },
  template: /*html*/`
    <section class="group-board" aria-label="Move cards between groups">
      <header class="group-board-head">
        <div>
          <h2>Move cards between groups</h2>
          <p class="muted small">Select cards and use the arrows, or drag them to the other side. Pick a pack to see only its cards.</p>
        </div>
        <button type="button" class="btn small" @click="$emit('close')">Done</button>
      </header>

      <div class="board-amount small">
        <label>
          <span>Move</span>
          <select v-model="amount" aria-label="How many copies to move">
            <option value="all">every copy</option>
            <option value="one">1 copy</option>
            <option value="count">a number of copies…</option>
            <option v-if="activePack" value="pack">as many as in “{{ packLabel(activePack) }}”</option>
          </select>
        </label>
        <input v-if="amount === 'count'" v-model.number="count" type="number" min="1" max="999" aria-label="Copies to move" />
        <span class="muted">of each selected card</span>
      </div>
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
              <div class="board-filters">
                <input v-model="search[side]" type="search" class="board-search" placeholder="Filter by name or number" aria-label="Filter this side" />
                <select v-if="packGroups.length" v-model="pack[side]" class="board-pack" aria-label="Only the cards of a pack">
                  <option value="">Any pack</option>
                  <optgroup v-for="group in packGroups" :key="group.name" :label="group.name">
                    <option v-for="deck in group.decks" :key="deck.id" :value="deck.id">{{ packLabel(deck) }}</option>
                  </optgroup>
                </select>
              </div>
              <button
                type="button" class="btn ghost small board-more-toggle"
                :aria-expanded="more[side]"
                @click="more[side] = !more[side]"
              >{{ more[side] ? '▾' : '▸' }} More filters<template v-if="moreCount[side]"> ({{ moreCount[side] }})</template></button>
              <div v-if="more[side]" class="board-more">
                <div class="color-pick" role="group" :aria-label="'Color, ' + side + ' side'">
                  <button
                    v-for="color in colors" :key="color.key"
                    type="button"
                    class="mana-pip"
                    :class="['pip-' + color.key, { on: filters[side].color === color.key }]"
                    :aria-pressed="filters[side].color === color.key"
                    :title="color.label"
                    @click="filters[side].color = filters[side].color === color.key ? '' : color.key"
                  >{{ color.key }}</button>
                </div>
                <div class="board-more-selects">
                  <select v-model="filters[side].type" aria-label="Type">
                    <option value="">All types</option>
                    <option v-for="type in types" :key="type" :value="type">{{ type }}</option>
                  </select>
                  <select v-model="filters[side].rarity" aria-label="Rarity">
                    <option value="">All rarities</option>
                    <option v-for="rarity in rarities" :key="rarity" :value="rarity">{{ rarityLabel(rarity) }}</option>
                  </select>
                  <select v-model="filters[side].set" aria-label="Set">
                    <option value="">All sets</option>
                    <option v-for="set in cardsStore.sets" :key="set.code" :value="set.code">{{ set.code.toUpperCase() }} · {{ set.name }}</option>
                  </select>
                </div>
                <button v-if="moreCount[side]" type="button" class="btn ghost small" @click="clearMore(side)">Clear these filters</button>
              </div>
              <div class="board-pane-tools small">
                <label class="pick-check">
                  <input type="checkbox" :checked="allPicked(side)" :disabled="!paneItems[side].length" @change="toggleAll(side)" />
                  Select all ({{ paneItems[side].length }})
                </label>
                <span v-if="picked[side].length" class="muted">{{ picked[side].length }} selected</span>
              </div>
            </template>
          </div>

          <div v-if="naming[side] === null" class="board-cards">
            <div
              v-for="item in paneItems[side]" :key="item.key"
              class="board-card"
              :class="{ picked: picked[side].includes(item.key), dragging: dragging && dragging.keys.includes(item.key) }"
              draggable="true"
              @dragstart="onDragStart($event, side, item)"
              @dragend="onDragEnd"
            >
              <button
                type="button" class="board-card-image"
                :aria-pressed="picked[side].includes(item.key)"
                :aria-label="'Select ' + item.card.name + ' (' + finishLabel(item.finish) + ')'"
                @click="toggle(side, item.key)"
                @dblclick="$emit('open', item.card)"
              >
                <img :src="item.card.image" :alt="item.card.name" loading="lazy" decoding="async" width="488" height="680" draggable="false" />
                <span class="qty-badge" :class="'finish-' + item.finish" :data-qty="item.finish === 'nonfoil' ? qtyLevel(item.n) : null">{{ mark(item.finish) }}{{ item.n }}</span>
              </button>
              <button type="button" class="board-card-info" :aria-label="'Open ' + item.card.name" title="Open" @click="$emit('open', item.card)">ⓘ</button>
              <span class="board-card-name" :title="item.card.name">{{ item.card.name }}</span>
              <span class="board-card-tag muted">{{ item.card.set.toUpperCase() }} {{ item.card.number }}<template v-if="total(item) > item.n"> · {{ total(item) }} owned</template></span>
            </div>
            <p v-if="!paneItems[side].length" class="muted small board-empty">
              {{ search[side] || pack[side] ? 'No cards match.' : 'No cards here. Drag cards here or use the buttons.' }}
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

      <Teleport to="body">
        <div v-if="ask" class="modal-backdrop" @click.self="ask = null">
          <form class="dialog" role="dialog" aria-modal="true" aria-label="Move copies" @submit.prevent="finishAsk">
            <h2>Move {{ ask.name }}</h2>
            <label class="field">
              <span>How many to {{ groupName(sides[ask.from === 'left' ? 'right' : 'left']) }}? ({{ ask.max }} in {{ groupName(sides[ask.from]) }})</span>
              <input ref="askInput" v-model.number="ask.n" type="number" min="1" :max="ask.max" />
            </label>
            <div class="action-row">
              <button type="submit" class="btn" :disabled="!(ask.n >= 1)">Move</button>
              <button type="button" class="btn ghost" @click="ask = null">Cancel</button>
            </div>
          </form>
        </div>
      </Teleport>
    </section>
  `,
};
