import { collectionStore, cardsStore } from 'store';
import { GROUP_NAME_MAX } from 'data/collection.js';
import { FINISH_MARKS } from 'data/cards.js';
import { colorGroup } from 'data/jumpstart.js';

// All cards → "📦 Add a Jumpstart pack" (owner): pick one of the Jumpstart half-decks
// (data/jumpstart.js), check its 20 cards (+ the theme's front card), change the copies
// if yours is different, and add them all to a new group named after the pack (one save).
export default {
  props: {
    deckId: { type: String, default: '' }, // preselected pack (the Jumpstart filter)
  },
  emits: ['added'], // (message, groupId)
  data() {
    return {
      collectionStore,
      cardsStore,
      open: false,
      picked: '',
      rows: [], // [{ card, finish, qty, have }]
      missing: [], // card names not in the card data
      withFront: true,
      groupName: '',
      nameMax: GROUP_NAME_MAX,
    };
  },
  computed: {
    deck() {
      return this.cardsStore.deck(this.picked);
    },
    deckGroups() {
      const groups = new Map();
      for (const deck of this.cardsStore.decks) {
        const name = colorGroup(deck.colors);
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name).push(deck);
      }
      return [...groups].map(([name, decks]) => ({ name, decks }));
    },
    front() {
      return this.deck?.front ? this.cardsStore.byId[this.deck.front] || null : null;
    },
    total() {
      return this.rows.reduce((sum, row) => sum + (Number(row.qty) || 0), 0) + (this.front && this.withFront ? 1 : 0);
    },
  },
  watch: {
    picked() {
      this.fill();
    },
  },
  unmounted() {
    document.removeEventListener('keydown', this.onKey);
  },
  methods: {
    mark: finish => FINISH_MARKS[finish],
    show() {
      this.open = true;
      document.addEventListener('keydown', this.onKey);
      const start = this.cardsStore.deck(this.deckId) ? this.deckId : this.picked || this.cardsStore.decks[0]?.id || '';
      if (start === this.picked) this.fill();
      else this.picked = start;
      this.$nextTick(() => this.$refs.select?.focus());
    },
    close() {
      this.open = false;
      document.removeEventListener('keydown', this.onKey);
      this.$refs.button?.focus();
    },
    onKey(event) {
      if (event.key === 'Escape') this.close();
    },
    // the pack's cards with their copies (lands repeat: "6× Island")
    fill() {
      const deck = this.deck;
      this.rows = [];
      this.missing = [];
      if (!deck) return;
      this.groupName = `Jumpstart · ${deck.name}`.slice(0, GROUP_NAME_MAX);
      for (const item of deck.cards) {
        const card = this.cardsStore.byId[item.id];
        if (!card) {
          this.missing.push(`${item.name} (${item.set.toUpperCase()} ${item.number})`);
          continue;
        }
        const finish = card.finishes.includes(item.finish) ? item.finish : card.finishes[0];
        this.rows.push({ card, finish, qty: item.qty, have: this.collectionStore.qty(card.id, finish) });
      }
    },
    add() {
      if (!this.total || !this.deck) return;
      const name = this.groupName.trim() || this.deck.name;
      const items = this.rows.map(row => ({ card: row.card, finish: row.finish, qty: Math.max(0, Math.min(99, Number(row.qty) || 0)) }));
      if (this.front && this.withFront) items.push({ card: this.front, finish: this.front.finishes[0], qty: 1 });
      const total = this.total;
      const id = this.collectionStore.importCards(items, name);
      this.$emit('added', `Added ${total} ${total === 1 ? 'card' : 'cards'} to “${name}”.`, id);
      this.close();
    },
  },
  template: /*html*/`
    <button ref="button" type="button" class="btn small" :disabled="!cardsStore.decks.length" @click="show">📦 Add a Jumpstart pack</button>

    <Teleport to="body">
      <div v-if="open" class="modal-backdrop" @click.self="close">
        <form class="dialog deck-add-dialog" role="dialog" aria-modal="true" aria-label="Add a Jumpstart pack" @submit.prevent="add">
          <button type="button" class="modal-close" @click="close" aria-label="Close">✕</button>
          <h2>Add a Jumpstart pack</h2>
          <p class="muted small">The 20 cards of an Avatar Jumpstart pack. Change the copies if yours is different.</p>

          <label class="field">
            <span>Pack</span>
            <select ref="select" v-model="picked">
              <optgroup v-for="group in deckGroups" :key="group.name" :label="group.name">
                <option v-for="item in group.decks" :key="item.id" :value="item.id">{{ item.name }}</option>
              </optgroup>
            </select>
          </label>

          <template v-if="deck">
            <label class="field">
              <span>New group</span>
              <input v-model="groupName" type="text" :maxlength="nameMax" required />
            </label>

            <label v-if="front" class="deck-front small">
              <input v-model="withFront" type="checkbox" />
              <img :src="front.image" :alt="front.name" width="488" height="680" loading="lazy" decoding="async" />
              <span>Also add the “{{ front.name }}” front card</span>
            </label>

            <ul class="deck-add-list">
              <li v-for="row in rows" :key="row.card.id + row.finish" class="deck-add-row">
                <img :src="row.card.image" :alt="row.card.name" width="488" height="680" loading="lazy" decoding="async" />
                <span class="deck-add-name">
                  <strong>{{ row.card.name }} <span v-if="mark(row.finish)" :title="row.finish">{{ mark(row.finish) }}</span></strong>
                  <span class="muted small">{{ row.card.set.toUpperCase() }} {{ row.card.number }}<template v-if="row.have"> · you have {{ row.have }}</template></span>
                </span>
                <input v-model.number="row.qty" type="number" min="0" max="99" :aria-label="'Copies of ' + row.card.name" />
              </li>
            </ul>
            <p v-if="missing.length" class="small error">Not in the card data (skipped): {{ missing.join(', ') }}</p>
          </template>

          <div class="action-row">
            <button type="submit" class="btn" :disabled="!total">Add {{ total }} {{ total === 1 ? 'card' : 'cards' }}</button>
            <button type="button" class="btn ghost" @click="close">Cancel</button>
          </div>
        </form>
      </div>
    </Teleport>
  `,
};
