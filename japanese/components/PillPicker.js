// Pills to pick any number of options. None picked = everything, which has a pill of its own.
//
//   <PillPicker v-model="levels" :options="[{ id, label }]" all="All levels" />

export default {
  props: {
    modelValue: { type: Array, required: true }, // ids
    options: { type: Array, required: true }, // [{ id, label }]
    all: { type: String, required: true }, // text of the "everything" pill
  },
  emits: ['update:modelValue'],
  methods: {
    toggle(id) {
      const { modelValue } = this;
      this.$emit('update:modelValue', modelValue.includes(id) ? modelValue.filter(other => other !== id) : [...modelValue, id]);
    },
  },
  template: /*html*/`
    <div class="tutti-columns">
      <button type="button" class="tutti-pill" :class="{ on: !modelValue.length }" :aria-pressed="!modelValue.length" @click="$emit('update:modelValue', [])">{{ all }}</button>
      <button
        v-for="item in options" :key="item.id"
        type="button" class="tutti-pill" :class="{ on: modelValue.includes(item.id) }"
        :aria-pressed="modelValue.includes(item.id)" @click="toggle(item.id)"
      >{{ item.label }}</button>
    </div>
  `,
};
