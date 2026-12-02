// Sortable table. Click a header to sort (again to flip the order).
//
// columns: [{ key, label, numeric?, value?(row) }]  value() is what sorts (default row[key])
// rows: array, rowKey: field used as :key
// Custom cells with the `cell` slot: <template #cell="{ row, column, value }">…</template>
export default {
  props: {
    columns: { type: Array, required: true },
    rows: { type: Array, required: true },
    rowKey: { type: String, default: 'id' },
    sortBy: String, // initial column key
    sortDesc: { type: Boolean, default: true },
    caption: String,
    empty: { type: String, default: 'Nothing yet.' },
  },
  data() {
    return { key: this.sortBy || '', desc: this.sortDesc };
  },
  computed: {
    sorted() {
      const column = this.columns.find(item => item.key === this.key);
      if (!column) return this.rows;
      const value = row => this.valueOf(row, column);
      const sign = this.desc ? -1 : 1;
      return [...this.rows].sort((a, b) => {
        const x = value(a);
        const y = value(b);
        if (x == null && y == null) return 0;
        if (x == null) return 1; // empty values last either way
        if (y == null) return -1;
        if (typeof x === 'string' || typeof y === 'string') return sign * String(x).localeCompare(String(y), undefined, { numeric: true });
        return sign * (x - y);
      });
    },
  },
  methods: {
    valueOf(row, column) {
      const value = column.value ? column.value(row) : row[column.key];
      return value instanceof Date ? value.getTime() : value;
    },
    sort(column) {
      if (this.key === column.key) this.desc = !this.desc;
      else {
        this.key = column.key;
        this.desc = !!column.numeric; // numbers: biggest first, text: A→Z
      }
    },
    ariaSort(column) {
      if (this.key !== column.key) return 'none';
      return this.desc ? 'descending' : 'ascending';
    },
  },
  template: /*html*/`
    <div class="stat-table-wrap">
      <table class="stat-table">
        <caption v-if="caption" class="visually-hidden">{{ caption }}</caption>
        <thead>
          <tr>
            <th v-for="column in columns" :key="column.key" scope="col" :class="{ num: column.numeric }" :aria-sort="ariaSort(column)">
              <button type="button" class="sort-button" @click="sort(column)">
                {{ column.label }}<span class="sort-mark" aria-hidden="true">{{ key === column.key ? (desc ? '▼' : '▲') : '' }}</span>
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in sorted" :key="row[rowKey]">
            <td v-for="column in columns" :key="column.key" :class="{ num: column.numeric }">
              <slot name="cell" :row="row" :column="column" :value="row[column.key]">{{ row[column.key] }}</slot>
            </td>
          </tr>
          <tr v-if="!rows.length">
            <td :colspan="columns.length" class="muted">{{ empty }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `,
};
