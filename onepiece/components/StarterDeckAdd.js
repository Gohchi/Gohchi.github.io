import { collectionStore } from 'store';
import { deckCards } from 'data/starterDecks.js';
import { GROUP_NAME_MAX } from 'data/collection.js';

// Collection → Sets on a starter deck: "📦 Add the whole starter deck". Lists the box's cards
// with their copies (data/starterDecks.js), which can be changed, and adds them all to a new
// group named after the deck (one save).
export default {
  props: {
    deck: { type: Object, required: true }, // the source: { id, name }
    cards: { type: Array, required: true }, // the deck's cards (from the API)
  },
  emits: ['added'], // (message)
  data() {
    return {
      collectionStore,
      open: false,
      status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
      rows: [], // [{ card, qty }]
      missing: [],
      groupName: '',
      nameMax: GROUP_NAME_MAX,
    };
  },
  computed: {
    total() {
      return this.rows.reduce((sum, row) => sum + (Number(row.qty) || 0), 0);
    },
  },
  unmounted() {
    document.removeEventListener('keydown', this.onKey);
  },
  methods: {
    async show() {
      this.open = true;
      this.groupName = `${this.deck.id} · ${this.deck.name}`.slice(0, GROUP_NAME_MAX);
      document.addEventListener('keydown', this.onKey);
      this.status = 'loading';
      try {
        const { items, missing } = await deckCards(this.deck.id, this.cards);
        this.rows = items.map(item => ({ ...item }));
        this.missing = missing;
        this.status = 'ready';
      } catch {
        this.status = 'error';
      }
    },
    close() {
      this.open = false;
      document.removeEventListener('keydown', this.onKey);
      this.$refs.button?.focus();
    },
    onKey(event) {
      if (event.key === 'Escape') this.close();
    },
    add() {
      if (!this.total) return;
      const name = this.groupName.trim() || this.deck.id;
      const items = this.rows.map(row => ({ card: row.card, qty: Math.max(0, Math.min(99, Number(row.qty) || 0)) }));
      this.collectionStore.importCards(items, name);
      this.$emit('added', `Added ${this.total} cards to “${name}”.`);
      this.close();
    },
  },
  template: /*html*/`
    <button ref="button" type="button" class="btn small" @click="show">📦 Add the whole starter deck</button>

    <Teleport to="body">
      <div v-if="open" class="modal-backdrop" @click.self="close">
        <form class="qr-dialog deck-add-dialog" role="dialog" aria-modal="true" :aria-label="'Add ' + deck.name" @submit.prevent="add">
          <button type="button" class="modal-close" @click="close" aria-label="Close">✕</button>
          <h2>Add {{ deck.id }}</h2>
          <p class="muted small">The cards of a {{ deck.name }} box. Change the copies if yours is different.</p>

          <div v-if="status === 'loading'" class="spinner"></div>
          <p v-else-if="status === 'error'" class="error small" role="alert">Could not load the cards. Are you offline?</p>

          <template v-else-if="status === 'ready'">
            <label class="field">
              <span>New group</span>
              <input v-model="groupName" type="text" :maxlength="nameMax" required />
            </label>

            <ul class="deck-add-list">
              <li v-for="row in rows" :key="row.card.id" class="deck-add-row">
                <img :src="row.card.image" :alt="row.card.name" width="300" height="419" loading="lazy" decoding="async" />
                <span class="deck-add-name">
                  <strong>{{ row.card.name }}</strong>
                  <span class="muted small">{{ row.card.id }}</span>
                </span>
                <input v-model.number="row.qty" type="number" min="0" max="99" :aria-label="'Copies of ' + row.card.name" />
              </li>
            </ul>
            <p v-if="missing.length" class="small error">Not found (skipped): {{ missing.join(', ') }}</p>

            <div class="action-row">
              <button type="submit" class="btn" :disabled="!total">Add {{ total }} {{ total === 1 ? 'card' : 'cards' }}</button>
              <button type="button" class="btn ghost" @click="close">Cancel</button>
            </div>
          </template>
        </form>
      </div>
    </Teleport>
  `,
};
