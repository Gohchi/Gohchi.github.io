import SuggestInput from 'components/SuggestInput.js';
import TypePicker from 'components/TypePicker.js';
import { LIMITS, addToList } from 'data/quests.js';
import { DEFAULT_TYPE, typeOf } from 'data/types.js';

// New quest (type, title and items) or, with "quest", edit everything but the items of one.
export default {
  components: { SuggestInput, TypePicker },
  props: {
    quest: Object,
    startRegular: Boolean, // new quests only
  },
  emits: ['save'],
  data() {
    return {
      LIMITS,
      type: this.quest?.type ?? DEFAULT_TYPE,
      title: this.quest?.title ?? '',
      regular: this.quest?.regular ?? this.startRegular,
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
      this.$emit('save', { type: this.type, title: this.title, regular: this.regular, items: this.items });
    },
  },
  template: /*html*/`
    <div class="quest-form">
      <TypePicker v-model="type" />

      <label class="field">
        <span>Título (opcional)</span>
        <input v-model="title" type="text" autocomplete="off" :placeholder="placeholder" :maxlength="LIMITS.title">
      </label>

      <label v-if="quest?.status !== 'done'" class="check">
        <input v-model="regular" type="checkbox">
        <span><strong>Habitual</strong><br><span class="muted small">No se termina: queda para ir anotando lo que falta.</span></span>
      </label>

      <div v-if="!quest" class="field">
        <span>Lista</span>
        <ul v-if="items.length" class="draft-items">
          <li v-for="item in items" :key="item.id">
            {{ item.text }}<span v-if="item.qty" class="item-qty">{{ item.qty }}</span>
            <button type="button" :aria-label="'Quitar ' + item.text" @click="items = items.filter(other => other !== item)"><PixelIcon name="close" /></button>
          </li>
        </ul>
        <SuggestInput ref="suggest" inline :type="type" :exclude="items.map(item => item.text)" @add="add" />
      </div>

      <button type="button" class="button button-wide" @click="save">{{ quest ? 'Guardar' : 'Crear quest' }}</button>
    </div>
  `,
};
