import { questsStore } from 'store';
import { LIMITS } from 'data/quests.js';
import { learnedItems, suggest } from 'data/suggestions.js';

let uid = 0;

// Text + quantity to add an item. Suggests while typing, but any text can be added.
// Picking a suggestion adds it right away.
export default {
  props: {
    type: { type: String, required: true },
    exclude: { type: Array, default: () => [] }, // texts already on the list
    inline: Boolean, // the list takes its own space instead of floating over what is below
  },
  emits: ['add'],
  data: () => ({ LIMITS, text: '', qty: '', index: -1, closed: false, listId: `suggestions-${++uid}` }),
  computed: {
    learned() {
      return learnedItems(questsStore.all, this.type);
    },
    options() {
      if (this.closed) return [];
      return suggest(this.text, { type: this.type, learned: this.learned, exclude: this.exclude });
    },
  },
  methods: {
    // not v-model: it waits for the end of the composition, and Android keyboards compose every word
    onInput(event) {
      this.text = event.target.value;
      this.index = -1;
      this.closed = false;
      // the phone keyboard leaves little room: keep the list in view
      if (this.inline) this.$nextTick(() => this.$el.scrollIntoView({ block: 'start' }));
    },
    // An inline list stays open: closing it would move the button that is being pressed
    onFocusOut(event) {
      if (!this.inline && !this.$el.contains(event.relatedTarget)) this.closed = true;
    },
    move(step) {
      const count = this.options.length;
      if (!count) return;
      // -1 is "what I typed"
      this.index = ((this.index + 1 + step + count + 1) % (count + 1)) - 1;
    },
    onEscape(event) {
      if (!this.options.length) return;
      event.preventDefault();
      this.closed = true;
      this.index = -1;
    },
    onSubmit() {
      this.add(this.options[this.index] ?? this.text);
    },
    add(text) {
      if (!text.trim()) return;
      this.$emit('add', { text, qty: this.qty });
      this.text = '';
      this.qty = '';
      this.index = -1;
      this.$refs.input.focus();
    },
    // adds what is still written, so it isn't lost when the form is saved
    flush() {
      this.add(this.text);
    },
  },
  template: /*html*/`
    <form class="suggest" :class="{ inline }" @submit.prevent="onSubmit" @focusout="onFocusOut">
      <div class="suggest-row">
        <input ref="input" type="text" class="suggest-text" placeholder="Agregar…" aria-label="Agregar ítem"
          role="combobox" aria-autocomplete="list" :aria-expanded="options.length > 0" :aria-controls="listId"
          :aria-activedescendant="index >= 0 ? listId + '-' + index : undefined"
          autocomplete="off" autocapitalize="sentences" enterkeyhint="enter" :maxlength="LIMITS.text"
          :value="text" @input="onInput"
          @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" @keydown.esc="onEscape"
          @focus="closed = false">
        <input type="text" class="suggest-qty" placeholder="Cant." aria-label="Cantidad (opcional)"
          autocomplete="off" :maxlength="LIMITS.qty" :value="qty" @input="qty = $event.target.value">
        <button type="submit" class="button button-square" aria-label="Agregar" :disabled="!text.trim()"><PixelIcon name="plus" /></button>
      </div>
      <!-- mousedown.prevent keeps the focus (and the phone keyboard) on the input -->
      <ul v-show="options.length" :id="listId" class="suggest-list" role="listbox" aria-label="Sugerencias" @mousedown.prevent>
        <li v-for="(option, i) in options" :key="option" :id="listId + '-' + i" role="option"
          :aria-selected="i === index" :class="{ selected: i === index }" @click="add(option)">{{ option }}</li>
      </ul>
    </form>
  `,
};
