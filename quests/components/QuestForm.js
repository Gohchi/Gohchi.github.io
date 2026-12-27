import SuggestInput from 'components/SuggestInput.js';
import TypePicker from 'components/TypePicker.js';
import { LIMITS, addToList } from 'data/quests.js';
import { DEFAULT_TYPE, typeOf } from 'data/types.js';

// New quest (type, title and items) or, with "quest", edit the type and title of one.
export default {
  components: { SuggestInput, TypePicker },
  props: { quest: Object },
  emits: ['save'],
  data() {
    return {
      LIMITS,
      type: this.quest?.type ?? DEFAULT_TYPE,
      title: this.quest?.title ?? '',
      items: [],
    };
  },
  computed: {
    placeholder() {
      return typeOf(this.type).label;
    },
  },
  methods: {
    add(item) {
      this.items = addToList(this.items, item);
    },
    save() {
      this.$refs.suggest?.flush();
      this.$emit('save', { type: this.type, title: this.title, items: this.items });
    },
  },
  template: /*html*/`
    <div class="quest-form">
      <TypePicker v-model="type" />

      <label class="field">
        <span>Título (opcional)</span>
        <input v-model="title" type="text" autocomplete="off" :placeholder="placeholder" :maxlength="LIMITS.title">
      </label>

      <div v-if="!quest" class="field">
        <span>Ítems</span>
        <ul v-if="items.length" class="draft-items">
          <li v-for="item in items" :key="item.id">
            {{ item.text }}<span v-if="item.qty" class="item-qty">{{ item.qty }}</span>
            <button type="button" :aria-label="'Quitar ' + item.text" @click="items = items.filter(other => other !== item)">✕</button>
          </li>
        </ul>
        <SuggestInput ref="suggest" inline :type="type" :exclude="items.map(item => item.text)" @add="add" />
      </div>

      <button type="button" class="button button-wide" @click="save">{{ quest ? 'Guardar' : 'Crear quest' }}</button>
    </div>
  `,
};
