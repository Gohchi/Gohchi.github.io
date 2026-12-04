import FilterSelect from 'components/FilterSelect.js';
import CodeOutput from 'components/CodeOutput.js';
import { parseField, parseFields, code, render, sweep, cleanHex } from 'data/ar-codes.js';

// Action Replay DS code builder / tester for Disgaea DS (first character slot, first item).
// The lookup tables are big, so they're loaded when the tool opens.

const STATE_KEY = 'gametracker-ar-disgaea-ds';
const NOTES_KEY = 'gametracker-ar-disgaea-ds-notes';
const IDENTITY = ['Sprite', 'Class', 'Portrait', 'PortraitOffset'];
const EXTRA_PORTRAIT_OFFSET = '1C';

const defaults = () => ({
  tab: 'character',
  labels: true,
  sprite: '001',
  klass: '000',
  portrait: '00',
  extraPortrait: false,
  include: { sprite: true, klass: true, portrait: true },
  stats: {},  // { fieldName: value } for the stat fields that are on
  item: { icon: '01', fields: {} },
  sweep: { start: '221D10E0', count: 16, step: 1, value: '0' },
});

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STATE_KEY));
    return saved ? { ...defaults(), ...saved } : defaults();
  } catch {
    return defaults();
  }
}

export default {
  components: { FilterSelect, CodeOutput },
  data: () => ({
    data: null,
    error: '',
    state: loadState(),
    statQuery: '',
    notes: localStorage.getItem(NOTES_KEY) || '',
  }),
  async created() {
    try {
      this.data = await import('data/disgaea-ds-ar.js');
    } catch (error) {
      console.error(error);
      this.error = 'Could not load the code tables.';
    }
  },
  computed: {
    tabs() {
      return [
        { key: 'character', label: 'Character' },
        { key: 'item', label: 'Item' },
        { key: 'sweep', label: 'Address sweep' },
        { key: 'notes', label: 'Notes' },
      ];
    },
    base() {
      return this.data.BASE_CHARACTER;
    },
    portraits() {
      return this.state.extraPortrait ? this.data.CHARACTER_PORTRAITS_EXTRA : this.data.CHARACTER_PORTRAITS;
    },
    statFields() {
      return parseFields(this.base).filter(field => !IDENTITY.includes(field.name));
    },
    visibleStats() {
      const q = this.statQuery.trim().toLowerCase();
      return q ? this.statFields.filter(f => f.name.toLowerCase().includes(q) || f.address.toLowerCase().includes(q)) : this.statFields;
    },
    characterLines() {
      const { state, data } = this;
      const field = name => parseField(name, this.base[name]);
      const lines = [];
      if (state.include.sprite) lines.push({ label: `Sprite: ${data.CHARACTER_SPRITES[state.sprite] ?? '?'}`, line: code(field('Sprite'), state.sprite) });
      if (state.include.klass) lines.push({ label: `Class: ${data.CHARACTER_CLASSES[state.klass] ?? '?'}`, line: code(field('Class'), state.klass) });
      if (state.include.portrait) {
        if (state.extraPortrait) lines.push({ label: 'Portrait offset: extra portraits', line: code(field('PortraitOffset'), EXTRA_PORTRAIT_OFFSET) });
        lines.push({ label: `Portrait: ${this.portraits[state.portrait] ?? '?'}`, line: code(field('Portrait'), state.portrait) });
      }
      for (const f of this.statFields) {
        if (f.name in state.stats) lines.push({ label: f.name, line: code(f, state.stats[f.name]) });
      }
      return lines;
    },
    itemFields() {
      return parseFields(this.data.BASE_ITEM).filter(field => field.name !== 'Icon');
    },
    itemLines() {
      const { item } = this.state;
      const lines = [{ label: `Icon: ${this.data.ITEM_ICONS[item.icon] ?? '?'}`, line: code(parseField('Icon', this.data.BASE_ITEM.Icon), item.icon) }];
      for (const f of this.itemFields) {
        if (f.name in item.fields) lines.push({ label: f.name, line: code(f, item.fields[f.name]) });
      }
      return lines;
    },
    sweepLines() {
      const s = this.state.sweep;
      const count = Math.min(Math.max(parseInt(s.count, 10) || 1, 1), 256);
      const step = Math.min(Math.max(parseInt(s.step, 10) || 1, 1), 4096);
      return sweep({ start: s.start, count, step, value: s.value });
    },
    sweepWidth() {
      return parseField('', cleanHex(this.state.sweep.start).padStart(8, '0')).bits;
    },
  },
  watch: {
    state: {
      deep: true,
      handler(state) {
        localStorage.setItem(STATE_KEY, JSON.stringify(state));
      },
    },
    notes(notes) {
      localStorage.setItem(NOTES_KEY, notes);
    },
    'state.extraPortrait'() {
      // the two portrait tables use different ids
      const first = Object.keys(this.portraits).sort((a, b) => parseInt(a, 16) - parseInt(b, 16))[0];
      if (!(this.state.portrait in this.portraits)) this.state.portrait = first;
    },
  },
  methods: {
    render,
    toggleStat(field) {
      if (field.name in this.state.stats) delete this.state.stats[field.name];
      else this.state.stats[field.name] = field.defaultValue || '0';
    },
    toggleItemField(field) {
      const fields = this.state.item.fields;
      if (field.name in fields) delete fields[field.name];
      else fields[field.name] = field.defaultValue || '0';
    },
    applyPreset(name) {
      const preset = this.data.CHARACTERS[name];
      if (!preset) return;
      this.state.sprite = preset.Sprite;
      this.state.klass = preset.Class;
      this.state.extraPortrait = false;
      this.state.portrait = preset.Portrait;
    },
    clearStats() {
      this.state.stats = {};
    },
    reset() {
      if (confirm('Reset every field of the code builder?')) this.state = defaults();
    },
  },
  template: /*html*/`
    <section class="section tool">
      <div v-if="error" class="empty"><p>{{ error }}</p></div>
      <div v-else-if="!data" class="empty"><div class="spinner"></div></div>

      <template v-else>
        <div class="toolbar">
          <div class="chips" role="tablist" aria-label="Tool">
            <button
              v-for="t in tabs"
              :key="t.key"
              type="button"
              role="tab"
              class="chip-button"
              :class="{ active: state.tab === t.key }"
              :aria-selected="state.tab === t.key"
              @click="state.tab = t.key"
            >{{ t.label }}</button>
          </div>
          <span class="spacer"></span>
          <label v-if="state.tab !== 'notes'" class="toggle"><input v-model="state.labels" type="checkbox"> Labels</label>
          <button type="button" class="button button-ghost button-small" @click="reset">Reset</button>
        </div>

        <!-- Character -->
        <div v-if="state.tab === 'character'" class="tool-grid">
          <div class="tool-panel">
            <h3>Identity</h3>
            <label class="field">
              <span>Preset</span>
              <select @change="applyPreset($event.target.value); $event.target.value = ''">
                <option value="">Choose a preset…</option>
                <option v-for="(_, name) in data.CHARACTERS" :key="name" :value="name">{{ name }}</option>
              </select>
            </label>
            <div class="identity">
              <label class="include"><input v-model="state.include.sprite" type="checkbox" aria-label="Include sprite"></label>
              <FilterSelect v-model="state.sprite" :options="data.CHARACTER_SPRITES" label="Sprite" />
            </div>
            <div class="identity">
              <label class="include"><input v-model="state.include.klass" type="checkbox" aria-label="Include class"></label>
              <FilterSelect v-model="state.klass" :options="data.CHARACTER_CLASSES" label="Class / Title" />
            </div>
            <div class="identity">
              <label class="include"><input v-model="state.include.portrait" type="checkbox" aria-label="Include portrait"></label>
              <FilterSelect v-model="state.portrait" :options="portraits" label="Portrait" />
            </div>
            <label class="toggle"><input v-model="state.extraPortrait" type="checkbox"> Extra portraits (Geo symbols, Disgaea 2 cast…)</label>
          </div>

          <div class="tool-panel">
            <h3>Stats &amp; fields <small class="muted">{{ Object.keys(state.stats).length }} on</small></h3>
            <div class="row">
              <input v-model="statQuery" type="search" class="search" placeholder="Search fields or addresses…" aria-label="Search fields">
              <button type="button" class="button button-ghost button-small" :disabled="!Object.keys(state.stats).length" @click="clearStats">Clear</button>
            </div>
            <ul class="field-list">
              <li v-for="f in visibleStats" :key="f.name" :class="{ on: f.name in state.stats }">
                <label class="field-toggle">
                  <input type="checkbox" :checked="f.name in state.stats" @change="toggleStat(f)">
                  <span>{{ f.name }}</span>
                  <code class="muted">{{ f.address }} · {{ f.bits }}-bit</code>
                </label>
                <input
                  v-if="f.name in state.stats"
                  v-model="state.stats[f.name]"
                  class="hex"
                  :maxlength="f.width"
                  spellcheck="false"
                  :aria-label="f.name + ' value (hex)'"
                >
              </li>
            </ul>
          </div>

          <div class="tool-panel tool-output">
            <h3>Codes <small class="muted">{{ characterLines.length }}</small></h3>
            <CodeOutput :code="render(characterLines, state.labels)" :rows="12" />
          </div>
        </div>

        <!-- Item -->
        <div v-else-if="state.tab === 'item'" class="tool-grid">
          <div class="tool-panel">
            <h3>First item</h3>
            <FilterSelect v-model="state.item.icon" :options="data.ITEM_ICONS" label="Icon" />
            <ul class="field-list">
              <li v-for="f in itemFields" :key="f.name" :class="{ on: f.name in state.item.fields }">
                <label class="field-toggle">
                  <input type="checkbox" :checked="f.name in state.item.fields" @change="toggleItemField(f)">
                  <span>{{ f.name }}</span>
                  <code class="muted">{{ f.address }} · {{ f.bits }}-bit</code>
                </label>
                <input
                  v-if="f.name in state.item.fields"
                  v-model="state.item.fields[f.name]"
                  class="hex"
                  :maxlength="f.width"
                  spellcheck="false"
                  :aria-label="f.name + ' value (hex)'"
                >
              </li>
            </ul>
            <p class="hint">Rarity 00 = Legendary · Specialist slots: up to 4.</p>
          </div>
          <div class="tool-panel tool-output">
            <h3>Codes</h3>
            <CodeOutput :code="render(itemLines, state.labels)" :rows="8" />
          </div>
        </div>

        <!-- Sweep: write the same value to consecutive addresses, to find what an address does -->
        <div v-else-if="state.tab === 'sweep'" class="tool-grid">
          <div class="tool-panel">
            <h3>Address sweep</h3>
            <p class="hint">Writes one value to a run of addresses, to find out what each one does. The first digit sets the width (0 = 32-bit, 1 = 16-bit, 2 = 8-bit): now {{ sweepWidth }}-bit.</p>
            <div class="form-row">
              <label class="field">
                <span>Start (type + address)</span>
                <input v-model="state.sweep.start" class="hex" maxlength="8" spellcheck="false">
              </label>
              <label class="field field-narrow">
                <span>Value (hex)</span>
                <input v-model="state.sweep.value" class="hex" maxlength="8" spellcheck="false">
              </label>
            </div>
            <div class="form-row">
              <label class="field field-narrow">
                <span>Codes</span>
                <input v-model.number="state.sweep.count" type="number" min="1" max="256">
              </label>
              <label class="field field-narrow">
                <span>Step (bytes)</span>
                <input v-model.number="state.sweep.step" type="number" min="1" max="4096">
              </label>
            </div>
          </div>
          <div class="tool-panel tool-output">
            <h3>Codes <small class="muted">{{ sweepLines.length }}</small></h3>
            <CodeOutput :code="render(sweepLines, state.labels)" :rows="16" />
          </div>
        </div>

        <!-- Notes -->
        <div v-else class="tool-panel">
          <h3>Notes</h3>
          <p class="hint">What you found while testing (saved in this browser).</p>
          <textarea v-model="notes" class="notes-area" rows="14" spellcheck="false" placeholder="e.g. 121D1098 0C58 → Prinny actor sprite"></textarea>
        </div>
      </template>
    </section>
  `,
};
