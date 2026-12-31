import AppHeader from 'components/AppHeader.js';
import BottomNav from 'components/BottomNav.js';
import NewQuestButton from 'components/NewQuestButton.js';
import QuestCard from 'components/QuestCard.js';
import { questsStore } from 'store';
import { groupByType } from 'data/quests.js';

import template from 'templates/Home.js';

// Active quests that end when they are completed (the regular ones are in views/Regular.js)
export default {
  components: { AppHeader, BottomNav, NewQuestButton, QuestCard },
  data: () => ({ questsStore }),
  computed: {
    groups() {
      return groupByType(this.questsStore.actives);
    },
  },
  template,
};
