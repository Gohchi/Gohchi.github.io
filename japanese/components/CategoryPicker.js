// Pills to pick word categories (data/games/word-categories.js). None picked = all words.
//
//   <CategoryPicker v-model="categories" :mode="mode" />

import PillPicker from 'components/PillPicker.js';

import { categoriesFor } from 'data/games/word-categories.js';

export default {
  components: {
    PillPicker,
  },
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
  template: /*html*/`
    <PillPicker :modelValue="modelValue" :options="options" all="All words" @update:modelValue="ids => $emit('update:modelValue', ids)" />
  `,
};
