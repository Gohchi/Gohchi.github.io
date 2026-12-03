// Create / edit a collection's details (not its items).
export default {
  props: {
    collection: Object, // null = new collection
    saving: Boolean,
  },
  emits: ['save', 'cancel', 'remove'],
  data() {
    const c = this.collection || {};
    return {
      form: {
        id: c.id || '',
        name: c.name || '',
        subtitle: c.subtitle || '',
        kind: c.kind || 'books',
        publisher: c.publisher || '',
        country: c.country || '',
        description: c.description || '',
        url: c.url || '',
        image: c.image || '',
        color: c.color || '#1d3f8f',
        order: c.order ?? null,
      },
    };
  },
  computed: {
    isNew() {
      return !this.collection;
    },
  },
  methods: {
    submit() {
      if (!this.form.name.trim()) return;
      this.$emit('save', { ...this.form, id: this.form.id || undefined });
    },
    remove() {
      const count = this.collection.items.length;
      if (confirm(`Delete "${this.collection.name}" and its ${count} item${count === 1 ? '' : 's'}? This can't be undone.`)) {
        this.$emit('remove');
      }
    },
  },
  template: /*html*/`
    <form class="form" @submit.prevent="submit">
      <h2>{{ isNew ? 'New collection' : 'Edit collection' }}</h2>

      <label class="field">
        <span>Name</span>
        <input v-model="form.name" required autofocus>
      </label>
      <label class="field">
        <span>Subtitle</span>
        <input v-model="form.subtitle" placeholder="Series, line, edition…">
      </label>
      <div class="form-row">
        <label class="field">
          <span>Publisher</span>
          <input v-model="form.publisher">
        </label>
        <label class="field">
          <span>Country</span>
          <input v-model="form.country">
        </label>
      </div>
      <label class="field">
        <span>Description</span>
        <textarea v-model="form.description" rows="3"></textarea>
      </label>
      <label class="field">
        <span>More info (URL)</span>
        <input v-model="form.url" type="url" placeholder="https://">
      </label>
      <div class="form-row">
        <label class="field">
          <span>Header image <small>(path or URL)</small></span>
          <input v-model="form.image" placeholder="images/…">
        </label>
        <label class="field field-narrow">
          <span>Color</span>
          <input v-model="form.color" type="color">
        </label>
        <label class="field field-narrow">
          <span>Order</span>
          <input v-model.number="form.order" type="number">
        </label>
      </div>

      <div class="form-actions">
        <button v-if="!isNew" type="button" class="button button-danger" :disabled="saving" @click="remove">Delete</button>
        <span class="spacer"></span>
        <button type="button" class="button button-ghost" @click="$emit('cancel')">Cancel</button>
        <button type="submit" class="button" :disabled="saving || !form.name.trim()">{{ saving ? 'Saving…' : 'Save' }}</button>
      </div>
    </form>
  `,
};
