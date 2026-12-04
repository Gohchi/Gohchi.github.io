import { item, source } from '../helpers.js';

const GG_HUMAN = source('Gamer Guides (human)', 'https://www.gamerguides.com/disgaea-6-complete/guide/classes/overview/how-to-unlock-all-human-classes');
const GG_MONSTER = source('Gamer Guides (monster)', 'https://www.gamerguides.com/disgaea-6-complete/guide/classes/overview/how-to-unlock-all-monster-classes');
const BAI = source('BAI Gaming', 'https://bai-gaming.com/guides/disgaea-6-how-to-unlock-all-classes/');
const GI = source('Game Infinitus', 'https://gameinfinitus.com/guides/disgaea-6-classes-and-how-to-unlock-all-of-them/');

const q = (quest, when) => ({ quest, when });

export default {
  id: 'disgaea-6',
  title: 'Disgaea 6',
  subtitle: 'Defiance of Destiny / Complete',
  platform: 'Switch · PS4 · PS5 · PC',
  year: 2021,
  color: '#e84393',
  sections: [
    {
      id: 'classes',
      title: 'Human classes',
      type: 'checklist',
      intro: 'The Quest Shop opens in Episode 2 (after Human World - Throne Room). Raise subclass ranks (stars) by equipping the class as a subclass and defeating enemies; the Juice Bar is the easiest way.',
      sources: [GG_HUMAN, BAI, GI],
      items: [
        item('Warrior', 'Available from the beginning.'),
        item('Martial Artist', 'Available from the beginning.'),
        item('Clergy', 'Available from the beginning.'),
        item('Witch', 'Available from the beginning.'),
        item('Thief', 'Create a Martial Artist to finish the quest.', q('Steeling to Steal', 'Quest Shop')),
        item('Archer', '1-star Warrior and 1-star Clergy.', q('On the Hunt', 'Quest Shop')),
        item('Gunner', '1-star Warrior and 1-star Clergy.', q('Picking a Partner', 'Quest Shop')),
        item('Ninja', '1-star Thief and 2-star Martial Artist.', q('Ninja Nite', 'Quest Shop')),
        item('Armor Knight', '2-star Warrior and 2-star Martial Artist.', q('Worthy of Guarding', 'Quest Shop')),
        item('Samurai', '1-star Archer and 2-star Warrior.', q('Loyal Blade', 'Quest Shop')),
        item('Magic Knight', '2-star Warrior and 2-star Witch.', q('Magical Warrior', 'Quest Shop')),
        item('Psychic', '2-star Clergy and 2-star Witch.', q('Psychic Squadron', 'Quest Shop')),
        item('Mecha Girl', '2-star Gunner and 2-star Armor Knight.', q('Robot Army', 'Quest Shop')),
      ],
    },
    {
      id: 'monsters',
      title: 'Monster classes',
      type: 'checklist',
      intro: 'Each quest only appears from the episode shown.',
      sources: [GG_MONSTER, BAI, GI],
      items: [
        item('Prinny', 'Available from the beginning.'),
        item('Undead', 'Turn in a Charred Newt (Hospital reward for 5 revives, or a Bonus List drop on Episode 4 stages at Bonus Rank 6).', q('Hungry, Hungry Zombie', 'Episode 4')),
        item('Winged Warrior', 'Defeat 5 Archers (they show up from Episode 6; a Dark Assembly bill can summon one).', q('No Normal Bug', 'Episode 5')),
        item('Sea Angel', 'Turn in a single-use item of Rare rarity or higher.', q('Living Conditions', 'Episode 6')),
        item('Succubus', 'Turn in an Emblem (e.g. Imperial Seal).', { ...q('Seductive Demon', 'Episode 7'), alt: 'One guide places it in Episode 6.' }),
        item('Evil Eye', 'Turn in Glasses of Legendary rarity.', q('Evil Eye Elite', 'Episode 8')),
        item('Dragon', 'Turn in an Emblem (e.g. Imperial Seal).', q('Treasure & Dragons', 'Episode 9')),
        item('Pincer Shell', 'Turn in Premium Crab Brains (Quest Shop rewards: "Go Super Reincarnate", "Map Tidying", "Seeking Supreme Hot Pots").', q('Pincer Shells United', 'Episode 10')),
        item('Horseman', 'Turn in a Spear of Legendary rarity.', q('Promised Spear', 'Act 2, Episode 1')),
      ],
    },
    {
      id: 'characters',
      title: 'Unique characters',
      type: 'checklist',
      sources: [BAI, GI],
      items: [
        item('Zed', 'Available from the beginning.'),
        item('Misedor', 'Episode 2 (Human World).'),
        item('Melodia', 'Episode 3 (Musical World).'),
        item('Piyori', 'Episode 4 (TV World).'),
        item('Majolene', 'Episode 5 (Magic School), after the stage "Enchanted Gateway".'),
        item('Overlord Ivar', 'Act 2, Episode 1 (Overlord\'s Keep), after the stage "Grand Staircase".'),
        item('Beiko', 'After the stage "Miasmic Marsh II" (Act 2, Zed\'s World Again).', { alt: 'Guides disagree: Act 2 Episode 3 or Episode 4.' }),
        item('Laharl', 'Postlude "An Overlord\'s Challenge": pass the new bill and clear the new stages.', { tags: ['Postgame'] }),
        item('Flonne', 'Postlude "An Overlord\'s Challenge": pass the new bill and clear the new stages.', { tags: ['Postgame'] }),
        item('Etna', 'Postlude "An Overlord\'s Challenge": pass the new bill and clear the new stages.', { tags: ['Postgame'] }),
      ],
    },
  ],
};
