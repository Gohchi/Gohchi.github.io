import { item, source } from '../helpers.js';

const CHEAT_DB = source('cheat-database.com', 'https://cheat-database.com/display/allcheats.php?game_id=31410');

export default {
  id: 'disgaea-4',
  title: 'Disgaea 4',
  subtitle: 'A Promise Revisited',
  platform: 'PS Vita',
  year: 2014,
  color: '#d35400',
  sections: [
    {
      id: 'classes',
      title: 'Humanoid classes',
      type: 'checklist',
      intro: 'Meeting the requirement is not enough: the class bill still has to pass in the Cam-pain HQ.',
      sources: [CHEAT_DB],
      items: [
        item('Archer', 'Healer and Valkyrie at level 15.'),
        item('Gunner', 'Thief and Skull at level 15.'),
        item('Sorcerer', 'Skull and Witch at level 15.'),
        item('Armor Knight', 'Warrior at level 20.'),
        item('Beast Master', 'Warrior and Valkyrie at level 20.', { alt: 'A PS3 list says level 15.' }),
        item('Masked Hero', 'Thief and Warrior at level 25.'),
        item('Lady Samurai', 'Valkyrie and Archer at level 30.'),
        item('Magic Knight', 'Warrior or Valkyrie, and Mage or Skull, at level 30.'),
        item('Ninja', 'Thief and Skull at level 30.'),
        item('Onmyo Monk', 'Sorcerer and Ninja at level 30.'),
        item('Professor', 'Healer and Onmyo Monk at level 20.'),
        item('Battle Suit', 'Warrior and Armor Knight at level 30, and clear Episode 8.'),
        item('Bouncer', 'Clear Episode 7, or have an Armor Knight at level 100.'),
        item('Android', 'Beat the main story and be on the 2nd cycle or later.'),
      ],
    },
    {
      id: 'characters',
      title: 'Characters',
      type: 'checklist',
      sources: [CHEAT_DB],
      items: [
        item('Rutile', 'Have a Disgaea 3 save file on the same Vita and pass the bill it unlocks.'),
        item('Stella', 'Have a Disgaea 3 save file on the same Vita and pass the bill it unlocks.'),
      ],
    },
    {
      id: 'extras',
      title: 'Extras',
      type: 'checklist',
      sources: [CHEAT_DB],
      items: [
        item('Early postgame content', 'On the title screen, highlight "Continue" and press △, □, ○, △, □, ○, ✕, then pick your save: unlocks the Time Leap scenario, the Fuka & Desco show and other extras.'),
      ],
    },
  ],
};
