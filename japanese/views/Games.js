import MainHeader from 'components/MainHeader.js';
import LinkCard from 'components/LinkCard.js';
import template from 'templates/Games.js';

import { GAMES } from 'data/games/index.js';

export default {
  components: {
    MainHeader,
    LinkCard,
  },
  data() {
    return {
      games: GAMES,
    };
  },
  template,
}
