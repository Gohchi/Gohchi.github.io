// Pills to pick word categories (data/games/word-categories.js). None picked = all words.
//
//   <CategoryPicker v-model="categories" :mode="mode" />

import { categoriesFor } from 'data/games/word-categories.js';

export default {
  props: {
    modelValue: { type: Array, required: true }, // category ids
    mode: { type: String, required: true }, // 'hiragana' | 'katakana': not every category has words in both
  },
  emits: ['update:modelValue'],
  computed: {
    options() {
      return categoriesFor(this.mode);
    },
  },
  methods: {
    toggle(id) {
      const { modelValue } = this;
      this.$emit('update:modelValue', modelValue.includes(id) ? modelValue.filter(other => other !== id) : [...modelValue, id]);
    },
  },
  template: /*html*/`
    <div class="tutti-columns">
      <button type="button" class="tutti-pill" :class="{ on: !modelValue.length }" :aria-pressed="!modelValue.length" @click="$emit('update:modelValue', [])">All words</button>
      <button
        v-for="item in options" :key="item.id"
        type="button" class="tutti-pill" :class="{ on: modelValue.includes(item.id) }"
        :aria-pressed="modelValue.includes(item.id)" @click="toggle(item.id)"
      >{{ item.label }}</button>
    </div>
  `,
};
