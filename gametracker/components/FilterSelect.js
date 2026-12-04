// A <select> with a search box, for long id -> name lists (hex ids).
//   options: { [id]: name }   v-model: the selected id
export default {
  props: {
    modelValue: String,
    options: { type: Object, required: true },
    label: String,
  },
  emits: ['update:modelValue'],
  data: () => ({ query: '' }),
  computed: {
    sorted() {
      return Object.entries(this.options).sort(([a], [b]) => parseInt(a, 16) - parseInt(b, 16));
    },
    filtered() {
      const q = this.query.trim().toLowerCase();
      if (!q) return this.sorted;
      const list = this.sorted.filter(([id, name]) => id.toLowerCase().includes(q) || name.toLowerCase().includes(q));
      // keep the current choice visible
      const current = this.sorted.find(([id]) => id === this.modelValue);
      return current && !list.includes(current) ? [current, ...list] : list;
    },
  },
  template: /*html*/`
    <fieldset class="filter-select">
      <legend>{{ label }}</legend>
      <input v-model="query" type="search" :placeholder="'Search ' + Object.keys(options).length + '…'" :aria-label="'Search ' + label">
      <select :value="modelValue" :aria-label="label" @change="$emit('update:modelValue', $event.target.value)">
        <option v-for="[id, name] in filtered" :key="id" :value="id">{{ id }} · {{ name }}</option>
      </select>
    </fieldset>
  `,
};
