import { collectionStore } from 'store';
import { NO_GROUP, NO_GROUP_NAME, GROUP_NAME_MAX, qtyIn, sortedGroups } from 'data/collection.js';

// Folder view of my collection (owner only): folders on the left ("No group" + my groups),
// the cards of the open folder on the right. Move cards by dragging a card onto a folder
// (desktop) or by selecting cards and using "Move to…" (any device, also phones).
export default {
  props: {
    cards: { type: Array, required: true }, // every card of the collection (data/collection.js fromEntry)
    folder: { type: String, default: NO_GROUP }, // v-model:folder
  },
  emits: ['update:folder', 'open'],
  data() {
    return {
      collectionStore,
      noGroup: NO_GROUP,
      nameMax: GROUP_NAME_MAX,
      selected: [], // card ids
      target: '',
      amount: 'all', // 'all' | 'one'
      dragId: '',
      dropOn: '', // folder under the dragged card
      ask: null, // { cardId, name, from, to, max, n }: "move how many?"
      renaming: '',
      renameText: '',
      newName: '',
      confirmDelete: '',
      notice: '',
    };
  },
  computed: {
    folders() {
      const entries = this.collectionStore.cards;
      const count = id => Object.values(entries).reduce((sum, entry) => sum + qtyIn(entry, id), 0);
      return [
        { id: NO_GROUP, name: NO_GROUP_NAME, system: true, copies: count(NO_GROUP) },
        ...sortedGroups(this.collectionStore.data).map(group => ({ ...group, copies: count(group.id) })),
      ];
    },
    current() {
      return this.folders.find(item => item.id === this.folder) || this.folders[0];
    },
    shown() {
      return this.cards
        .map(card => ({ card, n: qtyIn(this.collectionStore.cards[card.id], this.current.id) }))
        .filter(item => item.n > 0);
    },
    targets() {
      return this.folders.filter(item => item.id !== this.current.id);
    },
    allSelected() {
      return this.shown.length > 0 && this.selected.length === this.shown.length;
    },
  },
  watch: {
    'current.id'() {
      this.selected = [];
      this.target = '';
    },
    // a deleted folder: back to "No group"
    folders(list) {
      if (!list.some(item => item.id === this.folder)) this.$emit('update:folder', NO_GROUP);
    },
  },
  methods: {
    open(id) {
      this.$emit('update:folder', id);
      this.notice = '';
    },
    toggle(id) {
      this.selected = this.selected.includes(id) ? this.selected.filter(item => item !== id) : [...this.selected, id];
    },
    toggleAll() {
      this.selected = this.allSelected ? [] : this.shown.map(item => item.card.id);
    },
    say(text) {
      this.notice = text;
      clearTimeout(this.noticeTimer);
      this.noticeTimer = setTimeout(() => { this.notice = ''; }, 4000);
    },
    folderName(id) {
      return this.folders.find(item => item.id === id)?.name || NO_GROUP_NAME;
    },
    moveSelected() {
      if (!this.target || !this.selected.length) return;
      let moved = 0;
      for (const id of this.selected) {
        moved += this.collectionStore.moveCopies(id, this.current.id, this.target, this.amount === 'one' ? 1 : Infinity);
      }
      this.say(`Moved ${moved} ${moved === 1 ? 'copy' : 'copies'} to ${this.folderName(this.target)}.`);
      this.selected = [];
    },
    // --- drag and drop (desktop) ---
    onDragStart(event, card) {
      this.dragId = card.id;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', card.id);
    },
    onDragEnd() {
      this.dragId = '';
      this.dropOn = '';
    },
    onDragOver(event, folder) {
      if (!this.dragId || folder.id === this.current.id) return;
      event.preventDefault();
      this.dropOn = folder.id;
    },
    onDrop(event, folder) {
      event.preventDefault();
      const cardId = this.dragId || event.dataTransfer.getData('text/plain');
      this.onDragEnd();
      if (!cardId || folder.id === this.current.id) return;
      const max = qtyIn(this.collectionStore.cards[cardId], this.current.id);
      if (!max) return;
      const card = this.cards.find(item => item.id === cardId);
      if (max === 1) return this.finishMove(cardId, folder.id, 1);
      this.ask = { cardId, name: card?.name || cardId, to: folder.id, max, n: max };
      this.$nextTick(() => this.$refs.askInput?.select());
    },
    finishMove(cardId, to, n) {
      const moved = this.collectionStore.moveCopies(cardId, this.current.id, to, n);
      if (moved) this.say(`Moved ${moved} ${moved === 1 ? 'copy' : 'copies'} to ${this.folderName(to)}.`);
      this.ask = null;
    },
    // --- folders ---
    addFolder() {
      const id = this.collectionStore.addGroup(this.newName);
      this.newName = '';
      this.open(id);
    },
    startRename(folder) {
      this.renaming = folder.id;
      this.renameText = folder.name;
      this.$nextTick(() => this.$refs.renameInput?.[0]?.select());
    },
    saveRename() {
      if (this.renaming) this.collectionStore.renameGroup(this.renaming, this.renameText);
      this.renaming = '';
    },
    removeFolder(folder) {
      this.collectionStore.deleteGroup(folder.id);
      this.confirmDelete = '';
      this.say(`“${folder.name}” deleted: its cards are back in ${NO_GROUP_NAME}.`);
    },
  },
  template: /*html*/`
    <div class="folder-board">
      <aside class="folder-list" aria-label="Folders">
        <ul>
          <li v-for="item in folders" :key="item.id">
            <form v-if="renaming === item.id" class="folder-rename" @submit.prevent="saveRename">
              <input ref="renameInput" v-model="renameText" type="text" :maxlength="nameMax" aria-label="Group name" @keydown.esc="renaming = ''" />
              <button type="submit" class="btn small">Save</button>
            </form>
            <button
              v-else
              type="button"
              class="folder"
              :class="{ on: item.id === current.id, drop: dropOn === item.id, system: item.system }"
              :aria-current="item.id === current.id ? 'true' : null"
              @click="open(item.id)"
              @dragover="onDragOver($event, item)"
              @dragleave="dropOn = dropOn === item.id ? '' : dropOn"
              @drop="onDrop($event, item)"
            >
              <span class="folder-icon" aria-hidden="true">{{ item.id === current.id ? '📂' : '📁' }}</span>
              <span class="folder-name">{{ item.name }}</span>
              <span class="folder-count muted small">{{ item.copies }}</span>
            </button>
          </li>
        </ul>
        <form class="folder-new" @submit.prevent="addFolder">
          <input v-model="newName" type="text" :maxlength="nameMax" placeholder="New group, e.g. Zoro deck" aria-label="New group name" />
          <button type="submit" class="btn ghost small">+ Add</button>
        </form>
      </aside>

      <section class="folder-content" :aria-label="current.name">
        <header class="folder-head">
          <h2>{{ current.name }} <span class="muted small">{{ current.copies }} {{ current.copies === 1 ? 'copy' : 'copies' }}</span></h2>
          <div v-if="!current.system" class="action-row">
            <button type="button" class="btn ghost small" @click="startRename(current)">Rename</button>
            <button v-if="confirmDelete !== current.id" type="button" class="btn ghost small" @click="confirmDelete = current.id">Delete</button>
            <template v-else>
              <button type="button" class="btn small danger" @click="removeFolder(current)">Delete group</button>
              <button type="button" class="btn ghost small" @click="confirmDelete = ''">Cancel</button>
            </template>
          </div>
          <p v-else class="muted small">Every copy that isn’t in another group. It can’t be renamed or deleted.</p>
        </header>

        <div v-if="shown.length" class="move-bar">
          <label class="move-all small">
            <input type="checkbox" :checked="allSelected" @change="toggleAll" /> Select all
          </label>
          <template v-if="selected.length">
            <span class="small"><strong>{{ selected.length }}</strong> selected</span>
            <select v-model="amount" aria-label="How many copies">
              <option value="all">All copies</option>
              <option value="one">1 copy</option>
            </select>
            <select v-model="target" aria-label="Move to">
              <option value="" disabled>Move to…</option>
              <option v-for="item in targets" :key="item.id" :value="item.id">{{ item.name }}</option>
            </select>
            <button type="button" class="btn small" :disabled="!target" @click="moveSelected">Move</button>
          </template>
          <span v-else class="muted small folder-tip">Drag a card onto a folder, or select cards to move them.</span>
        </div>
        <p v-if="notice" class="ok small" role="status">{{ notice }}</p>

        <p v-if="!shown.length" class="empty small">
          {{ current.system ? 'Every card is in a group.' : 'Empty. Drag cards here, or select them in another folder and use “Move to…”.' }}
        </p>
        <div v-else class="folder-grid">
          <div
            v-for="item in shown" :key="item.card.id"
            class="folder-card"
            :class="{ picked: selected.includes(item.card.id), dragging: dragId === item.card.id }"
            draggable="true"
            @dragstart="onDragStart($event, item.card)"
            @dragend="onDragEnd"
          >
            <button type="button" class="folder-card-image" @click="$emit('open', item.card)" :aria-label="'Open ' + item.card.name">
              <img :src="item.card.image" :alt="item.card.name" loading="lazy" decoding="async" width="300" height="419" draggable="false" />
              <span class="qty-badge" :data-qty="Math.min(item.n, 5)">×{{ item.n }}</span>
            </button>
            <label class="folder-card-pick">
              <input type="checkbox" :checked="selected.includes(item.card.id)" @change="toggle(item.card.id)" />
              <span class="folder-card-name" :title="item.card.name">{{ item.card.name }}</span>
            </label>
          </div>
        </div>
      </section>

      <Teleport to="body">
        <div v-if="ask" class="modal-backdrop" @click.self="ask = null">
          <form class="qr-dialog" role="dialog" aria-modal="true" aria-label="Move copies" @submit.prevent="finishMove(ask.cardId, ask.to, ask.n)">
            <h2>Move {{ ask.name }}</h2>
            <label class="field">
              <span>How many to {{ folderName(ask.to) }}? ({{ ask.max }} in {{ current.name }})</span>
              <input ref="askInput" v-model.number="ask.n" type="number" min="1" :max="ask.max" />
            </label>
            <div class="action-row">
              <button type="submit" class="btn" :disabled="!(ask.n >= 1)">Move</button>
              <button type="button" class="btn ghost" @click="ask = null">Cancel</button>
            </div>
          </form>
        </div>
      </Teleport>
    </div>
  `,
};
