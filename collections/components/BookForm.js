import { STATUSES } from 'data/collections.js';

// Add / edit one book. Emits a plain object; the store sanitizes it.
export default {
  props: {
    item: Object, // null = new book
    saving: Boolean,
  },
  emits: ['save', 'cancel', 'remove'],
  data() {
    const item = this.item || {};
    return {
      STATUSES,
      form: {
        id: item.id || '',
        number: item.number ?? '',
        status: item.status || 'want',
        title: item.title || '',
        originalTitle: item.originalTitle || '',
        author: item.author || '',
        year: item.year ?? '',
        synopsis: item.synopsis || '',
        notes: item.notes || '',
      },
    };
  },
  computed: {
    isNew() {
      return !this.item?.id;
    },
  },
  methods: {
    submit() {
      if (!this.form.title.trim()) return;
      this.$emit('save', { ...this.form, id: this.form.id || undefined });
    },
    remove() {
      if (confirm(`Remove "${this.item.title}" from this collection?`)) this.$emit('remove');
    },
  },
  template: /*html*/`
    <form class="form" @submit.prevent="submit">
      <h2>{{ isNew ? 'Add a book' : 'Edit book' }}</h2>

      <div class="form-row">
        <label class="field field-narrow">
          <span>Number</span>
          <input v-model="form.number" type="number" min="0" inputmode="numeric">
        </label>
        <label class="field">
          <span>Title</span>
          <input v-model="form.title" required autofocus>
        </label>
      </div>

      <label class="field">
        <span>Original title</span>
        <input v-model="form.originalTitle">
      </label>

      <div class="form-row">
        <label class="field">
          <span>Author</span>
          <input v-model="form.author">
        </label>
        <label class="field field-narrow">
          <span>Year</span>
          <input v-model="form.year" type="number" inputmode="numeric">
        </label>
      </div>

      <fieldset class="field">
        <legend>Status</legend>
        <div class="segmented">
          <label v-for="(status, key) in STATUSES" :key="key" :class="{ active: form.status === key }">
            <input v-model="form.status" type="radio" name="status" :value="key">
            {{ status.icon }} {{ status.label }}
          </label>
        </div>
      </fieldset>

      <label class="field">
        <span>Synopsis</span>
        <textarea v-model="form.synopsis" rows="4"></textarea>
      </label>

      <label class="field">
        <span>Notes <small>(edition, condition, where to find it…)</small></span>
        <textarea v-model="form.notes" rows="2"></textarea>
      </label>

      <div class="form-actions">
        <button v-if="!isNew" type="button" class="button button-danger" :disabled="saving" @click="remove">Remove</button>
        <span class="spacer"></span>
        <button type="button" class="button button-ghost" @click="$emit('cancel')">Cancel</button>
        <button type="submit" class="button" :disabled="saving || !form.title.trim()">{{ saving ? 'Saving…' : 'Save' }}</button>
      </div>
    </form>
  `,
};
