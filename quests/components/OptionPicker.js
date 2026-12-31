// Group of options where one is always chosen. "fonts" shows every option in its own font.
export default {
  props: {
    modelValue: String,
    label: { type: String, required: true },
    name: { type: String, required: true },
    options: { type: Array, required: true }, // [{ id, label, hint?, icon? }]
    fonts: Boolean,
  },
  emits: ['update:modelValue'],
  template: /*html*/`
    <fieldset class="options">
      <legend>{{ label }}</legend>
      <label v-for="option in options" :key="option.id" class="card option" :data-font="fonts ? option.id : undefined">
        <input type="radio" :name="name" :value="option.id" :checked="option.id === modelValue"
          @change="$emit('update:modelValue', option.id)">
        <PixelIcon v-if="option.icon" :name="option.icon" :size="24" />
        <span>
          <strong>{{ option.label }}</strong>
          <span v-if="option.hint" class="muted small">{{ option.hint }}</span>
        </span>
      </label>
    </fieldset>
  `,
};
