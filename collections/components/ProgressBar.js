// "13 of 24 · 54%" with a bar.
export default {
  props: {
    have: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
  },
  computed: {
    percent() {
      return this.total ? Math.round((this.have / this.total) * 100) : 0;
    },
  },
  template: /*html*/`
    <div class="progress">
      <div
        class="progress-track"
        role="progressbar"
        :aria-valuenow="have"
        aria-valuemin="0"
        :aria-valuemax="total"
        :aria-label="have + ' of ' + total + ' collected'"
      >
        <div class="progress-fill" :style="{ width: percent + '%' }"></div>
      </div>
      <span class="progress-label"><strong>{{ have }}</strong> of {{ total }} · {{ percent }}%</span>
    </div>
  `,
};
