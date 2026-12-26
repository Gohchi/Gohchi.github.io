// The board of the word search. Selects a line of cells and emits it; the parent decides if it is a word.
//
//   <WordSearchBoard :grid="grid" :found="[{ cells, color }]" :hints="['r,c']" @select="cells => ..." />
//
// Three ways to select:
//   - drag from the first to the last cell (mouse or finger);
//   - tap the first cell, then the last one (tap the first again to cancel);
//   - keyboard: arrows move, Enter / Space mark the first and the last cell, Escape cancels.

import { lineBetween, ringClass } from 'data/games/wordsearch.js';

const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

const RING = 0.8; // thickness of the outline of a found word, in cells

const same = (a, b) => a[0] === b[0] && a[1] === b[1];

export default {
  props: {
    grid: { type: Array, required: true }, // [[kana]]
    found: { type: Array, default: () => [] }, // [{ cells, color }]: words to outline, color 0-15 (see ringClass)
    hints: { type: Array, default: () => [] }, // cells pointed at by a hint
  },
  emits: ['select'],
  data() {
    return {
      RING,
      focus: [0, 0], // the cell that holds the keyboard focus
      anchor: null, // first cell, waiting for the last one (taps / keyboard)
      dragFrom: null,
      dragTo: null,
    };
  },
  computed: {
    gridText() {
      return this.grid.map(row => row.join('')).join(' ');
    },
    size() {
      return this.grid.length;
    },
    selection() {
      if (this.dragFrom && !same(this.dragFrom, this.dragTo)) return lineBetween(this.dragFrom, this.dragTo, this.size);
      if (this.anchor) return lineBetween(this.anchor, this.focus, this.size);
      return this.dragFrom ? [this.dragFrom] : [];
    },
    // a rounded outline around each found word, in cell units (the svg is size x size)
    rings() {
      return this.found.map(({ cells, color }) => {
        const [r1, c1] = cells[0];
        const [r2, c2] = cells.at(-1);
        const width = Math.hypot(r2 - r1, c2 - c1) + RING;
        const x = (c1 + c2 + 1) / 2;
        const y = (r1 + r2 + 1) / 2;
        const angle = Math.atan2(r2 - r1, c2 - c1) * 180 / Math.PI;
        return { color, width, x: x - width / 2, y: y - RING / 2, turn: `rotate(${angle} ${x} ${y})` };
      });
    },
    selectedKeys() {
      return new Set(this.selection.map(cell => cell.join(',')));
    },
  },
  watch: {
    // a new puzzle (not just the same one received again, in the middle of a selection)
    gridText() {
      this.focus = [0, 0];
      this.cancel();
    },
  },
  methods: {
    ringClass,
    cellClass(r, c) {
      const key = `${r},${c}`;
      return {
        selected: this.selectedKeys.has(key),
        hint: this.hints.includes(key),
      };
    },
    cancel() {
      this.anchor = null;
      this.dragFrom = null;
      this.dragTo = null;
    },
    // the cell under the pointer; outside the board, the closest one
    cellAt(event) {
      const box = this.$refs.board.getBoundingClientRect();
      const index = (position, start, length) => (
        Math.min(this.size - 1, Math.max(0, Math.floor(((position - start) / length) * this.size)))
      );
      return [index(event.clientY, box.top, box.height), index(event.clientX, box.left, box.width)];
    },
    onDown(event) {
      if (!event.isPrimary || event.button) return;
      this.$refs.board.setPointerCapture?.(event.pointerId); // keep the drag when it leaves the board
      this.dragFrom = this.cellAt(event);
      this.dragTo = this.dragFrom;
    },
    onMove(event) {
      if (this.dragFrom && event.isPrimary) this.dragTo = this.cellAt(event);
    },
    onUp(event) {
      if (!this.dragFrom || !event.isPrimary) return;
      const from = this.dragFrom;
      const to = this.cellAt(event);
      this.dragFrom = null;
      this.dragTo = null;

      if (same(from, to)) return this.tap(to);
      this.anchor = null;
      this.$emit('select', lineBetween(from, to, this.size));
    },
    onPointerCancel() {
      this.dragFrom = null;
      this.dragTo = null;
    },
    // first tap = first cell, second tap = last cell
    tap(cell) {
      this.focus = cell;
      const { anchor } = this;
      if (!anchor) {
        this.anchor = cell;
        return;
      }
      this.anchor = null;
      if (!same(anchor, cell)) this.$emit('select', lineBetween(anchor, cell, this.size));
    },
    onKey(event) {
      const step = ARROWS[event.key];
      if (step) {
        const clamp = value => Math.min(this.size - 1, Math.max(0, value));
        this.focus = [clamp(this.focus[0] + step[0]), clamp(this.focus[1] + step[1])];
        this.$nextTick(() => this.$refs.board.querySelector('[tabindex="0"]')?.focus());
      } else if (event.key === 'Enter' || event.key === ' ') {
        this.tap(this.focus);
      } else if (event.key === 'Escape' && this.anchor) {
        this.cancel();
      } else {
        return;
      }
      event.preventDefault();
    },
  },
  template: /*html*/`
    <div class="ws-frame" :style="{ '--n': size }">
      <div
        ref="board"
        class="ws-board"
        role="grid"
        aria-label="Word search board"
        lang="ja"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="onUp"
        @pointercancel="onPointerCancel"
        @keydown="onKey"
      >
        <div v-for="(row, r) in grid" :key="r" class="ws-row" role="row">
          <span
            v-for="(kana, c) in row" :key="c"
            class="ws-cell"
            :class="cellClass(r, c)"
            role="gridcell"
            :aria-selected="selectedKeys.has(r + ',' + c)"
            :tabindex="focus[0] === r && focus[1] === c ? 0 : -1"
          >{{ kana }}</span>
        </div>
        <svg class="ws-rings" :viewBox="'0 0 ' + size + ' ' + size" aria-hidden="true">
          <rect
            v-for="(ring, i) in rings" :key="i"
            :class="ringClass(ring.color)"
            :x="ring.x" :y="ring.y" :width="ring.width" :height="RING" :rx="RING / 2"
            :transform="ring.turn"
          />
        </svg>
      </div>
    </div>
  `,
};
