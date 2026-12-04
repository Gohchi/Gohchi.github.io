import ProgressBar from 'components/ProgressBar.js';
import SourceLinks from 'components/SourceLinks.js';
import { progressStore } from 'store';

const fold = value => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Things to do / unlock: tick them off, filter, search.
export default {
  components: { ProgressBar, SourceLinks },
  props: {
    gameId: { type: String, required: true },
    section: { type: Object, required: true },
  },
  data: () => ({ progressStore, query: '', filter: 'all' }),
  computed: {
    stats() {
      return this.progressStore.sectionStats(this.gameId, this.section);
    },
    filters() {
      const { done, total } = this.stats;
      return [
        { key: 'all', label: 'All', count: total },
        { key: 'todo', label: 'To do', count: total - done },
        { key: 'done', label: 'Done', count: done },
      ];
    },
    visible() {
      const q = fold(this.query).trim();
      return this.section.items.filter(item => {
        const done = this.isDone(item);
        if (this.filter === 'todo' && done) return false;
        if (this.filter === 'done' && !done) return false;
        return !q || fold([item.name, item.how, item.effect, item.quest, item.when, ...(item.tags || [])].join(' ')).includes(q);
      });
    },
  },
  watch: {
    'section.id'() {
      this.query = '';
      this.filter = 'all';
    },
  },
  methods: {
    isDone(item) {
      return !!this.progressStore.value(this.gameId, this.section.id, item.id);
    },
    toggle(item) {
      this.progressStore.toggle(this.gameId, this.section.id, item.id);
    },
    tagClass(tag) {
      return 'tag-' + tag.toLowerCase().replace(/\s+/g, '-');
    },
  },
  template: /*html*/`
    <section class="section">
      <div class="section-head">
        <ProgressBar :done="stats.done" :total="stats.total" />
        <p v-if="section.intro" class="intro">{{ section.intro }}</p>
        <SourceLinks :sources="section.sources" />
      </div>

      <div class="toolbar">
        <div class="chips" role="tablist" aria-label="Filter">
          <button
            v-for="f in filters"
            :key="f.key"
            type="button"
            role="tab"
            class="chip-button"
            :class="{ active: filter === f.key }"
            :aria-selected="filter === f.key"
            @click="filter = f.key"
          >{{ f.label }} <span class="count">{{ f.count }}</span></button>
        </div>
        <input v-model="query" type="search" class="search" placeholder="Search…" aria-label="Search this section">
      </div>

      <ul v-if="visible.length" class="checklist">
        <li v-for="item in visible" :key="item.id" :class="{ done: isDone(item) }">
          <label>
            <input type="checkbox" :checked="isDone(item)" @change="toggle(item)">
            <span class="check" aria-hidden="true"></span>
            <span class="entry">
              <span class="entry-name">
                {{ item.name }}
                <span v-for="tag in item.tags || []" :key="tag" class="tag" :class="tagClass(tag)">{{ tag }}</span>
              </span>
              <span class="entry-how">{{ item.how }}</span>
              <span v-if="item.effect" class="entry-meta">Effect: {{ item.effect }}</span>
              <span v-if="item.quest" class="entry-meta">Quest: “{{ item.quest }}”<template v-if="item.when"> · {{ item.when }}</template></span>
              <span v-if="item.alt" class="entry-alt">⚠ {{ item.alt }}</span>
            </span>
          </label>
        </li>
      </ul>
      <div v-else class="empty">
        <p>{{ query ? 'Nothing matches “' + query + '”.' : filter === 'done' ? 'Nothing done here yet.' : 'All done here! 🎉' }}</p>
      </div>
    </section>
  `,
};
