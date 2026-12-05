import { collectionStore } from 'store';
import { NO_GROUP, NO_GROUP_NAME, GROUP_NAME_MAX, sortedGroups } from 'data/collection.js';

const NEW = '+new';

// "Adding to: [No group | my groups | + New group…]" — a collection group to put copies in.
// v-model: the group id (NO_GROUP for "No group").
export default {
  props: {
    modelValue: { type: String, default: NO_GROUP },
    label: { type: String, default: 'Adding to' },
  },
  emits: ['update:modelValue'],
  data() {
    return { noGroup: NO_GROUP, noGroupName: NO_GROUP_NAME, nameMax: GROUP_NAME_MAX, creating: false, newName: '' };
  },
  computed: {
    groups() {
      return sortedGroups(collectionStore.data);
    },
    value() {
      return collectionStore.groups[this.modelValue] ? this.modelValue : NO_GROUP;
    },
  },
  methods: {
    pick(event) {
      const id = event.target.value;
      if (id === NEW) {
        event.target.value = this.value;
        this.creating = true;
        this.$nextTick(() => this.$refs.name?.focus());
        return;
      }
      this.$emit('update:modelValue', id);
    },
    create() {
      const id = collectionStore.addGroup(this.newName);
      this.newName = '';
      this.creating = false;
      this.$emit('update:modelValue', id);
    },
  },
  template: /*html*/`
    <div class="group-picker">
      <!-- no <form>: the picker may sit inside one (Wanted → "Got it") -->
      <div v-if="creating" class="group-picker-new">
        <input
          ref="name" v-model="newName" type="text" :maxlength="nameMax"
          placeholder="New group, e.g. Zoro deck" aria-label="New group name"
          @keydown.enter.prevent="create" @keydown.esc.stop="creating = false"
        />
        <button type="button" class="btn small" @click="create">Add</button>
        <button type="button" class="btn ghost small" @click="creating = false">Cancel</button>
      </div>
      <label v-else>
        <span class="small">{{ label }}</span>
        <select :value="value" @change="pick">
          <option :value="noGroup">{{ noGroupName }}</option>
          <option v-for="group in groups" :key="group.id" :value="group.id">📁 {{ group.name }}</option>
          <option value="${NEW}">+ New group…</option>
        </select>
      </label>
    </div>
  `,
};
