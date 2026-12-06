import { useRouter } from 'vue-router';

import PhraseToRuby from 'components/PhraseToRuby.js';
import MainHeader from 'components/MainHeader.js';
import ListOfItems from 'components/ListOfItems.js';
import Sources from 'components/Sources.js';
import FilterMenu, { loadSelection, saveSelection } from 'components/FilterMenu.js';
import TopicRecommendations from 'components/TopicRecommendations.js';
import template from 'templates/Topics.js';

import { topics, LEVELS, levelOf } from 'data/topics.js';
import { getRead, markRead, unmarkRead, clearRead } from 'data/topics-read.js';

import {
  zoomStore,
} from 'store';

import { speak } from 'tools';

const LEVEL_NAMES = {
  N5: 'Beginner',
  N4: 'Elementary',
  N3: 'Intermediate',
  N2: 'Upper intermediate',
  N1: 'Advanced',
  '': 'Resources',
};
const SCOPES = [
  { key: 'title', label: 'Title' },
  { key: 'content', label: 'Content' },
];
const SCOPE_KEYS = SCOPES.map(({ key }) => key);

const LEVELS_KEY = 'topics-levels';
const SCOPE_KEY = 'topics-search-scope';

// The first tag of every topic is its category.
const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'grammar', label: 'Grammar' },
  { key: 'vocabulary', label: 'Vocabulary' },
  { key: 'kanji', label: 'Kanji' },
  { key: 'resource', label: 'Resources' },
];
const CATEGORY_KEYS = CATEGORIES.slice(1).map(({ key }) => key);
const CATEGORY_NAMES = {
  grammar: 'Grammar',
  vocabulary: 'Vocabulary',
  kanji: 'Kanji',
  resource: 'Resource',
  other: 'Topic',
};

const TYPES = {
  standard: { icon: '📖', label: 'Lesson' },
  list: { icon: '📋', label: 'List' },
  resource: { icon: '🔗', label: 'Resource' },
};

const RECOMMENDED_TOPICS = 3;

const normalize = text => String(text ?? '').toLowerCase();
const categoryOf = topic => (topic.tags || [])[0] || 'other';

// "Time — 時間" -> { main: 'Time', alt: '時間' }
function splitDash(text) {
  const value = String(text ?? '');
  const index = value.indexOf(' — ');
  return index === -1
    ? { main: value, alt: '' }
    : { main: value.slice(0, index), alt: value.slice(index + 3) };
}

// "a | b | c" -> ['a', 'b', 'c']
function splitBars(text) {
  return String(text ?? '').split(/\s+\|\s+/).map(part => part.trim()).filter(Boolean);
}

// "三時です。 (It is three o'clock.) | ..." -> [{ jp, en }, ...]
const TRANSLATION_RE = /^(.*?)\s*\(([^()]*[A-Za-z][^()]*)\)\s*$/;

function parseExamples(example) {
  return splitBars(example)
    .map(chunk => {
      const match = chunk.match(TRANSLATION_RE);
      return match
        ? { jp: match[1].trim(), en: match[2].trim() }
        : { jp: chunk, en: '' };
    })
    .filter(({ jp }) => jp);
}

// View model of a topic for the cards / the detail header
function describe(topic, read) {
  const tags = topic.tags || [];
  const category = CATEGORY_KEYS.includes(categoryOf(topic)) ? categoryOf(topic) : 'other';
  const type = TYPES[topic.type] || TYPES.standard;
  const { main, alt } = splitDash(topic.title);

  return {
    topic,
    id: topic.id,
    category,
    categoryName: CATEGORY_NAMES[category],
    level: levelOf(topic),
    icon: type.icon,
    typeLabel: type.label,
    main,
    alt,
    extraTags: tags.slice(1).filter(tag => tag !== 'list').slice(0, 3),
    read: read.includes(topic.id),
  };
}

// Everything readable inside a topic besides its title
function contentText(topic) {
  const parts = [topic.subtitle, topic.summary];

  if (typeof topic.content === 'string') {
    parts.push(topic.content);
  } else if (Array.isArray(topic.content)) {
    topic.content.forEach(({ heading, text, pattern, example, notes, mistakes }) => {
      parts.push(heading, text, pattern, example, notes);
      (mistakes || []).forEach(({ wrong, right, why }) => parts.push(wrong, right, why));
    });
  }

  if (Array.isArray(topic.items)) {
    topic.items.forEach(({ kanji, kana, meaning, notes }) => parts.push(kanji, kana, meaning, notes));
  }

  return normalize(parts.filter(Boolean).join(' '));
}

export default {
  components: {
    PhraseToRuby,
    MainHeader,
    ListOfItems,
    Sources,
    FilterMenu,
    TopicRecommendations,
  },
  props: {
    topic: String, // route param slug; undefined = show the preview list
  },
  setup() {
    const router = useRouter();
    return { router };
  },
  methods: {
    splitDash,
    splitBars,
    parseExamples,
    speak,

    selectTopic(id) {
      // remember where the list was, to come back to the same place
      if (!this.topic) this.listScroll = window.scrollY;
      this.searchOpen = false;
      this.router.push({ name: 'topics', params: { topic: id } });
    },
    backToList() {
      this.router.push({ name: 'topics' });
    },
    scrollToSection(index) {
      const el = document.getElementById('topic-section-' + index);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    resetRead() {
      if (!confirm('Clear the list of topics you have read?')) return;
      this.read = clearRead();
    },
    toggleRead() {
      if (!this.currentTopic) return;
      this.read = this.currentMeta.read ? unmarkRead(this.currentTopic.id) : markRead(this.currentTopic.id);
    },

    // --- filters ---
    setLevels(levels) {
      this.selectedLevels = levels;
      saveSelection(LEVELS_KEY, levels);
    },
    // level chips: "All" or a single level; clicking the selected level again shows all of them
    pickLevel(level) {
      if (level === 'all' || (this.selectedLevels.length === 1 && this.selectedLevels[0] === level)) {
        this.setLevels([...LEVELS]);
      } else {
        this.setLevels([level]);
      }
    },
    isLevelOn(level) {
      return level === 'all' ? !this.levelsFiltered : this.levelsFiltered && this.selectedLevels.includes(level);
    },
    setScope(scope) {
      this.searchScope = scope;
      saveSelection(SCOPE_KEY, scope);
    },
    clearFilters() {
      this.query = '';
      this.category = 'all';
      this.setLevels([...LEVELS]);
      this.setScope([...SCOPE_KEYS]);
    },
    toggleSearch() {
      this.searchOpen = !this.searchOpen;
      if (this.searchOpen) {
        this.$nextTick(() => this.$refs.searchInput && this.$refs.searchInput.focus());
      }
    },
    onSearchEnter() {
      // on mobile this closes the panel (and the keyboard); the filter stays applied
      this.$refs.searchInput && this.$refs.searchInput.blur();
      this.searchOpen = false;
    },
    onSearchEscape() {
      if (this.query) {
        this.query = '';
      } else {
        this.searchOpen = false;
      }
    },

    // --- keyboard: ← → between topics, Esc back to the list ---
    onKeydown(e) {
      if (!this.currentTopic) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (document.querySelector('dialog[open]')) return; // Esc closes the kanji dialog first

      if (e.key === 'ArrowLeft' && this.prevTopic) {
        this.selectTopic(this.prevTopic.id);
      } else if (e.key === 'ArrowRight' && this.nextTopic) {
        this.selectTopic(this.nextTopic.id);
      } else if (e.key === 'Escape') {
        this.backToList();
      }
    },
  },
  data() {
    return {
      topics,
      levels: LEVELS,
      levelNames: LEVEL_NAMES,

      read: getRead(),
      listScroll: 0,

      query: '',
      searchOpen: false, // mobile only: panel under the header
      category: 'all',
      categoryOptions: CATEGORIES,
      scopeOptions: SCOPES,
      selectedLevels: loadSelection(LEVELS_KEY, LEVELS).filter(l => LEVELS.includes(l)),
      searchScope: loadSelection(SCOPE_KEY, SCOPE_KEYS).filter(s => SCOPE_KEYS.includes(s)),

      listQuery: '', // filter inside a "list" topic
    };
  },
  computed: {
    zoomLevel() {
      return zoomStore.getZoomLevel();
    },
    // lowercase title / content text per topic, built once
    searchIndex() {
      return this.topics.map(topic => ({
        topic,
        title: normalize(topic.title),
        content: contentText(topic),
      }));
    },
    levelsFiltered() {
      return this.selectedLevels.length > 0 && this.selectedLevels.length !== LEVELS.length;
    },
    activeFilterCount() {
      return (this.query.trim() ? 1 : 0)
        + (this.levelsFiltered ? 1 : 0)
        + (this.category !== 'all' ? 1 : 0);
    },
    // search + JLPT levels (the category chips are applied on top of this)
    matchedTopics() {
      const terms = normalize(this.query).split(/\s+/).filter(Boolean);
      // nothing selected in "Search in" behaves like everything selected
      const scope = this.searchScope.length ? this.searchScope : SCOPE_KEYS;

      return this.searchIndex
        .filter(({ topic, title, content }) => {
          if (this.levelsFiltered && !this.selectedLevels.includes(levelOf(topic))) {
            return false;
          }
          if (!terms.length) return true;

          const haystack = [
            scope.includes('title') ? title : '',
            scope.includes('content') ? content : '',
          ].join(' ');

          return terms.every(term => haystack.includes(term));
        })
        .map(({ topic }) => topic);
    },
    categoryCounts() {
      const counts = { all: this.matchedTopics.length };
      CATEGORY_KEYS.forEach(key => {
        counts[key] = this.matchedTopics.filter(topic => categoryOf(topic) === key).length;
      });
      return counts;
    },
    filteredTopics() {
      if (this.category === 'all') return this.matchedTopics;
      return this.matchedTopics.filter(topic => categoryOf(topic) === this.category);
    },
    // read / total per level, over every topic (not only the filtered ones)
    levelStats() {
      const stats = {};
      [...LEVELS, ''].forEach(level => {
        const all = this.topics.filter(topic => levelOf(topic) === level);
        const read = all.filter(topic => this.read.includes(topic.id));
        stats[level] = {
          total: all.length,
          read: read.length,
          percent: all.length ? Math.round(read.length / all.length * 100) : 0,
          nextUnread: all.find(topic => !this.read.includes(topic.id)) || null,
        };
      });
      return stats;
    },
    // filtered cards, grouped by JLPT level (topics without a level go last)
    groups() {
      return [...LEVELS, '']
        .map(level => ({
          level,
          name: LEVEL_NAMES[level],
          stats: this.levelStats[level],
          cards: this.filteredTopics
            .filter(topic => levelOf(topic) === level)
            .map(topic => describe(topic, this.read)),
        }))
        .filter(group => group.cards.length);
    },
    readCount() {
      return this.topics.filter(topic => this.read.includes(topic.id)).length;
    },
    // first visit: point at the first N5 topic
    startHere() {
      if (this.readCount || this.activeFilterCount) return null;
      return this.topics.find(topic => levelOf(topic) === LEVELS[0]) || null;
    },

    // --- detail ---
    currentTopic() {
      if (!this.topic) return null;
      return this.topics.find(item => item.id === this.topic) || null;
    },
    currentMeta() {
      return this.currentTopic ? describe(this.currentTopic, this.read) : null;
    },
    // "Subtitle | with | bars" is shown as a list
    leadLines() {
      return this.currentTopic ? splitBars(this.currentTopic.subtitle) : [];
    },
    // section index for the "jump to" bar
    sections() {
      const content = this.currentTopic?.content;
      if (this.currentTopic?.type !== 'standard' || !Array.isArray(content)) return [];
      return content
        .map((section, index) => ({ index, main: splitDash(section.heading).main }))
        .filter(({ main }) => main);
    },
    visibleItems() {
      const items = this.currentTopic?.items || [];
      const query = normalize(this.listQuery).trim();
      if (!query) return items;
      return items.filter(item => normalize(Object.values(item).join(' ')).includes(query));
    },
    // previous / next stay within the topic's level (and the current filter, when it includes the topic)
    navList() {
      const level = levelOf(this.currentTopic);
      const base = this.filteredTopics.some(item => item.id === this.topic)
        ? this.filteredTopics
        : this.topics;
      return base.filter(item => levelOf(item) === level);
    },
    topicIndex() {
      return this.navList.findIndex(item => item.id === this.topic);
    },
    prevTopic() {
      return this.topicIndex > 0 ? this.navList[this.topicIndex - 1] : null;
    },
    nextTopic() {
      return this.topicIndex >= 0 && this.topicIndex < this.navList.length - 1
        ? this.navList[this.topicIndex + 1]
        : null;
    },

    // --- recommendations ---
    currentLevel() {
      return levelOf(this.currentTopic) || LEVELS[0];
    },
    nextLevel() {
      return LEVELS[LEVELS.indexOf(this.currentLevel) + 1] || '';
    },
    levelDone() {
      const stats = this.levelStats[this.currentLevel];
      return Boolean(stats && stats.total && stats.read === stats.total);
    },
    // unread topics: same level first (most shared tags first), then the next level
    recommendedTopics() {
      if (!this.currentTopic) return [];
      const currentTags = (this.currentTopic.tags || []).slice(1);
      const rank = topic => (topic.tags || []).filter(tag => currentTags.includes(tag)).length;
      const unread = level => this.topics
        .filter(topic => topic.id !== this.currentTopic.id
          && levelOf(topic) === level
          && !this.read.includes(topic.id))
        .map((topic, order) => ({ topic, order, score: rank(topic) }))
        .sort((a, b) => b.score - a.score || a.order - b.order)
        .map(({ topic }) => topic);

      return [...unread(this.currentLevel), ...(this.nextLevel ? unread(this.nextLevel) : [])]
        .slice(0, RECOMMENDED_TOPICS)
        .map(topic => describe(topic, this.read));
    },
  },
  watch: {
    topic: {
      immediate: true,
      handler(now, before) {
        this.listQuery = '';

        if (now) {
          if (this.topics.some(item => item.id === now)) this.read = markRead(now);
        } else if (before) {
          // back on the list: the router scrolls to the top, so restore after it
          this.$nextTick(() => requestAnimationFrame(() => window.scrollTo(0, this.listScroll || 0)));
        }
      },
    },
  },
  mounted() {
    window.addEventListener('keydown', this.onKeydown);
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.onKeydown);
  },
  template,
}
