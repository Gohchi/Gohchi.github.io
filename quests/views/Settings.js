import AppHeader from 'components/AppHeader.js';
import BottomNav from 'components/BottomNav.js';
import OptionPicker from 'components/OptionPicker.js';
import QuestCard from 'components/QuestCard.js';
import { sanitizeQuest } from 'data/quests.js';
import { FONTS, THEMES, settingsStore } from 'data/settings.js';

import template from 'templates/Settings.js';

const SAMPLE = sanitizeQuest({
  id: 'ejemplo',
  title: 'Compra del sábado',
  type: 'supermercado',
  createdBy: 'Ajustes',
  items: {
    a: { text: 'Ñoquis', order: 0 },
    b: { text: 'Azúcar', order: 1 },
    c: { text: 'Pingüinos de chocolate', order: 2 },
    d: { text: 'Leche', order: 3, done: true },
  },
});

export default {
  components: { AppHeader, BottomNav, OptionPicker, QuestCard },
  data: () => ({ FONTS, THEMES, SAMPLE, settingsStore }),
  template,
};
