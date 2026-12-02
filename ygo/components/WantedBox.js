import { authStore, wantedStore } from 'store';
import { sortedLists, LIST_NAME_MAX, DEFAULT_LIST_NAME } from 'data/wanted.js';

// "Looking for" box in the card dialog: which of my lists have this card,
// change the copies, or add it to another (or a new) list.
export default {
  props: {
    card: { type: Object, required: true },
    busy: Boolean, // card details still loading: wait for the full snapshot
  },
  data() {
    return { authStore, wantedStore, target: '', newName: '', q: 1, nameMax: LIST_NAME_MAX };
  },
  computed: {
    lists() {
      return sortedLists(this.wantedStore.data);
    },
    inLists() {
      return this.wantedStore.listsWith(this.card.id);
    },
    otherLists() {
      const used = new Set(this.inLists.map(entry => entry.listId));
      return this.lists.filter(list => !used.has(list.id));
    },
  },
  watch: {
    otherLists: {
      immediate: true,
      handler(lists) {
        if (!lists.some(list => list.id === this.target)) this.target = lists[0]?.id || 'new';
      },
    },
  },
  methods: {
    setQty(listId, q) {
      this.wantedStore.setItem(listId, this.card, q);
    },
    add() {
      let listId = this.target;
      if (listId === 'new') listId = this.wantedStore.addList(this.newName || DEFAULT_LIST_NAME);
      this.wantedStore.setItem(listId, this.card, this.q);
      this.newName = '';
      this.q = 1;
    },
  },
  template: /*html*/`
    <section v-if="authStore.uid" class="wanted-box">
      <p class="wanted-title"><strong>Looking for</strong></p>

      <ul v-if="inLists.length" class="wanted-in">
        <li v-for="entry in inLists" :key="entry.listId">
          <router-link to="/wanted" class="wanted-list-name">{{ entry.name }}</router-link>
          <div class="qty-controls">
            <button type="button" class="qty-btn" @click="setQty(entry.listId, entry.q - 1)" :aria-label="'One less in ' + entry.name">−</button>
            <span class="qty-value">{{ entry.q }}</span>
            <button type="button" class="qty-btn add" @click="setQty(entry.listId, entry.q + 1)" :aria-label="'One more in ' + entry.name">+</button>
          </div>
        </li>
      </ul>

      <form class="wanted-add" @submit.prevent="add">
        <select v-model="target" aria-label="List">
          <option v-for="list in otherLists" :key="list.id" :value="list.id">{{ list.name }}</option>
          <option value="new">+ New list…</option>
        </select>
        <input
          v-if="target === 'new'"
          v-model="newName"
          type="text"
          :maxlength="nameMax"
          :placeholder="'List name (e.g. Blue-Eyes deck)'"
          aria-label="New list name"
        />
        <input v-model.number="q" type="number" min="1" max="99" class="wanted-q" aria-label="Copies wanted" />
        <button type="submit" class="btn small" :disabled="busy || q < 1">{{ busy ? 'Loading card…' : inLists.length ? 'Add to list' : 'I’m looking for it' }}</button>
      </form>
    </section>
  `,
};
