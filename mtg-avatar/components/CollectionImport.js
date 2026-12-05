import { collectionStore, cardsStore } from 'store';
import { parseList, resolveItems, FORMAT_LABELS } from 'data/importer.js';
import { DEFAULT_IMPORT_NAME, GROUP_NAME_MAX } from 'data/collection.js';
import { FINISH_MARKS } from 'data/cards.js';

const PREVIEW_DELAY = 300;

// "Import list": paste a card list (Moxfield / Arena / ManaBox text, or a CSV export) or open a
// file, check what was found, name the group and add the copies to the collection in that group.
export default {
  emits: ['imported'], // (groupId)
  data() {
    return {
      open: false,
      text: '',
      groupName: DEFAULT_IMPORT_NAME,
      nameMax: GROUP_NAME_MAX,
      parsed: null,
      found: [],
      missing: [],
    };
  },
  computed: {
    copies() {
      return this.found.reduce((sum, item) => sum + item.qty, 0);
    },
    formatLabel() {
      return FORMAT_LABELS[this.parsed?.format] || '';
    },
    ready() {
      return cardsStore.status === 'ready';
    },
    canImport() {
      return this.ready && this.found.length > 0;
    },
  },
  watch: {
    text() {
      clearTimeout(this.timer);
      this.timer = setTimeout(this.preview, PREVIEW_DELAY);
    },
    ready(ready) {
      if (ready) this.preview();
    },
  },
  unmounted() {
    clearTimeout(this.timer);
    document.removeEventListener('keydown', this.onKey);
  },
  methods: {
    mark: finish => FINISH_MARKS[finish],
    show() {
      this.open = true;
      this.groupName = DEFAULT_IMPORT_NAME;
      document.addEventListener('keydown', this.onKey);
      this.$nextTick(() => this.$refs.input?.focus());
    },
    close() {
      this.open = false;
      document.removeEventListener('keydown', this.onKey);
      this.$refs.button?.focus();
    },
    reset() {
      this.text = '';
      this.parsed = null;
      this.found = [];
      this.missing = [];
    },
    onKey(event) {
      if (event.key === 'Escape') this.close();
    },
    async onFile(event) {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      this.text = await file.text();
      if (this.groupName === DEFAULT_IMPORT_NAME) this.groupName = file.name.replace(/\.[^.]+$/, '').slice(0, GROUP_NAME_MAX);
    },
    preview() {
      this.parsed = parseList(this.text);
      if (!this.ready || !this.parsed.items.length) {
        this.found = [];
        this.missing = [];
        return;
      }
      Object.assign(this, resolveItems(this.parsed.items, cardsStore.list));
    },
    importNow() {
      if (!this.canImport) return;
      const id = collectionStore.importCards(this.found, this.groupName);
      this.reset();
      this.close();
      this.$emit('imported', id);
    },
  },
  template: /*html*/`
    <button ref="button" type="button" class="btn ghost small" @click="show">⇪ Import list</button>

    <Teleport to="body">
    <div v-if="open" class="modal-backdrop" @click.self="close">
      <div class="dialog import-dialog" role="dialog" aria-modal="true" aria-label="Import a card list">
        <button type="button" class="modal-close" @click="close" aria-label="Close">✕</button>
        <h2>Import a card list</h2>
        <p class="muted small">
          One card per line, like <code>2 Katara, Bending Prodigy (TLA) 59 *F*</code> (Moxfield, Arena, ManaBox),
          or a CSV export with a header row. The copies are added to your collection, in a new group.
        </p>

        <label class="import-field">
          <span class="sr-only">Card list</span>
          <textarea ref="input" v-model="text" rows="7" spellcheck="false" placeholder="Paste a card list here…"></textarea>
        </label>
        <label class="btn ghost small import-file">
          Or open a .txt / .csv file
          <input type="file" accept=".txt,.csv,.dek,text/plain,text/csv" class="sr-only" @change="onFile" />
        </label>

        <div class="import-preview" aria-live="polite">
          <div v-if="!ready" class="spinner"></div>
          <template v-else-if="found.length">
            <p class="small">
              <strong>{{ found.length }} {{ found.length === 1 ? 'card' : 'cards' }} · {{ copies }} {{ copies === 1 ? 'copy' : 'copies' }}</strong>
              <span v-if="formatLabel" class="pill">{{ formatLabel }}</span>
            </p>
            <ul class="import-list">
              <li v-for="item in found" :key="item.card.id + item.finish">
                <img :src="item.card.image" alt="" width="30" height="42" loading="lazy" />
                <span class="import-qty">{{ item.qty }}×</span>
                <span class="import-name">{{ item.card.name }} <span v-if="mark(item.finish)" :title="item.finish">{{ mark(item.finish) }}</span></span>
                <span class="muted small">{{ item.card.set.toUpperCase() }} {{ item.card.number }}</span>
              </li>
            </ul>
          </template>
          <p v-else-if="text.trim() && parsed && !parsed.items.length" class="error small">No cards found in this text.</p>
          <p v-if="missing.length" class="banner small">
            Not found, won’t be imported: {{ missing.map(item => item.qty + '× ' + item.name).join(', ') }}
          </p>
          <p v-if="parsed && parsed.skipped.length" class="muted small">
            Skipped {{ parsed.skipped.length }} {{ parsed.skipped.length === 1 ? 'line' : 'lines' }}:
            {{ parsed.skipped.slice(0, 3).join(' · ') }}{{ parsed.skipped.length > 3 ? ' …' : '' }}
          </p>
        </div>

        <label class="field">
          <span>Group name</span>
          <input v-model="groupName" type="text" :maxlength="nameMax" />
        </label>

        <div class="action-row">
          <button type="button" class="btn" :disabled="!canImport" @click="importNow">
            Import {{ copies ? copies + (copies === 1 ? ' copy' : ' copies') : '' }}
          </button>
          <button type="button" class="btn ghost" @click="close">Cancel</button>
        </div>
      </div>
    </div>
    </Teleport>
  `,
};
