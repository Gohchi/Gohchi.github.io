import { item, source } from '../helpers.js';

const MGW = source('Magic Game World', 'https://www.magicgameworld.com/how-to-unlock-classes-in-disgaea-5-complete/');
const GG = source('Gamer Guides', 'https://www.gamerguides.com/disgaea-5-alliance-of-vengeance/guide/extras/unlockables/unlockables');
const CH = source('Critical Hit', 'https://www.criticalhit.net/gaming/disgaea-5-alliance-of-vengeance-class-unlock-guide/');

// q: the Quest Shop quest that unlocks it, and when that quest shows up
const q = (quest, when) => ({ quest, when });

export default {
  id: 'disgaea-5',
  title: 'Disgaea 5',
  subtitle: 'Alliance of Vengeance / Complete',
  platform: 'PS4 · Switch · PC',
  year: 2015,
  color: '#16a085',
  sections: [
    {
      id: 'classes',
      title: 'Humanoid classes',
      type: 'checklist',
      intro: 'Reach the class ranks, then finish the class quest from the Quest Shop. Fighter = Warrior or Valkyrie, Brawler = Martial Artist or Fight Mistress, Mage = Magician or Witch, Healer = Cleric or Clergy.',
      sources: [MGW, GG, CH],
      items: [
        item('Thief', 'Brawler rank 2.', q('Stealing Specialist', 'after clearing 1-2')),
        item('Archer', 'Fighter rank 2 and Healer rank 2.', q('Hunter Intern', 'after clearing 1-2')),
        item('Gunner', 'Fighter rank 2 and Mage rank 2.', q('Seeking Partner', 'after clearing 1-2')),
        item('Armor Knight', 'Fighter rank 3 and Brawler rank 3.', q('Impregnable Guard', 'after clearing 1-2')),
        item('Magic Knight', 'Fighter rank 3 and Mage rank 3.', q('Magical Warrior', 'after clearing 1-2')),
        item('Ninja', 'Thief rank 2 and Brawler rank 3.', q('Assassinations', 'after unlocking Thief')),
        item('Professor', 'Maid rank 2 and Gunner rank 2.', q('Samples Wanted!', 'after unlocking Gunner')),
        item('Lady Samurai', 'Archer rank 2 and Fighter rank 3.', {
          ...q('Valuing Loyalty', 'after unlocking Archer'),
          alt: 'Gamer Guides lists Maid rank 3, Gunner rank 2 and Archer rank 2 (the other sources give that to Pirate).',
        }),
        item('Pirate', 'Maid rank 3, Gunner rank 2 and Archer rank 2.', {
          ...q('Space Pirates', 'after unlocking Archer'),
          alt: 'Gamer Guides lists Archer rank 2 and Fighter rank 3 (the other sources give that to Lady Samurai).',
        }),
        item('Wrestler', 'Armor Knight rank 2 and Fighter rank 3.', q('Star of the Ring!', 'after unlocking Armor Knight')),
        item('Sage', 'Magic Knight rank 4 and Professor rank 2.', q('Clandestine Child', 'after unlocking Magic Knight and Professor')),
        item('Black Knight', 'Wrestler rank 2, Lady Samurai rank 2 and Ninja rank 2.', q('Black Knight', 'after unlocking Wrestler, Lady Samurai and Ninja')),
        item('Celestial Host', 'Magic Knight rank 2 and Healer rank 3.', q('Celestial Messenger', 'from the start of Episode 12')),
        item('Fake Asagi', 'Get the real Asagi to level 500 or higher.', { ...q('Asagi\'s Future', 'after completing The Phantom Copies'), tags: ['Postgame'] }),
      ],
    },
    {
      id: 'monsters',
      title: 'Monster classes',
      type: 'checklist',
      intro: 'Turn in the item (or defeat the enemies) for the class quest from the Quest Shop.',
      sources: [GG, CH],
      items: [
        item('Prinny', 'Available from the beginning.'),
        item('Imp', 'Turn in any item.', q('Pranking Footsteps', 'Episode 2')),
        item('Orc', 'Turn in any item.', q('Orc Pride', 'Episode 2')),
        item('Sludge', 'Turn in an Unopened Soda.', q('Secret to Jiggling', 'Episode 3')),
        item('Undead', 'Turn in any ATK monster weapon (a red one).', q('Let\'s Dance', 'Episode 3')),
        item('Slumber Cat', 'Turn in a Sardine.', q('Cute Animal, Meow', 'Episode 4')),
        item('Winged Warrior', 'Defeat 1 Archer.', q('No Ordinary Bug!', 'Episode 4')),
        item('Flora Beast', 'Turn in any 3 Heal items.', q('Opening Up', 'Episode 4')),
        item('Nether Noble', 'Turn in an Angel Cake or a Gold Bar.', q('Rules of the Nobles', 'Episode 4')),
        item('Rabbit', 'Defeat 3 Imps.', q('Serious Warrior', 'Episode 5')),
        item('Fairy', 'Turn in a Fairy Dust.', q('Small Friend', 'Episode 5')),
        item('Shroom', 'Defeat 3 mushroom objects (Demunshroom).', q('Eri Eri Poko Poko', 'Episode 5')),
        item('Sea Angel', 'Turn in any Heal % item.', q('Living Conditions', 'Episode 6')),
        item('Chimera', 'Turn in any 4 INT monster weapons (grey ones).', {
          ...q('Chimera Problems', 'Episode 6'),
          alt: 'Critical Hit says 3.',
        }),
        item('Nine-Tails', 'Turn in any Treasure equipment (Imperial Seal or similar).', q('Colla-tail-ral', 'Episode 7')),
        item('Bear', 'Turn in any 3 Muscles.', q('Are We Friends?', 'Episode 8')),
        item('Succubus', 'Turn in 5 Strange Feelers (ATK monster weapon).', q('Seductive Demon', 'Episode 9')),
        item('Felynn', 'Turn in any 5 Fists.', q('I Wanna Fight!', 'Episode 10')),
        item('Twin Dragon', 'Turn in any Orb of Rare rarity or better.', q('Treasure & Dragons', 'Episode 13')),
        item('Horseman', 'Turn in any Legendary Spear.', q('Promised Spear', 'Episode 15')),
        item('Dragon King', 'Turn in any fire-elemental weapon (Burner innocent).', q('Hard Boiled Heart', 'Final Episode')),
      ],
    },
    {
      id: 'squads',
      title: 'Postgame squads',
      type: 'checklist',
      sources: [GG],
      items: [
        item('Alchemy Squad', 'Finish the main story.', { tags: ['Postgame'] }),
        item('Ability Squad', 'Finish the main story.', { tags: ['Postgame'] }),
        item('Asagi Fan Club', 'Clear The Phantom Copies area.', { tags: ['Postgame'] }),
        item('Flatty Squad', 'Clear The Cursed Witch area.', { tags: ['Postgame'] }),
        item('Elite Four', 'Clear the Possessed By Heart area.', { tags: ['Postgame'] }),
        item('Prinny Squad', 'Get any Prinny to level 10.'),
      ],
    },
  ],
};
