import GroupPicker from 'components/GroupPicker.js';
import { collectionStore, wantedStore } from 'store';
import { NO_GROUP, NO_GROUP_NAME } from 'data/collection.js';

// Wanted → "✓ Got it": I got a card I was looking for (e.g. bought in a store).
// Adds the copies to my collection (in a group) and lowers the wanted copies in this list
// (and, if ticked, in my other lists). Open it with show(listId, card).
export default {
  components: { GroupPicker },
  emits: ['done'], // (message)
  data() {
    return { open: false, listId: '', card: null, n: 1, alsoOthers: false };
  },
  computed: {
    wanted() {
      return this.card ? wantedStore.lists[this.listId]?.items[this.card.id]?.q || 0 : 0;
    },
    count() {
      return Math.max(0, Math.min(999, Math.round(Number(this.n) || 0)));
    },
    left() {
      return Math.max(0, this.wanted - this.count);
    },
    // my other lists with this card
    others() {
      return this.card ? wantedStore.listsWith(this.card.id).filter(entry => entry.listId !== this.listId) : [];
    },
    group: {
      get() {
        return collectionStore.addToGroup;
      },
      set(id) {
        collectionStore.setAddTo(id);
      },
    },
    groupName() {
      return collectionStore.groups[this.group]?.name || NO_GROUP_NAME;
    },
    owned() {
      return this.card ? collectionStore.qty(this.card.id) : 0;
    },
  },
  unmounted() {
    document.removeEventListener('keydown', this.onKey);
  },
  methods: {
    show(listId, card) {
      this.listId = listId;
      this.card = card;
      this.n = Math.max(1, this.wanted);
      this.alsoOthers = false;
      this.open = true;
      document.addEventListener('keydown', this.onKey);
      this.$nextTick(() => this.$refs.count?.select());
    },
    close() {
      this.open = false;
      document.removeEventListener('keydown', this.onKey);
    },
    onKey(event) {
      if (event.key === 'Escape') this.close();
    },
    confirm() {
      const n = this.count;
      if (!n || !this.card) return;
      // read everything first: the computed values change with the stores
      const { card, left, others, group, groupName, alsoOthers } = this;
      collectionStore.addCopies(card, n, group);
      wantedStore.setItem(this.listId, card, left);
      if (alsoOthers) {
        for (const entry of others) wantedStore.setItem(entry.listId, card, Math.max(0, entry.q - n));
      }
      const where = group === NO_GROUP ? 'your collection' : groupName;
      const list = left ? `${left} still wanted` : 'removed from the list';
      this.$emit('done', `Added ${n} ${card.name} to ${where} · ${list}.`);
      this.close();
    },
  },
  template: /*html*/`
    <Teleport to="body">
      <div v-if="open && card" class="modal-backdrop" @click.self="close">
        <form class="qr-dialog got-it-dialog" role="dialog" aria-modal="true" aria-label="Got it" @submit.prevent="confirm">
          <button type="button" class="modal-close" @click="close" aria-label="Close">✕</button>
          <h2>Got {{ card.name }}</h2>
          <img :src="card.image" :alt="card.name" width="120" height="168" class="got-it-image" />
          <p class="muted small">{{ owned ? 'You have ' + owned + ' in your collection.' : 'Not in your collection yet.' }}</p>

          <label class="field">
            <span>How many did you get?</span>
            <input ref="count" v-model.number="n" type="number" min="1" max="999" required />
          </label>

          <GroupPicker v-model="group" label="Add to collection group" />

          <p class="small">
            This list: {{ wanted }} → <strong>{{ left }}</strong> wanted
            <span v-if="!left" class="muted">(removed from the list)</span>
          </p>
          <label v-if="others.length" class="got-it-others small">
            <input v-model="alsoOthers" type="checkbox" />
            Also lower it in my other lists ({{ others.map(entry => entry.name + ' ×' + entry.q).join(', ') }})
          </label>

          <div class="action-row">
            <button type="submit" class="btn" :disabled="!count">Add to collection</button>
            <button type="button" class="btn ghost" @click="close">Cancel</button>
          </div>
        </form>
      </div>
    </Teleport>
  `,
};
