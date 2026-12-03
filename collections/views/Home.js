import AppHeader from 'components/AppHeader.js';
import PageFooter from 'components/PageFooter.js';
import StatusBanner from 'components/StatusBanner.js';
import CollectionCard from 'components/CollectionCard.js';
import ModalShell from 'components/ModalShell.js';
import CollectionForm from 'components/CollectionForm.js';
import { authStore, collectionsStore } from 'store';
import { stats } from 'data/collections.js';

import template from 'templates/Home.js';

export default {
  components: { AppHeader, PageFooter, StatusBanner, CollectionCard, ModalShell, CollectionForm },
  data: () => ({ authStore, collectionsStore, creating: false }),
  computed: {
    totals() {
      return this.collectionsStore.list.reduce((sum, collection) => {
        const s = stats(collection);
        return { have: sum.have + s.have, want: sum.want + s.want };
      }, { have: 0, want: 0 });
    },
  },
  mounted() {
    document.title = 'Collections';
  },
  methods: {
    async create(form) {
      const id = await this.collectionsStore.saveCollection(form);
      if (!id) return;
      this.creating = false;
      this.$router.push({ name: 'collection', params: { id } });
    },
  },
  template,
};
