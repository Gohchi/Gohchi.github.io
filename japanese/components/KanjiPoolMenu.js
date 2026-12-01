// Header button that opens a matrix of words (kanji, kana...) to include in / exclude from the practice pool.
//   items:    [{ word, reading, meaning, memory, level?, tags?, section?, locked?, needs? }]  words visible with the current filters
//             `level` (N5..N1) groups the matrix under "— N5 ———" separators, `tags` become chips that select by tag
//   sections: [{ key, label, locked, note }]  optional. When given, the matrix is grouped by `item.section` in this
//             order instead of by JLPT level. A locked section is always listed (grayed out) with its `note`,
//             which explains how to open it.
//   excluded: [word, ...]                           words the user turned OFF (v-model:excluded)
//   skipUntranslated: leaves out the words that have no `meaning` yet (kana have none by design, so it is opt-in)
//
// The list stores EXCLUDED words, so new words added to the data are in the pool by default.

import { showLocked } from 'data/show-locked.js';
import { visibleTags, isChibariyoTag } from 'data/chibariyo.js';
import { claimPopover, releasePopover, newPopoverId } from 'data/popovers.js';

export default {
  props: {
    label: {
      type: String,
      default: 'Pool',
    },
    title: String,
    items: {
      type: Array,
      default: () => [],
    },
    sections: {
      type: Array,
      default: () => [],
    },
    excluded: {
      type: Array,
      default: () => [],
    },
    skipUntranslated: Boolean,
    emptyText: {
      type: String,
      default: 'No words for the selected JLPT levels.',
    },
  },
  emits: ['update:excluded'],
  data() {
    return { open: false, popoverId: newPopoverId('pool') };
  },
  watch: {
    // opening one popover closes the others
    open(isOpen) {
      if (isOpen) claimPopover(this.popoverId, () => { this.open = false; });
      else releasePopover(this.popoverId);
    },
  },
  computed: {
    // every word the matrix can list: words with no translation yet are skipped when asked to
    candidates() {
      return this.skipUntranslated ? this.items.filter(({ meaning }) => meaning && meaning.trim()) : this.items;
    },
    // locked words are listed (grayed out) unless Settings > Display hides them.
    // Locked sections are always listed: they say what is needed to open them.
    shownItems() {
      return showLocked.on || this.sections.length ? this.candidates : this.candidates.filter(({ locked }) => !locked);
    },
    excludedSet() {
      return new Set(this.excluded);
    },
    includedCount() {
      return this.candidates.filter(({ word, locked }) => !locked && !this.excludedSet.has(word)).length;
    },
    openItems() {
      return this.candidates.filter(({ locked }) => !locked);
    },
    // what the counters compare against: with sections, only what can be picked now
    totalCount() {
      return this.sections.length ? this.openItems.length : this.shownItems.length;
    },
    // Sections in the order given; otherwise JLPT sections in N5 -> N1 order (words without a level go last).
    // No separators when no word has a level.
    groups() {
      if (this.sections.length) {
        return this.sections
          .map(section => ({
            key: section.key,
            level: section.label,
            note: section.note,
            locked: Boolean(section.locked),
            items: this.shownItems.filter(item => item.section === section.key),
          }))
          .filter(group => group.items.length);
      }

      if (!this.shownItems.some(({ level }) => level)) return [{ key: 'all', level: '', items: this.shownItems }];
      const order = ['N5', 'N4', 'N3', 'N2', 'N1'];
      const byLevel = new Map();
      this.shownItems.forEach(item => {
        const level = item.level || '';
        if (!byLevel.has(level)) byLevel.set(level, []);
        byLevel.get(level).push(item);
      });
      const rank = level => (order.includes(level) ? order.indexOf(level) : order.length);
      return [...byLevel.entries()]
        .sort(([a], [b]) => rank(a) - rank(b))
        .map(([level, items]) => ({ key: level || 'none', level, items }));
    },
    // every group of the matrix with the words its separator button controls (the open ones)
    matrixGroups() {
      return this.groups.map(group => {
        const words = group.items.filter(({ locked }) => !locked).map(({ word }) => word);
        return { ...group, words, on: words.filter(w => this.isOn(w)).length };
      });
    },
    // one chip per tag, counting only the words that can be picked (not locked)
    tagList() {
      const map = new Map();
      this.openItems.forEach(({ word, tags }) => {
        visibleTags(tags).forEach(tag => {
          if (!map.has(tag)) map.set(tag, []);
          map.get(tag).push(word);
        });
      });
      return [...map.entries()]
        .map(([tag, words]) => ({
          tag,
          words,
          on: words.filter(w => this.isOn(w)).length,
        }))
        // Chibariyo tags first, in week order (week-2 before week-10); then the biggest tags
        .sort((a, b) => {
          const aChibariyo = isChibariyoTag(a.tag);
          const bChibariyo = isChibariyoTag(b.tag);
          if (aChibariyo !== bChibariyo) return aChibariyo ? -1 : 1;
          if (aChibariyo) return a.tag.localeCompare(b.tag, undefined, { numeric: true });
          return b.words.length - a.words.length || a.tag.localeCompare(b.tag);
        });
    },
    // Chibariyo weeks sit under their own separator; the other tags follow under "Tags"
    tagGroups() {
      const chibariyoTags = this.tagList.filter(({ tag }) => isChibariyoTag(tag));
      const otherTags = this.tagList.filter(({ tag }) => !isChibariyoTag(tag));
      // a word can have several tags, so the group counts each word once
      const withWords = group => {
        const words = [...new Set(group.tags.flatMap(t => t.words))];
        return { ...group, words, on: words.filter(w => this.isOn(w)).length };
      };
      if (!chibariyoTags.length) return [withWords({ key: 'tags', label: '', tags: otherTags })];
      return [
        withWords({ key: 'chibariyo', label: 'Chibariyo', tags: chibariyoTags }),
        ...(otherTags.length ? [withWords({ key: 'tags', label: 'Tags', tags: otherTags })] : []),
      ];
    },
  },
  methods: {
    isOn(word) {
      return !this.excludedSet.has(word);
    },
    emitExcluded(list) {
      this.$emit('update:excluded', list);
    },
    toggle(word) {
      if (this.candidates.find(item => item.word === word)?.locked) return;
      this.emitExcluded(this.isOn(word)
        ? [...this.excluded, word]
        : this.excluded.filter(w => w !== word));
    },
    // The three actions only touch the visible words; excluded words from
    // other JLPT levels are kept as they are.
    selectAll() {
      const visible = new Set(this.openItems.map(({ word }) => word));
      this.emitExcluded(this.excluded.filter(w => !visible.has(w)));
    },
    selectNone() {
      this.emitExcluded([...new Set([...this.excluded, ...this.openItems.map(({ word }) => word)])]);
    },
    invert() {
      const visible = new Set(this.openItems.map(({ word }) => word));
      const hidden = this.excluded.filter(w => !visible.has(w));
      const newlyExcluded = this.openItems.filter(({ word }) => this.isOn(word)).map(({ word }) => word);
      this.emitExcluded([...hidden, ...newlyExcluded]);
    },
    // all words of the tag are in the pool -> turn them off; otherwise turn them all on
    // (a group works the same way: { words, on } of every word under its separator)
    toggleTag({ words, on }) {
      const set = new Set(words);
      this.emitExcluded(on === words.length
        ? [...new Set([...this.excluded, ...words])]
        : this.excluded.filter(w => !set.has(w)));
    },
    // under the "Chibariyo" separator the prefix is redundant: chibariyo-week-1 -> week-1
    tagLabel(tag) {
      return isChibariyoTag(tag) ? tag.replace(/^chibariyo-/, '') : tag;
    },
    cellSize(word) {
      const length = [...word].length;
      return length > 4 ? 'xl' : length > 2 ? 'long' : '';
    },
    cellTitle({ word, reading, meaning, locked, needs }) {
      return [word, reading, meaning, locked ? '🔒 ' + needs : ''].filter(Boolean).join(' · ');
    },
    // capture phase: still runs when the menu itself stops propagation
    onOutsideClick(e) {
      if (this.open && !this.$el.contains(e.target)) this.open = false;
    },
    onKeydown(e) {
      if (e.key === 'Escape') this.open = false;
    },
  },
  mounted() {
    document.addEventListener('click', this.onOutsideClick, true);
    document.addEventListener('keydown', this.onKeydown);
  },
  beforeUnmount() {
    releasePopover(this.popoverId);
    document.removeEventListener('click', this.onOutsideClick, true);
    document.removeEventListener('keydown', this.onKeydown);
  },
  template: /*html*/`
    <div class="filter-menu" @click.stop>
      <button
        type="button"
        class="filter-button"
        :class="{ open }"
        :title="title || label"
        aria-haspopup="true"
        :aria-expanded="open"
        @click="open = !open"
      >
        <span>{{ label }}</span>
        <span class="filter-count">{{ includedCount }}/{{ totalCount }}</span>
      </button>

      <div v-if="open" class="filter-popover pool-popover" role="group" :aria-label="title || label">
        <div class="filter-popover-actions pool-actions">
          <span class="pool-summary">{{ includedCount }} of {{ totalCount }} selected</span>
          <button type="button" class="filter-link" @click="selectAll">All</button>
          <button type="button" class="filter-link" @click="selectNone">None</button>
          <button type="button" class="filter-link" @click="invert">Invert</button>
        </div>

        <div v-if="tagList.length" class="pool-tags" role="group" aria-label="Select by tag">
          <template v-for="group in tagGroups" :key="group.key">
            <button
              v-if="group.label"
              type="button"
              class="pool-level pool-level-button"
              :class="{ on: group.on === group.words.length, some: group.on > 0 && group.on < group.words.length }"
              :title="(group.on === group.words.length ? 'Unselect' : 'Select') + ' every word under ' + group.label"
              @click="toggleTag(group)"
            >{{ group.label }} <small>{{ group.on }}/{{ group.words.length }}</small></button>
            <button
              v-for="t in group.tags" :key="t.tag"
              type="button"
              class="pool-tag"
              :class="{ on: t.on === t.words.length, some: t.on > 0 && t.on < t.words.length }"
              :title="'Select / deselect every word tagged ' + t.tag"
              @click="toggleTag(t)"
            >{{ tagLabel(t.tag) }} <small>{{ t.on }}/{{ t.words.length }}</small></button>
          </template>
        </div>

        <div v-if="shownItems.length" class="pool-groups">
          <section v-for="group in matrixGroups" :key="group.key" class="pool-group" :class="{ locked: group.locked }">
            <button
              v-if="group.level"
              type="button"
              class="pool-level pool-level-button"
              :class="{ on: group.words.length && group.on === group.words.length, some: group.on > 0 && group.on < group.words.length }"
              :disabled="!group.words.length"
              :title="group.words.length ? (group.on === group.words.length ? 'Unselect' : 'Select') + ' every word under ' + group.level : 'Nothing to select yet'"
              @click="toggleTag(group)"
            >{{ group.level }} <small v-if="group.words.length">{{ group.on }}/{{ group.words.length }}</small></button>
            <div v-if="group.note" class="pool-note">{{ group.note }}</div>
            <div class="pool-grid">
              <button
                v-for="item in group.items" :key="item.word"
                type="button"
                class="pool-cell"
                :class="[cellSize(item.word), { on: isOn(item.word) && !item.locked, locked: item.locked }]"
                :style="{ '--m': item.memory }"
                :title="cellTitle(item)"
                :aria-pressed="isOn(item.word) && !item.locked"
                :aria-disabled="item.locked ? 'true' : undefined"
                @click="toggle(item.word)"
              >{{ item.word }}</button>
            </div>
          </section>
        </div>
        <div v-else class="pool-empty">{{ emptyText }}</div>
      </div>
    </div>
  `,
};