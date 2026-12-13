// Countdown for games. Shows m:ss left until `endsAt` (ms since epoch) and emits `end` once.
//
//   <GameTimer :ends-at="endsAt" :running="status === 'playing'" @end="timeUp" />

export default {
  props: {
    endsAt: { type: Number, default: 0 },
    running: { type: Boolean, default: true },
  },
  emits: ['end'],
  data() {
    return {
      now: Date.now(),
    };
  },
  computed: {
    left() {
      return Math.max(0, Math.ceil((this.endsAt - this.now) / 1000));
    },
    text() {
      return `${Math.floor(this.left / 60)}:${String(this.left % 60).padStart(2, '0')}`;
    },
  },
  watch: {
    endsAt() {
      this.ended = false;
      this.now = Date.now();
    },
  },
  mounted() {
    this.ended = false;
    this.ticker = setInterval(() => {
      this.now = Date.now();
      if (this.running && this.endsAt && !this.left && !this.ended) {
        this.ended = true;
        this.$emit('end');
      }
    }, 250);
  },
  unmounted() {
    clearInterval(this.ticker);
  },
  template: /*html*/`
    <span
      class="game-timer"
      :class="{ low: running && left <= 10, done: !left }"
      role="timer"
      :aria-label="left + ' seconds left'"
    >⏱ {{ text }}</span>
  `,
};
