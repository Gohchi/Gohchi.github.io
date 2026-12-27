import { TYPES } from 'data/types.js';

export default {
  props: { modelValue: String },
  emits: ['update:modelValue'],
  data: () => ({ TYPES }),
  template: /*html*/`
    <fieldset class="type-picker">
      <legend>Tipo</legend>
      <label v-for="type in TYPES" :key="type.id" :class="{ selected: type.id === modelValue }">
        <input type="radio" name="quest-type" :value="type.id" :checked="type.id === modelValue"
          @change="$emit('update:modelValue', type.id)">
        <span aria-hidden="true">{{ type.icon }}</span> {{ type.label }}
      </label>
    </fieldset>
  `,
};
