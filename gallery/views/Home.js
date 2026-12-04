import ExploreSection from 'components/ExploreSection.js';
import FilterBar from 'components/FilterBar.js';

import template from 'templates/Home.js';

import { scenes, facets, filterScenes } from 'data/scenes.js';

const FILTER_KEYS = ['q', 'show', 'mood', 'tag'];

// Browse: search (?q=) and chips (?show=&mood=&tag=) live in the URL, so they can be shared.
export default {
  components: { ExploreSection, FilterBar },
  data: () => ({ facets: facets(scenes) }),
  computed: {
    query() {
      return String(this.$route.query.q || '');
    },
    filters() {
      const { show = '', mood = '', tag = '' } = this.$route.query;
      return { show: String(show), mood: String(mood), tag: String(tag) };
    },
    filtering() {
      return FILTER_KEYS.some(key => this.$route.query[key]);
    },
    results() {
      return filterScenes(scenes, { query: this.query, ...this.filters });
    },
  },
  methods: {
    setFilters(filters) {
      const query = { ...this.$route.query };
      ['show', 'mood', 'tag'].forEach(key => {
        if (filters[key]) query[key] = filters[key];
        else delete query[key];
      });
      this.$router.replace({ name: 'home', query });
    },
    clearAll() {
      this.$router.replace({ name: 'home' });
    },
  },
  template,
};
