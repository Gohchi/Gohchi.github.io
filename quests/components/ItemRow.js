import { LIMITS } from 'data/quests.js';

// One item of a quest: tick it, or edit it in place.
export default {
  props: {
    item: { type: Object, required: true },
    readonly: Boolean,
  },
  emits: ['toggle', 'edit', 'remove'],
  data: () => ({ LIMITS, editing: false, text: '', qty: '' }),
  methods: {
    startEditing() {
      this.text = this.item.text;
      this.qty = this.item.qty;
      this.editing = true;
      this.$nextTick(() => this.$refs.text?.focus());
    },
    save() {
      if (!this.text.trim()) return;
      this.$emit('edit', { text: this.text, qty: this.qty });
      this.editing = false;
    },
  },
  template: /*html*/`
    <li class="item" :class="{ done: item.done }">
      <form v-if="editing && !readonly" class="item-edit" @submit.prevent="save" @keydown.esc="editing = false">
        <input ref="text" v-model="text" type="text" aria-label="Ítem" autocomplete="off" :maxlength="LIMITS.text">
        <input v-model="qty" type="text" class="suggest-qty" placeholder="Cant." aria-label="Cantidad" autocomplete="off" :maxlength="LIMITS.qty">
        <div class="item-edit-actions">
          <button type="button" class="button button-danger" @click="$emit('remove')">Quitar</button>
          <span class="spacer"></span>
          <button type="button" class="button button-ghost" @click="editing = false">Cancelar</button>
          <button type="submit" class="button">Guardar</button>
        </div>
      </form>
      <template v-else>
        <label>
          <input type="checkbox" :checked="item.done" :disabled="readonly" @change="$emit('toggle')">
          <span class="item-text">{{ item.text }}</span>
          <span v-if="item.qty" class="item-qty">{{ item.qty }}</span>
        </label>
        <button v-if="!readonly" type="button" class="icon-button" :aria-label="'Editar ' + item.text" @click="startEditing"><PixelIcon name="pencil" /></button>
      </template>
    </li>
  `,
};
