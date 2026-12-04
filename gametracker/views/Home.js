import AppHeader from 'components/AppHeader.js';
import GameCard from 'components/GameCard.js';
import BackupPanel from 'components/BackupPanel.js';
import { SERIES } from 'data/games.js';

import template from 'templates/Home.js';

export default {
  components: { AppHeader, GameCard, BackupPanel },
  data: () => ({ SERIES }),
  mounted() {
    document.title = 'Game Tracker';
  },
  template,
};
