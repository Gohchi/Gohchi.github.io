import { defineAsyncComponent } from 'vue';

import AppHeader from 'components/AppHeader.js';
import ProgressBar from 'components/ProgressBar.js';
import ChecklistSection from 'components/ChecklistSection.js';
import TierSection from 'components/TierSection.js';
import { progressStore } from 'store';
import { getGame } from 'data/games.js';

import template from 'templates/Game.js';

// Tools (type: 'tool' sections), loaded only when opened.
const TOOLS = {
  DisgaeaDsAr: defineAsyncComponent(() => import('components/tools/DisgaeaDsAr.js')),
};

// #/:game/:section?
export default {
  components: { AppHeader, ProgressBar, ChecklistSection, TierSection },
  props: {
    game: { type: String, required: true },
    section: String,
  },
  data: () => ({ progressStore }),
  computed: {
    info() {
      return getGame(this.game);
    },
    current() {
      if (!this.info) return null;
      return this.info.sections.find(s => s.id === this.section) || this.info.sections[0];
    },
    stats() {
      return this.info ? this.progressStore.gameStats(this.info) : { done: 0, total: 0 };
    },
    tool() {
      return this.current?.type === 'tool' ? TOOLS[this.current.component] : null;
    },
  },
  watch: {
    info: {
      immediate: true,
      handler(info) {
        document.title = info ? `${info.title} · Game Tracker` : 'Game Tracker';
      },
    },
  },
  methods: {
    sectionStats(section) {
      return section.type === 'tool' ? null : this.progressStore.sectionStats(this.info.id, section);
    },
    reset() {
      if (confirm(`Clear all your ${this.info.title} progress?`)) this.progressStore.resetGame(this.info.id);
    },
  },
  template,
};
