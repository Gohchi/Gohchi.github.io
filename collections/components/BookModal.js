import ModalShell from 'components/ModalShell.js';
import BookCover from 'components/BookCover.js';
import BookForm from 'components/BookForm.js';
import { STATUSES, lookupLinks } from 'data/collections.js';

// Book details (and the edit form for the owner).
//  - item: the book; an object without id opens the "Add a book" form
//  - position: "3 / 24" in the current filtered list, prev / next walk it
export default {
  components: { ModalShell, BookCover, BookForm },
  props: {
    item: Object, // null = closed
    collection: { type: Object, required: true },
    editable: Boolean,
    saving: Boolean,
    position: String,
    hasPrev: Boolean,
    hasNext: Boolean,
  },
  emits: ['close', 'prev', 'next', 'save', 'remove', 'status'],
  data: () => ({ STATUSES, editing: false }),
  computed: {
    isNew() {
      return !!this.item && !this.item.id;
    },
    links() {
      return this.item ? lookupLinks(this.item) : [];
    },
    showOriginal() {
      return this.item?.originalTitle && this.item.originalTitle !== this.item.title;
    },
    // this edition's details, only the ones we know
    edition() {
      const item = this.item;
      if (!item) return [];
      return [
        { label: 'Edition', value: [this.collection.publisher, item.editionYear].filter(Boolean).join(', ') },
        { label: 'Edited by', value: item.editors },
        { label: 'Translation', value: item.translator },
        { label: 'Cover art', value: item.coverArtist },
        { label: 'Format', value: item.format },
        { label: 'ISBN', value: item.isbn },
      ].filter(row => row.value && (row.label !== 'Edition' || item.editionYear));
    },
  },
  watch: {
    'item.id'() {
      this.editing = false;
    },
  },
  methods: {
    move(direction) {
      if (this.editing || this.isNew) return;
      if (direction === 'prev' && this.hasPrev) this.$emit('prev');
      if (direction === 'next' && this.hasNext) this.$emit('next');
    },
    cancel() {
      if (this.isNew) this.$emit('close');
      else this.editing = false;
    },
    async save(item) {
      this.$emit('save', item);
      this.editing = false;
    },
  },
  template: /*html*/`
    <ModalShell
      :open="!!item"
      :label="item ? (isNew ? 'Add a book' : item.title) : ''"
      arrows
      @close="$emit('close')"
      @prev="move('prev')"
      @next="move('next')"
    >
      <template v-if="item">
        <BookForm
          v-if="isNew || editing"
          :item="isNew ? null : item"
          :saving="saving"
          @save="save"
          @cancel="cancel"
          @remove="$emit('remove', item)"
        />

        <article v-else class="book-details">
          <BookCover :item="item" :color="collection.color" large />

          <div class="book-info">
            <p class="eyebrow">
              {{ collection.name }}<template v-if="item.number != null"> · Nº {{ item.number }}</template>
            </p>
            <h2>{{ item.title }}</h2>
            <p v-if="showOriginal" class="original-title">{{ item.originalTitle }}</p>
            <p class="byline">
              <span v-if="item.author">{{ item.author }}</span>
              <span v-if="item.author && item.year"> · </span>
              <span v-if="item.year">{{ item.year }}</span>
            </p>

            <div v-if="editable" class="segmented" role="group" aria-label="Status">
              <button
                v-for="(status, key) in STATUSES"
                :key="key"
                type="button"
                :class="{ active: item.status === key }"
                :aria-pressed="item.status === key"
                :disabled="saving"
                @click="item.status !== key && $emit('status', key)"
              >{{ status.icon }} {{ status.label }}</button>
            </div>
            <span v-else class="status-pill" :class="'status-' + item.status">
              {{ STATUSES[item.status].icon }} {{ STATUSES[item.status].long }}
            </span>

            <p v-if="item.synopsis" class="synopsis">{{ item.synopsis }}</p>
            <p v-if="item.notes" class="notes"><strong>Notes:</strong> {{ item.notes }}</p>

            <dl v-if="edition.length" class="edition">
              <template v-for="row in edition" :key="row.label">
                <dt>{{ row.label }}</dt>
                <dd>{{ row.value }}</dd>
              </template>
            </dl>

            <div class="links">
              <span class="muted">Read more:</span>
              <a v-for="link in links" :key="link.label" :href="link.url" target="_blank" rel="noopener">{{ link.label }}</a>
            </div>

            <div class="book-nav">
              <button type="button" class="button button-ghost" :disabled="!hasPrev" @click="$emit('prev')" aria-label="Previous book">←</button>
              <span class="muted">{{ position }}</span>
              <button type="button" class="button button-ghost" :disabled="!hasNext" @click="$emit('next')" aria-label="Next book">→</button>
              <span class="spacer"></span>
              <button v-if="editable" type="button" class="button button-ghost" @click="editing = true">Edit</button>
            </div>
          </div>
        </article>
      </template>
    </ModalShell>
  `,
};
