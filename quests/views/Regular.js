import AppHeader from 'components/AppHeader.js';
import BottomNav from 'components/BottomNav.js';
import NewQuestButton from 'components/NewQuestButton.js';
import QuestCard from 'components/QuestCard.js';
import { questsStore } from 'store';

import template from 'templates/Regular.js';

// Lists that never end: what is missing at home, for the business...
export default {
  components: { AppHeader, BottomNav, NewQuestButton, QuestCard },
  data: () => ({ questsStore }),
  template,
};
