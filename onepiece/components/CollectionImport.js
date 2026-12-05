import { collectionStore } from 'store';
import { parseDeckList, resolveCodes, FORMAT_LABELS } from 'data/importer.js';
import { DEFAULT_IMPORT_NAME, GROUP_NAME_MAX } from 'data/collection.js';
import { imageUrl } from 'data/cards.js';

const PREVIEW_DELAY = 400;

// "Import deck list": paste an OP.TCG export (SIM, TOPDECK or EGMAN) or pick a .txt file,
// check what was found, name the group and add the copies to my collection in that group.
export default {
  emits: ['imported'], // (groupId)
  data() {
    return {
      open: false,
      text: '',
      groupName: DEFAULT_IMPORT_NAME,
      nameMax: GROUP_NAME_MAX,
      parsed: null, // parseDeckList()
      status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
      found: [],
      missing: [],
      sets: [],
    };
  },
  computed: {
    copies() {
      return this.found.reduce((sum, item) => sum + item.qty, 0);
    },
    formatLabel() {
      return FORMAT_LABELS[this.parsed?.format] || '';
    },
    canImport() {
      return this.status === 'ready' && this.found.length > 0;
    },
  },
  watch: {
    text() {
      clearTimeout(this.timer);
      this.timer = setTimeout(this.preview, PREVIEW_DELAY);
    },
  },
  unmounted() {
    clearTimeout(this.timer);
    document.removeEventListener('keydown', this.onKey);
  },
  methods: {
    imageUrl,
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
      this.status = 'idle';
      this.found = [];
      this.missing = [];
      this.sets = [];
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
    async preview() {
      const parsed = parseDeckList(this.text);
      this.parsed = parsed;
      this.found = [];
      this.missing = [];
      if (!parsed.items.length) {
        this.status = 'idle';
        return;
      }
      this.status = 'loading';
      const text = this.text;
      try {
        const result = await resolveCodes(parsed.items);
        if (text !== this.text) return;
        Object.assign(this, result);
        this.status = 'ready';
      } catch (error) {
        console.warn('[import] lookup failed', error);
        if (text === this.text) this.status = 'error';
      }
    },
    importNow() {
      if (!this.canImport) return;
      const id = collectionStore.importCards(this.found, this.groupName, this.sets);
      this.reset();
      this.close();
      this.$emit('imported', id);
    },
  },
  template: /*html*/`
    <button ref="button" type="button" class="btn ghost small" @click="show">⇪ Import deck list</button>

    <Teleport to="body">
    <div v-if="open" class="modal-backdrop" @click.self="close">
      <div class="qr-dialog import-dialog" role="dialog" aria-modal="true" aria-label="Import a deck list">
        <button type="button" class="modal-close" @click="close" aria-label="Close">✕</button>
        <h2>Import a deck list</h2>
        <p class="muted small">
          Paste an export from the OP.TCG app (SIM, TOPDECK or EGMAN). The copies are added to your
          collection, in a new group.
        </p>

        <label class="import-field">
          <span class="sr-only">Deck list</span>
          <textarea
            ref="input"
            v-model="text"
            rows="7"
            spellcheck="false"
            placeholder="Paste a deck list here…"
          ></textarea>
        </label>
        <label class="btn ghost small import-file">
          Or open a .txt file
          <input type="file" accept=".txt,.json,text/plain,application/json" class="sr-only" @change="onFile" />
        </label>

        <div class="import-preview" aria-live="polite">
          <div v-if="status === 'loading'" class="spinner"></div>
          <p v-else-if="status === 'error'" class="error small">Could not look the cards up. Are you offline?</p>
          <template v-else-if="status === 'ready'">
            <p class="small">
              <strong>{{ found.length }} {{ found.length === 1 ? 'card' : 'cards' }} · {{ copies }} {{ copies === 1 ? 'copy' : 'copies' }}</strong>
              <span v-if="formatLabel" class="pill small">{{ formatLabel }}</span>
            </p>
            <ul class="import-list">
              <li v-for="item in found" :key="item.card.id">
                <img :src="imageUrl(item.card.id)" alt="" width="30" height="42" loading="lazy" />
                <span class="import-qty">{{ item.qty }}×</span>
                <span class="import-name">{{ item.card.name }}</span>
                <span class="muted small">{{ item.card.id }}</span>
              </li>
            </ul>
          </template>
          <p v-else-if="text.trim() && parsed && !parsed.items.length" class="error small">No card codes found in this text.</p>
          <p v-if="missing.length" class="banner small">
            Not found, won’t be imported: {{ missing.map(item => item.qty + '× ' + item.code).join(', ') }}
          </p>
          <p v-if="parsed && parsed.skipped.length" class="muted small">
            Skipped {{ parsed.skipped.length }} {{ parsed.skipped.length === 1 ? 'line' : 'lines' }}:
            {{ parsed.skipped.slice(0, 3).join(' · ') }}{{ parsed.skipped.length > 3 ? ' …' : '' }}
          </p>
        </div>

        <label class="field import-group">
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
