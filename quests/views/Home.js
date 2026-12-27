import AppHeader from 'components/AppHeader.js';
import BottomNav from 'components/BottomNav.js';
import ModalShell from 'components/ModalShell.js';
import QuestCard from 'components/QuestCard.js';
import QuestForm from 'components/QuestForm.js';
import { questsStore } from 'store';
import { groupByType } from 'data/quests.js';

import template from 'templates/Home.js';

export default {
  components: { AppHeader, BottomNav, ModalShell, QuestCard, QuestForm },
  data: () => ({ questsStore, creating: false }),
  computed: {
    groups() {
      return groupByType(this.questsStore.active);
    },
  },
  methods: {
    create(form) {
      this.questsStore.create(form);
      this.creating = false;
    },
  },
  template,
};
