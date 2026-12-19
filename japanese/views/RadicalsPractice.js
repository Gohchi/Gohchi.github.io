// /kanji-radicals
// Build a kanji from its parts. The clue is the meaning + reading; the kanji box is split into empty
// placeholders that only show WHERE each part goes. Pick the parts from the tiles:
//   - the first placeholder (top-left) is selected; a right part fills it and selects the next empty one;
//   - tap any placeholder to fill it first;
//   - a wrong tile is marked for that placeholder, and the kanji then counts as a miss.
// Progress is kept per kanji in the `kanji-radicals` category. Data: data/radicals.js.

import MainHeader from 'components/MainHeader.js';
import SessionHistory from 'components/SessionHistory.js';
import FilterMenu, { loadSelection, saveSelection } from 'components/FilterMenu.js';
import KanjiPoolMenu from 'components/KanjiPoolMenu.js';
import InfoIcons from 'components/InfoIcons.js';
import PhraseToRuby from 'components/PhraseToRuby.js';

import template from 'templates/RadicalsPractice.js';

import { RADICALS, LAYOUTS, LOOK_ALIKE, RADICAL_ITEMS } from 'data/radicals.js';
import { feedbackMixin } from 'data/feedback.js';
import { shuffle, speak } from 'tools';
import {
  MAX_MEMORY,
  getEntry,
  getCategoryEntries,
  recordAnswer,
  getStats,
  resetProgress,
  weightedPick,
} from 'data/progress.js';

const CATEGORY = 'kanji-radicals';
const HISTORY_LIMIT = 50;
const NEXT_DELAY = 1400; // ms the finished kanji stays before the next one
const MIN_TILES = 6;
const MAX_TILES = 8;

const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
const LEVELS_KEY = 'kanji-radicals-levels';
const EXCLUDED_KEY = 'kanji-radicals-excluded';

const ALL_PARTS = Object.keys(RADICALS);

// where a placeholder is, in words (for screen readers)
const placeName = ({ x, y, w, h, frame }) => {
  if (frame) return 'outside';
  const cx = x + w / 2;
  const cy = y + h / 2;
  const row = h > 0.9 ? '' : cy < 0.4 ? 'top' : cy > 0.6 ? 'bottom' : 'middle';
  const col = w > 0.9 ? '' : cx < 0.4 ? 'left' : cx > 0.6 ? 'right' : 'center';
  return [row, col].filter(Boolean).join(' ') || 'center';
};

export default {
  mixins: [feedbackMixin],
  components: {
    MainHeader,
    SessionHistory,
    FilterMenu,
    KanjiPoolMenu,
    InfoIcons,
    PhraseToRuby,
  },
  data() {
    return {
      MAX_MEMORY,
      RADICALS,
      sessionHistory: [],

      levelOptions: LEVELS.map(level => ({ key: level, label: level })),
      selectedLevels: loadSelection(LEVELS_KEY, LEVELS).filter(l => LEVELS.includes(l)),
      excludedWords: loadSelection(EXCLUDED_KEY, []),

      target: null, // an item of RADICAL_ITEMS
      slots: [], // [{ part, rect, filled }]
      selected: 0, // index of the selected placeholder
      tiles: [], // [{ id, part, used, wrongFor: [slot indexes] }]
      shaking: null, // id of the tile that shakes
      mistakes: 0,
      revealed: false,
      done: false,

      status: '',
      statusClass: 'status',
      score: 0,
      streak: 0,
      timer: null,
      progressVersion: 0,
    };
  },
  computed: {
    levelItems() {
      if (this.selectedLevels.length === LEVELS.length) return RADICAL_ITEMS;
      return RADICAL_ITEMS.filter(({ level }) => this.selectedLevels.includes(level));
    },
    filteredItems() {
      const excluded = new Set(this.excludedWords);
      return this.levelItems.filter(({ word }) => !excluded.has(word));
    },
    memory() {
      this.progressVersion;
      return this.target ? getEntry(CATEGORY, this.target.word).memory : 0;
    },
    stats() {
      this.progressVersion;
      return getStats(CATEGORY, this.filteredItems.map(({ word }) => word));
    },
    poolItems() {
      this.progressVersion;
      const entries = Object.fromEntries(getCategoryEntries(CATEGORY));
      return this.levelItems.map(({ word, reading, meaning, level, layout }) => ({
        word, reading, meaning, level, tags: [LAYOUTS[layout].label], memory: entries[word]?.memory ?? 0,
      }));
    },
    // "休 = 亻 (person) + 木 (tree)"
    breakdown() {
      if (!this.target) return '';
      const parts = this.target.parts.map(part => `${part} (${RADICALS[part]?.meaning || '?'})`).join(' + ');
      return `${this.target.word} = ${parts}`;
    },
  },
  methods: {
    slotStyle({ x, y, w, h }) {
      return { '--x': x, '--y': y, '--w': w, '--h': h, '--s': Math.min(w, h) };
    },
    slotLabel(slot, index) {
      const where = placeName(slot.rect);
      const state = slot.filled ? `: ${slot.part}` : '';
      return `Part ${index + 1} of ${this.slots.length}, ${where}${state}`;
    },
    listen() {
      if (this.target?.reading) speak(this.target.reading);
    },
    pushHistory(entry) {
      this.sessionHistory.unshift({ ...entry, id: Date.now() + '-' + Math.random() });
      if (this.sessionHistory.length > HISTORY_LIMIT) this.sessionHistory.length = HISTORY_LIMIT;
    },

    // --- filters ---
    setLevels(levels) {
      this.selectedLevels = levels;
      saveSelection(LEVELS_KEY, levels);
      this.refreshTargetIfNeeded();
    },
    setExcluded(words) {
      this.excludedWords = words;
      saveSelection(EXCLUDED_KEY, words);
      this.refreshTargetIfNeeded();
    },
    refreshTargetIfNeeded() {
      if (!this.target || !this.filteredItems.includes(this.target)) this.newTarget();
    },

    // the needed parts (twice when used twice: 林) + look-alikes + random parts, 6 to 8 tiles
    buildTiles(parts) {
      const total = Math.min(MAX_TILES, Math.max(MIN_TILES, parts.length + 4));
      const needed = new Set(parts);
      const similar = shuffle([...new Set(LOOK_ALIKE.filter(group => group.some(part => needed.has(part))).flat())])
        .filter(part => !needed.has(part) && RADICALS[part]);
      const others = shuffle(ALL_PARTS.filter(part => !needed.has(part) && !similar.includes(part)));
      const wrong = [...similar.slice(0, 3), ...others].slice(0, total - parts.length);
      return shuffle([...parts, ...wrong]).map((part, id) => ({ id, part, used: false, wrongFor: [] }));
    },

    // --- flow ---
    clearTimer() {
      clearTimeout(this.timer);
      this.timer = null;
    },
    newTarget() {
      this.clearTimer();

      const previous = this.target?.word;
      const pool = this.filteredItems.length > 1
        ? this.filteredItems.filter(({ word }) => word !== previous)
        : this.filteredItems;
      const item = weightedPick(CATEGORY, pool, entry => entry.word);

      this.mistakes = 0;
      this.revealed = false;
      this.done = false;
      this.shaking = null;

      if (!item) {
        this.target = null;
        this.slots = [];
        this.tiles = [];
        this.status = 'No kanji in the selected pool.';
        this.statusClass = 'status bad';
        return;
      }

      this.target = item;
      const rects = LAYOUTS[item.layout].rects;
      this.slots = item.parts.map((part, i) => ({ part, rect: rects[i], filled: false }));
      this.selected = 0; // the parts are listed top-left first
      this.tiles = this.buildTiles(item.parts);
      this.status = 'Pick the part for the highlighted place.';
      this.statusClass = 'status';
    },
    selectSlot(index) {
      if (this.done || this.revealed || this.slots[index]?.filled) return;
      this.selected = index;
    },
    // the next empty placeholder after `from`, going around
    nextEmpty(from) {
      for (let step = 1; step <= this.slots.length; step++) {
        const index = (from + step) % this.slots.length;
        if (!this.slots[index].filled) return index;
      }
      return -1;
    },
    moveSelection(delta) {
      if (this.done || this.revealed) return;
      const count = this.slots.length;
      for (let step = 1; step <= count; step++) {
        const index = (this.selected + delta * step + count * step) % count;
        if (!this.slots[index].filled) return void (this.selected = index);
      }
    },
    pickTile(tile) {
      if (!tile || tile.used || this.done || this.revealed) return;
      const slot = this.slots[this.selected];
      if (!slot || slot.filled || tile.wrongFor.includes(this.selected)) return;

      if (tile.part === slot.part) {
        slot.filled = true;
        tile.used = true;
        const next = this.nextEmpty(this.selected);
        if (next === -1) return this.finish();
        this.selected = next;
        this.status = `${tile.part} · ${RADICALS[tile.part]?.meaning || ''}`;
        this.statusClass = 'status ok';
        return;
      }

      tile.wrongFor.push(this.selected);
      this.mistakes++;
      this.streak = 0;
      this.shaking = null;
      this.$nextTick(() => { this.shaking = tile.id; });
      this.flash(false, 0);
      this.status = `${tile.part} (${RADICALS[tile.part]?.meaning || '?'}) doesn't go there.`;
      this.statusClass = 'status bad';
    },
    finish() {
      const correct = this.mistakes === 0;
      this.done = true;
      recordAnswer(CATEGORY, this.target.word, correct);
      this.progressVersion++;

      if (correct) {
        this.score++;
        this.streak++;
      }
      this.flash(correct, correct ? this.streak : 0);
      this.status = `${correct ? 'Correct!' : 'Done.'} ${this.breakdown}`;
      this.statusClass = correct ? 'status ok' : 'status fair';
      this.pushHistory({
        type: 'radicals',
        prompt: this.target.word,
        detail: this.target.meaning,
        chosen: correct ? this.target.parts.join(' + ') : `${this.mistakes} wrong ${this.mistakes === 1 ? 'part' : 'parts'}`,
        correctAnswer: this.target.parts.join(' + '),
        isCorrect: correct,
      });
      this.timer = setTimeout(() => this.newTarget(), NEXT_DELAY);
    },
    reveal() {
      if (!this.target || this.done || this.revealed) return;
      this.revealed = true;
      this.slots.forEach(slot => { slot.filled = true; });
      this.tiles.forEach(tile => { if (this.target.parts.includes(tile.part)) tile.used = true; });

      recordAnswer(CATEGORY, this.target.word, false);
      this.progressVersion++;
      this.streak = 0;
      this.flash(false);
      this.pushHistory({
        type: 'radicals',
        prompt: this.target.word,
        detail: this.target.meaning,
        chosen: '(revealed)',
        correctAnswer: this.target.parts.join(' + '),
        isCorrect: false,
      });
      this.status = `Answer: ${this.breakdown}. Press Skip or Enter for the next one.`;
      this.statusClass = 'status';
    },
    resetScore() {
      this.score = 0;
      this.streak = 0;
      resetProgress(CATEGORY);
      this.progressVersion++;
      this.status = 'Score and memory reset.';
      this.statusClass = 'status';
    },

    onKey(event) {
      if (event.target.closest?.('input, textarea, select, dialog[open]')) return;
      if (/^[1-8]$/.test(event.key)) {
        this.pickTile(this.tiles[Number(event.key) - 1]);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        this.moveSelection(-1);
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        this.moveSelection(1);
      } else if (event.key === 'Enter' && (this.done || this.revealed)) {
        this.newTarget();
      } else {
        return;
      }
      event.preventDefault();
    },
  },
  mounted() {
    this.newTarget();
    document.addEventListener('keydown', this.onKey);
  },
  beforeUnmount() {
    this.clearTimer();
    document.removeEventListener('keydown', this.onKey);
  },
  template,
};
