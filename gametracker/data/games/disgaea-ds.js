import { item, source } from '../helpers.js';

const CHAPTER_CHEATS_CLASSES = source('ChapterCheats (PSP)', 'https://www.chaptercheats.com/cheat/psp/24331/disgaea-afternoon-of-darkness/unlocks/8770');
const CHAPTER_CHEATS_ENDINGS = source('ChapterCheats (PSP)', 'https://www.chaptercheats.com/cheat/psp/24331/disgaea-afternoon-of-darkness/unlocks/10793');

export default {
  id: 'disgaea-ds',
  title: 'Disgaea DS',
  subtitle: 'Hour of Darkness, on the Nintendo DS',
  platform: 'Nintendo DS',
  year: 2008,
  color: '#c0392b',
  sections: [
    {
      id: 'classes',
      title: 'Extra classes',
      type: 'checklist',
      intro: 'Requirements from Afternoon of Darkness (PSP), which the DS version is based on.',
      sources: [CHAPTER_CHEATS_CLASSES],
      items: [
        item('Rogue', 'A Fighter and a Warrior (male or female), each at level 5 or higher.'),
        item('Scout', 'Two Fighters/Warriors (male or female), each at level 5 or higher.'),
        item('Archer', 'Level 3 or higher in Bow weapon mastery.'),
        item('Knight', 'A Female Warrior and a Female Mage, each at level 10 or higher.'),
        item('Ninja', 'A Male Fighter and a Male Warrior with a total level of 10 or higher.', {
          alt: 'Some guides say each at level 10.',
        }),
        item('Ronin', 'A Female Warrior and a Female Fighter with a total level of 10 or higher.', {
          alt: 'Some guides say both at level 20.',
        }),
        item('Star Mage', 'One Fire, one Ice and one Wind Mage, all three at level 5.'),
        item('Star Skull', 'One Fire, one Ice and one Wind Skull, all three at level 5.'),
        item('Prism Mage', 'Level a Star Mage to level 35.'),
        item('Prism Skull', 'Level a Star Skull to level 35.'),
        item('Galaxy Mage', 'Level a Prism Mage to level 50.'),
        item('Galaxy Skull', 'Level a Prism Skull to level 50.'),
        item('EDF Soldier', 'Level 30 or higher in Gun weapon mastery.'),
        item('Angel', 'A Female Cleric, a Knight and an Archer, all at level 100 or higher.'),
        item('Majin', 'A Male Warrior, a Brawler, a Ninja, a Rogue and a Scout, all at level 200 or higher.'),
      ],
    },
    {
      id: 'endings',
      title: 'Endings',
      type: 'checklist',
      sources: [CHAPTER_CHEATS_ENDINGS],
      items: [
        item('Good Ending', 'Beat the game without killing allies.'),
        item('Midboss Ending', 'Lose to Midboss in your first encounter with him.'),
        item('Flonne Tragedy', 'Kill 50 or more allies before Episode 3\'s Lavish Hall battle, then choose to kill Hoggmeiser.', { tags: ['Missable'] }),
        item('Etna Heroine', 'Kill 100 or more allies before Episode 5\'s Ice Queen battle, then choose to kill Maderas.', { tags: ['Missable'] }),
        item('Overthrow Earth', 'Clear the Human World.'),
        item('Dark Assembly Ending', 'Persuade by Force 100 times in the Dark Assembly.'),
        item('Bad Ending', 'Defeat the Item God on the 100th floor of a Legendary item.'),
      ],
    },
    {
      id: 'action-replay',
      title: 'Action Replay',
      type: 'tool',
      component: 'DisgaeaDsAr',
      intro: 'Build and test Action Replay DS codes for the first character slot and the first item.',
    },
  ],
};
