// The grid of a falling-block game: the settled blocks, the falling piece and its ghost (where it lands).
//
//   <BlockBoard :board="board" :piece="piece" :ghost-drop="3" :flash="['2,4', '2,5']" />
//
// board: rows x cols of null | { ch, color }. piece: { blocks: [{ r, c, ch }], row, col, color }.
// flash: "r,c" keys of blocks about to clear (they light up first).

export default {
  props: {
    board: { type: Array, required: true },
    piece: Object,
    ghostDrop: { type: Number, default: 0 },
    flash: { type: Array, default: () => [] },
    paused: Boolean,
  },
  computed: {
    cells() {
      const rows = this.board.length;
      const cols = this.board[0].length;
      const falling = new Map();
      const ghost = new Set();
      if (this.piece) {
        for (const b of this.piece.blocks) {
          falling.set(`${this.piece.row + b.r},${this.piece.col + b.c}`, b.ch);
          if (this.ghostDrop) ghost.add(`${this.piece.row + b.r + this.ghostDrop},${this.piece.col + b.c}`);
        }
      }
      const flash = new Set(this.flash);
      const out = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const key = `${r},${c}`;
          const cell = this.board[r][c];
          if (falling.has(key)) out.push({ key, ch: falling.get(key), cls: ['filled', 'falling', 'kb-color-' + this.piece.color] });
          else if (cell) out.push({ key, ch: cell.ch, cls: ['filled', 'kb-color-' + cell.color, { flash: flash.has(key) }] });
          else out.push({ key, ch: '', cls: [{ ghost: ghost.has(key) }] });
        }
      }
      return out;
    },
  },
  template: /*html*/`
    <div
      class="kb-board"
      :class="{ paused }"
      :style="{ '--kb-cols': board[0].length, '--kb-rows': board.length }"
      role="img"
      aria-label="Game board"
    >
      <span v-for="cell in cells" :key="cell.key" class="kb-cell" :class="cell.cls" lang="ja">{{ cell.ch }}</span>
      <div v-if="paused" class="kb-paused">Paused</div>
    </div>
  `,
};
