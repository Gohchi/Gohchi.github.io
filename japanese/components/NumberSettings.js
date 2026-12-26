// Rounds / time / players of a game: preset pills plus a custom number field for each row.
//
//   <NumberSettings :rows="rows" :settings="settings" name="tutti" @set="(field, value) => settings[field] = value" />
//
// While typing, the raw number is set; leaving the field snaps it to the allowed range.

import { clampNumber } from 'data/games/number-settings.js';

export default {
  props: {
    rows: { type: Array, required: true }, // see data/games/number-settings.js
    settings: { type: Object, required: true }, // { [field]: number }
    name: { type: String, required: true }, // prefix of the radio groups
  },
  emits: ['set'],
  data() {
    return {
      custom: {}, // text of the custom fields, only while a custom value is in use
    };
  },
  methods: {
    isPreset(row, value) {
      return !this.custom[row.field] && this.settings[row.field] === value;
    },
    pick(row, value) {
      this.custom[row.field] = '';
      this.$emit('set', row.field, value);
    },
    type(row, text) {
      this.custom[row.field] = text;
      if (text === '') this.$emit('set', row.field, row.fallback); // emptied: back to the default preset
      else if (Number(text) > 0) this.$emit('set', row.field, Number(text));
    },
    fix(row) {
      const value = clampNumber(row, this.settings[row.field]);
      this.$emit('set', row.field, value);
      if (this.custom[row.field]) this.custom[row.field] = String(value);
    },
  },
  template: /*html*/`
    <div v-for="row in rows" :key="row.field" class="tutti-inline" role="group" :aria-label="row.label">
      <span>{{ row.label }}</span>
      <label v-for="value in row.presets" :key="value" class="tutti-pill" :class="{ on: isPreset(row, value) }">
        <input type="radio" :name="name + '-' + row.field" :value="value" :checked="isPreset(row, value)" @change="pick(row, value)" />{{ value }}{{ row.unit }}
      </label>
      <label class="tutti-custom" :class="{ on: custom[row.field] }">
        <span class="visually-hidden">Custom {{ row.label.toLowerCase() }}</span>
        <input type="number" inputmode="numeric" :min="row.min" :max="row.max" :step="row.step" placeholder="Custom"
               :value="custom[row.field] || ''"
               @input="type(row, $event.target.value)"
               @change="fix(row)" />{{ row.unit }}
      </label>
      <small class="tutti-range">{{ row.min }}–{{ row.max }}{{ row.unit }}</small>
    </div>
  `,
};
