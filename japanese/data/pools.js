// Registry of every practice pool. The Settings page is built from this list,
// so a new pool = one more entry in POOLS (and the same storageKey in its practice view).
//
// Each pool stores the words the user turned OFF (same keys the practice views already use),
// so words added to the data later are in the pool by default.
//
// getItems() returns plain rows: { key, word, reading, meaning, level, facet, facetShort,
//   search, memory (0-5), state ('new' | 'learning' | 'mastered'), detail,
//   locked (bool), requirement (what a locked word needs; '' when open) }

import wordsData from 'data/words.js';
import verbsData from 'data/verbs.js';
import adjectivesData from 'data/adjectives.js';
import { VERB_FORMS, FORM_LABELS } from 'data/conjugate.js';
import { MAX_MEMORY, getCategoryEntries } from 'data/progress.js';
import { unlockContext, wordStatus, requirementText } from 'data/progression.js';
import { LOCATIONS, LOCATION_GROUPS } from 'data/locations.js';
import { COLORS, COLOR_GROUPS } from 'data/colors.js';
import { ANIMALS, ANIMAL_GROUPS } from 'data/animals.js';
import { EMOTIONS, EMOTION_GROUPS } from 'data/emotions.js';
import { RADICAL_ITEMS, LAYOUT_GROUPS } from 'data/radicals.js';

import { loadSelection, saveSelection } from 'components/FilterMenu.js';

const entriesOf = category => Object.fromEntries(getCategoryEntries(category));
const answered = entry => (entry?.correct || 0) + (entry?.wrong || 0) > 0;

// parts: [[label, entry], ...]. One progress entry per mode / form the item is practiced in.
// memory = average of the parts (what the bar shows); mastered = every part is maxed.
function memoryOf(parts) {
  const values = parts.map(([, entry]) => entry?.memory ?? 0);
  const memory = Math.round(values.reduce((sum, value) => sum + value, 0) / parts.length);
  const state = !parts.some(([, entry]) => answered(entry))
    ? 'new'
    : values.every(value => value >= MAX_MEMORY) ? 'mastered' : 'learning';
  const detail = parts.map(([label], i) => `${label} ${values[i]}/${MAX_MEMORY}`).join(' · ');
  return { memory, state, detail };
}

function makeItem({ key, word, reading, meaning, level, facet = '', facets = [], parts, locked = false, requirement = '' }) {
  return {
    locked,
    requirement,
    key,
    word,
    reading,
    meaning: meaning || '',
    level: level || '',
    facet,
    facetShort: facets.find(f => f.key === facet)?.short || '',
    search: `${word} ${reading} ${meaning || ''}`.toLowerCase(),
    ...memoryOf(parts),
  };
}

const VERB_GROUPS = [
  { key: '1', label: 'Group 1 · godan', short: 'Group 1' },
  { key: '2', label: 'Group 2 · ichidan', short: 'Group 2' },
  { key: '3', label: 'Group 3 · irregular', short: 'Group 3' },
];

const ADJECTIVE_TYPES = [
  { key: 'i', label: 'い-adjectives', short: 'い' },
  { key: 'na', label: 'な-adjectives', short: 'な' },
];

export const POOLS = [
  {
    id: 'kanji',
    label: 'Kanji',
    route: '/kanji-practice',
    storageKey: 'kanji-practice-excluded',
    facetLabel: '',
    facets: [],
    getItems() {
      const byReading = entriesOf('words-kanji');
      const byMeaning = entriesOf('words-kanji-meaning');

      const ctx = unlockContext();

      return wordsData
        .filter(({ type }) => type === 'kanji')
        .map(item => {
          const { word, reading, meaning, level } = item;
          const status = wordStatus(item, ctx);
          return makeItem({
            key: word,
            word,
            reading,
            meaning,
            level,
            locked: status.locked,
            requirement: requirementText(status),
            parts: [['reading', byReading[word]], ['meaning', byMeaning[word]]],
          });
        });
    },
  },
  {
    id: 'verbs',
    label: 'Verbs',
    route: '/verbs-practice',
    storageKey: 'verbs-practice-excluded',
    facetLabel: 'Group',
    facets: VERB_GROUPS,
    getItems() {
      const entries = entriesOf('verbs');

      return verbsData.map(({ dictionary, reading, meaning, level, group }) => makeItem({
        key: dictionary,
        word: dictionary,
        reading,
        meaning,
        level,
        facet: String(group),
        facets: VERB_GROUPS,
        parts: VERB_FORMS.map(form => [FORM_LABELS[form], entries[`${dictionary}:${form}`]]),
      }));
    },
  },
  {
    id: 'adjectives',
    label: 'Adjectives',
    route: '/adjectives-practice',
    storageKey: 'adjectives-practice-excluded',
    facetLabel: 'Type',
    facets: ADJECTIVE_TYPES,
    getItems() {
      const entries = entriesOf('adjectives');

      return adjectivesData.map(({ dictionary, reading, meaning, level, type }) => makeItem({
        key: dictionary,
        word: dictionary,
        reading,
        meaning,
        level,
        facet: type,
        facets: ADJECTIVE_TYPES,
        parts: [['memory', entries[dictionary]]],
      }));
    },
  },
  {
    id: 'location',
    label: 'Location',
    route: '/location-practice',
    storageKey: 'location-practice-excluded',
    facetLabel: 'Type',
    facets: LOCATION_GROUPS,
    getItems() {
      const entries = entriesOf('location');
      return LOCATIONS.map(({ word, reading, meaning, level, group }) => makeItem({
        key: word, word, reading, meaning, level,
        facet: group, facets: LOCATION_GROUPS,
        parts: [['memory', entries[word]]],
      }));
    },
  },
  // colors, animals and emotions: same shape as location (views/VisualPractice.js)
  ...[
    { id: 'colors', label: 'Colors', items: COLORS, facets: COLOR_GROUPS, facetLabel: 'Kind' },
    { id: 'animals', label: 'Animals', items: ANIMALS, facets: ANIMAL_GROUPS, facetLabel: 'Lives in' },
    { id: 'emotions', label: 'Emotions', items: EMOTIONS, facets: EMOTION_GROUPS, facetLabel: 'Feeling' },
  ].map(({ id, label, items, facets, facetLabel }) => ({
    id,
    label,
    route: `/${id}-practice`,
    storageKey: `${id}-practice-excluded`,
    facetLabel,
    facets,
    getItems() {
      const entries = entriesOf(id);
      return items.map(({ word, reading, meaning, level, group }) => makeItem({
        key: word, word, reading, meaning, level,
        facet: group, facets,
        parts: [['memory', entries[word]]],
      }));
    },
  })),
  {
    id: 'kanji-radicals',
    label: 'Kanji radicals',
    route: '/kanji-radicals',
    storageKey: 'kanji-radicals-excluded',
    facetLabel: 'Shape',
    facets: LAYOUT_GROUPS,
    getItems() {
      const entries = entriesOf('kanji-radicals');
      return RADICAL_ITEMS.map(({ word, reading, meaning, level, layout }) => makeItem({
        key: word, word, reading, meaning, level,
        facet: layout, facets: LAYOUT_GROUPS,
        parts: [['memory', entries[word]]],
      }));
    },
  },
];

export const getPool = id => POOLS.find(pool => pool.id === id) || null;

export const getExcluded = pool => loadSelection(pool.storageKey, []);

export const saveExcluded = (pool, list) => saveSelection(pool.storageKey, list);