import AppHeader from 'components/AppHeader.js';
import BottomNav from 'components/BottomNav.js';
import QuestCard from 'components/QuestCard.js';
import { questsStore } from 'store';
import { matchesQuest } from 'data/quests.js';

import template from 'templates/History.js';

export default {
  components: { AppHeader, BottomNav, QuestCard },
  data: () => ({ questsStore, query: '' }),
  computed: {
    quests() {
      return this.questsStore.history.filter(quest => matchesQuest(quest, this.query));
    },
  },
  template,
};
