// "12 / 40" with a bar. compact: no label text, just the bar.
export default {
  props: {
    done: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    compact: Boolean,
  },
  computed: {
    percent() {
      return this.total ? Math.round((this.done / this.total) * 100) : 0;
    },
  },
  template: /*html*/`
    <div class="progress" :class="{ 'progress-compact': compact }">
      <div
        class="progress-track"
        role="progressbar"
        :aria-valuenow="done"
        aria-valuemin="0"
        :aria-valuemax="total"
        :aria-label="done + ' of ' + total + ' done'"
      >
        <div class="progress-fill" :class="{ complete: total && done >= total }" :style="{ width: percent + '%' }"></div>
      </div>
      <span v-if="!compact" class="progress-label"><strong>{{ done }}</strong> / {{ total }} · {{ percent }}%</span>
    </div>
  `,
};
