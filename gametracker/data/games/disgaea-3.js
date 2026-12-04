import { item, source } from '../helpers.js';

const CC = id => `https://www.chaptercheats.com/cheat/ps-vita/103529/disgaea-3-absence-of-detention/unlocks/${id}`;
const CC_CLASSES = source('ChapterCheats', CC(23998));
const CC_CAMEOS = source('ChapterCheats', CC(23996));
const CC_ENDINGS = source('ChapterCheats', CC(23997));
const CC_EXTRAS = source('ChapterCheats', CC(25751));

// Class tiers: [id, name, 6 tier names]. The ids are the ones the old tracker saved
// (localStorage "D3-classes"), so that progress carries over.
const HUMANOIDS = [
  ['warrior', 'Warrior', ['Fighter', 'Warrior', 'Destroyer', 'Gladiator', 'Warlord', 'Battle Master']],
  ['valkyrie', 'Valkyrie', ['Lady Fighter', 'Lady Warrior', 'Valkyrie', 'Minerva Lass', 'Freya', 'Iron Maiden']],
  ['magician', 'Magician', ['Red Skull', 'Green Skull', 'Blue Skull', 'Star Skull', 'Prism Skull', 'Galaxy Skull']],
  ['witch', 'Witch', ['Red Mage', 'Green Mage', 'Blue Mage', 'Star Mage', 'Prism Mage', 'Galaxy Mage']],
  ['clergy', 'Clergy', ['Heretic', 'Zealot', 'Martyr', 'Pilgrim', 'Farvashi', 'Anti-Messiah']],
  ['cleric', 'Cleric', ['Healer', 'Acolyte', 'Priest', 'Bishop', 'Cardinal', 'Saint']],
  ['martial-artist', 'Martial Artist', ['Fury Fatalist', 'Fight Artist', 'Champ of Fighters', 'Viper Fighter', 'Lethal Combatant', 'Boulevard Fighter']],
  ['fight-mistress', 'Fight Mistress', ['Wind Spinner', 'Thunder Fist', 'Storm Bringer', 'Sky Faller', 'Star Warrior', 'God Buster']],
  ['ranger', 'Ranger', ['Ranger', 'Chaser', 'Strider', 'Hawkeye', 'Enforcer', 'Sagittarius']],
  ['archer', 'Archer', ['Archer', 'Hunter', 'Shooter', 'Bow Master', 'Cupid', 'Freischutz']],
  ['gunner', 'Gunner', ['Gunner', 'Sniper', 'Outlaw', 'Hitman', 'Bullseye', 'Desperado']],
  ['gunslinger', 'Gunslinger', ['Gunslinger', 'Bounty Hunter', 'Trigger Happy', 'Ready Revolver', 'Shooting Star', 'Fortune Venus']],
  ['ninja', 'Ninja', ['Genin', 'Chunin', 'Jounin', 'Oniwaban', 'Touryou', 'Shadow Master']],
  ['kunoichi', 'Kunoichi', ['Hanakage', 'Yukikage', 'Hoshikage', 'Tsukikage', 'Sorakage', 'Master Kunoichi']],
  ['samurai', 'Samurai', ['Ronin', 'Samurai', 'Bujin', 'Kengou', 'Kensei', 'Sword Master']],
  ['lady-samurai', 'Lady Samurai', ['Exorcist', 'Diabolist', 'Holy Swordwoman', 'Battle Maiden', 'Carnage Princess', 'Blade Master']],
  ['armor-knight', 'Armor Knight', ['Heavy Knight', 'Iron Knight', 'Steel Knight', 'Mythril Knight', 'Adamant Knight', 'Aegis Knight']],
  ['thief', 'Thief', ['Thief', 'Rogue', 'Scout', 'Bandit', 'Trickster', 'Master Thief']],
  ['wiseman', 'Wiseman', ['Druid', 'Mystic', 'Sage', 'Hermit', 'Prophet', 'Geo Master']],
  ['beast-master', 'Beast Master', ['Beast Tamer', 'Beast Leader', 'Beast Lord', 'Beast Queen', 'Beast Master', 'Beast Savior']],
  ['brute-warrior', 'Brute Warrior', ['Barbarian', 'Crusher', 'Marauder', 'Berserker', 'Avenger', 'Genocider']],
  ['sorcerer', 'Sorcerer', ['Shaman', 'Witch Doctor', 'Necromancer', 'Dark Elder', 'Purgatory Oracle', 'Soul Invoker']],
  ['masked-hero', 'Masked Hero', ['Masked Hero', 'Vizard Hero', 'Morphing Hero', 'Fixed-Up Hero', 'Galaxy Hero', 'Super Dimensionman']],
  ['magic-knight', 'Magic Knight', ['Magic Knight', 'Dark Knight', 'Rune Knight', 'Mega Knight', 'Force Knight', 'Space Knight']],
  ['majin', 'Majin', ['Chaos Soldier', 'Death Avenger', 'Violater', 'Last Battalion', 'Death Army', 'Omega Sentinel']],
  ['cheerleader', 'Cheerleader', ['Brand New Idol', 'Summer Idol', 'Celestial Idol', 'Dream Idol', 'Brilliant Idol', 'Idol Master']],
  ['celestial-host', 'Celestial Host', ['Angel', 'Angel Cadet', 'Angel Soldier', 'Crusader', 'Avenger', 'Paladin']],
];
const MONSTERS = [
  ['sludge', 'Sludge', ['Green Slime', 'Red Blob', 'Blue Gelatin', 'Ochre Jelly', 'Grey Ooze', 'Black Pudding']],
  ['orc', 'Orc', ['Petite Orc', 'Orc Captain', 'Head Orc', 'Orc Master', 'Orc King', 'Shadow Orc']],
  ['winged-warrior', 'Winged Warrior', ['Mothman', 'Messenger', 'Watcher', 'Observer', 'Spy', 'Unknown']],
  ['shroom', 'Shroom', ['Eryngi', 'Matango', 'Champinion', 'Fungus', 'Wonderspore', 'Eyrndom']],
  ['spirit', 'Spirit', ['Ghost', 'Boggart', 'Specter', 'Wraith', 'Fiend', 'Phantom']],
  ['slumber-cat', 'Slumber Cat', ['Catsaber', 'Warcat', 'Cait Sith', 'Grimalkin', 'Elbaccie', 'Lord Cat God']],
  ['prinny', 'Prinny', ['Private Prinny', 'Captain Prinny', 'Colonel Prinny', 'General Prinny', 'Prinny King', 'Prinny God']],
  ['undead', 'Undead', ['Zombie', 'Ghoul', 'Corpse', 'Ghast', 'Wight', 'Zombie King']],
  ['marionette', 'Marionette', ['Marionette', 'Killer Puppet', 'Assassin Doll', 'Death Coppelia', 'Mad Jester', 'Hells Crown']],
  ['flora-beast', 'Flora Beast', ['Alraune', 'Nemophila', 'Pharbitis', 'Belladonna', 'Photinia', 'Parthenocissus']],
  ['aqua-demon', 'Aqua Demon', ['Warslug', 'Vodianoi', 'Sea Monk', 'Aqua Fighter', 'Charybdis', 'Dagon']],
  ['roc', 'Roc', ['Cockatrice', 'Basilcrow', 'Peryton', 'Malphas', 'Foolfool', 'Abraxas']],
  ['death', 'Death', ['Chernobog', 'Death', 'Tezcatilipoca', 'Mrtyu', 'Samael', 'Thanatos']],
  ['mystic-beast', 'Mystic Beast', ['Cu Sith', 'Hell Hound', 'Black Dog', 'Garm', 'Orthros', 'Fenrir']],
  ['holy-dragon', 'Holy Dragon', ['White Dragon', 'Dragon King', 'Saint Dragon', 'Heaven Dragon', 'Terra Dragon', 'Divine Dragon']],
  ['succubus', 'Succubus', ['Empusa', 'Lilim', 'Succubus', 'Carmilla', 'Hecate', 'Lilith']],
  ['dragon-zombie', 'Dragon Zombie', ['Skeletal Dragon', 'Death Dragon', 'Curse Dragon', 'Mystic Dragon', 'Dark Dragon', 'Hell Dragon']],
  ['wood-golem', 'Wood Golem', ['Wood Giant', 'Tree Folk', 'Forest Guardian', 'Green Giant', 'Gaia Titan', 'Dreadnaught']],
  ['riffle-demon', 'Rifle Demon', ['Baciel', 'Gambiel', 'Adnachiel', 'Verchiel', 'Ambriel', 'Malchidael']],
  ['fire-demon', 'Fire Demon', ['Ifrit', 'Satana', 'Marid', 'Flamberg', 'Slust', 'Agni']],
  ['felynn', 'Felynn', ['Nekomata', 'Bowmaw', 'Tail Ring', 'Casperleague', 'Ovinig', 'Bastet']],
  ['dragon', 'Dragon', ['Dragon', 'Fafnir', 'Nidhogg', 'Ahzi Dahaka', 'Tiamat', 'Bahamut']],
  ['factory-desco', 'Factory Desco', ['Factory Desco', 'Factory Des Z', 'Factory Des ZZ', 'Factory Des V', 'Factory Des W', 'Factory Des X']],
];

// Position of each class's first tier icon in images/D3.png (3 classes x 6 tiers per row).
// Same offsets the old tracker used.
const HUMANOID_ROWS = [-305, -366.5, -427, -488.5, -550, -611, -671.6, -733, -794];
const MONSTER_ROWS = [-916, -977, -1038, -1099, -1160, -1221, -1282, -1344];
const spriteOf = (index, monster, id) => {
  if (id === 'factory-desco') return { y: -1649.7, col: 1 };
  const rows = monster ? MONSTER_ROWS : HUMANOID_ROWS;
  const local = monster ? index - HUMANOIDS.length : index;
  return { y: rows[Math.floor(local / 3)], col: (index % 3) * 6 };
};
const tiers = [...HUMANOIDS, ...MONSTERS].map(([id, name, names], index) => ({
  id,
  name,
  tiers: names,
  group: index < HUMANOIDS.length ? 'Humanoid' : 'Monster',
  sprite: spriteOf(index, index >= HUMANOIDS.length, id),
}));

export default {
  id: 'disgaea-3',
  title: 'Disgaea 3',
  subtitle: 'Absence of Detention',
  platform: 'PS Vita',
  year: 2012,
  color: '#2e86de',
  sections: [
    {
      id: 'tiers',
      title: 'Class tiers',
      type: 'tiers',
      intro: 'Tap a tier to mark it as unlocked (and every tier before it). Tap the last unlocked tier again to undo it.',
      sprite: { image: 'images/D3.png', size: 1100, cell: 61.1 },
      items: tiers,
    },
    {
      id: 'classes',
      title: 'Class unlocks',
      type: 'checklist',
      intro: 'You need all the listed characters at the required level at the same time. Some guides use other class names (e.g. Fist Fighter = Martial Artist).',
      sources: [CC_CLASSES, CC_EXTRAS],
      items: [
        item('Archer (Male)', 'Male Fighter and Male Healer at level 15.'),
        item('Archer (Female)', 'Female Fighter and Female Healer at level 15.'),
        item('Heavy Knight', 'Male Fighter and Fist Fighter at level 15.', { alt: 'The source itself is unsure about "Fist Fighter".' }),
        item('Monster Tamer', 'Female Fighter and Fist Fighter at level 15.', { alt: 'The source itself is unsure about "Fist Fighter".' }),
        item('Gunner (Male)', 'Thief and Male Mage at level 15.'),
        item('Gunner (Female)', 'Female Thief and Mage at level 15.'),
        item('Geo Master', 'Fist Fighter and Healer at level 20.'),
        item('Magic Knight', 'Fighter and Mage at level 25.'),
        item('Shaman', 'Geo Master and Mage at level 25.'),
        item('Cheerleader (Idol)', 'Geo Master and Healer at level 25.'),
        item('Ninja (Male)', 'Male Monk and Male Magician at level 30.'),
        item('Ninja (Female)', 'Female Monk and Female Magician at level 30.'),
        item('Samurai (Male)', 'Male Fighter and Male Archer at level 35.'),
        item('Samurai (Female)', 'Female Fighter and Female Archer at level 35.'),
        item('Berserker', 'Heavy Knight and Monster Tamer at level 40.'),
        item('Masked Hero', 'Thief and Gunner at level 45.'),
        item('Star Mage (Male)', 'Have a male Mage at level 50 or higher.'),
        item('Star Mage (Female)', 'Have a female Mage at level 50 or higher.'),
        item('Majin', 'Clear the tutorial on the 2nd playthrough.'),
        item('Mass Produced Desco', 'Recruit Fuka and Desco, then pass the "Make a Final Boss?" bill as Mao.', { tags: ['Postgame'] }),
      ],
    },
    {
      id: 'characters',
      title: 'Characters',
      type: 'checklist',
      sources: [CC_CAMEOS, CC_EXTRAS],
      items: [
        item('Master Big Star', 'Complete Extra Map 1.'),
        item('Salvatore', 'Complete Extra Map 2.'),
        item('Prism Red', 'Complete Extra Map 3.'),
        item('Asagi', 'Complete Extra Map 4.'),
        item('Marona', 'Complete Extra Map 5.'),
        item('Axel', 'Complete Extra Map 6.'),
        item('Laharl, Etna & Flonne', 'Complete Extra Map 7.'),
        item('Rutile & Stella', 'Finish "Death Inst., Majin Academy" Pt. 2: they are already recruited when you return.'),
        item('Fuka & Desco', 'Finish "Death Inst., Majin Academy" Pt. 2, then reach the postgame.', { tags: ['Postgame'] }),
        item('Gig & Revya', 'Clear "Evil Academy Culture Fair", then reach the postgame.', { tags: ['Postgame'] }),
        item('Super Hero Aurum', 'Reach the postgame, then get to 4th Period in the Raspberyl version.', { tags: ['Postgame'] }),
      ],
    },
    {
      id: 'endings',
      title: 'Endings',
      type: 'checklist',
      sources: [CC_ENDINGS],
      items: [
        item('Normal Ending', 'Don\'t meet any other ending\'s requirement.'),
        item('Raspberyl\'s Ending 1', 'Lose against Raspberyl on stage 1-5.', { tags: ['Missable'] }),
        item('Raspberyl\'s Ending 2', 'Lose against Raspberyl on stage 2-1.', { tags: ['Missable'] }),
        item('Mao\'s Ambition Ending', 'Finish stage 1-9 on the 2nd cycle or later, before stage 4-4.'),
        item('Human World Ending', 'Kill more than 99 allies and clear two alternate stages by stage 7-6.'),
        item('Almaz\'s Ending', 'Complete stage 8-4 with Almaz alone, and the battle after it.'),
        item('Super Hero Ending', 'Defeat the final boss with Mao at level 500 or higher.'),
        item('Laharl\'s Ending', 'In the Homeroom, propose "Watch a New Ending" and clear the stage.'),
      ],
    },
    {
      id: 'extras',
      title: 'Side stories & modes',
      type: 'checklist',
      sources: [CC_EXTRAS],
      items: [
        item('"Evil Academy Culture Fair" side story', 'Clear the Raspberyl, Super Delinquent and "Battle for the Test!" side stories.'),
        item('"Death Inst., Majin Academy" side story', 'Clear "Evil Academy Culture Fair", then talk to the Parallel Worlder.'),
        item('Item / Class World Survival Attack', 'Reach the postgame, then talk to the Angel NPC by the Dimension Guide.', { tags: ['Postgame'] }),
        item('Outfit Shop (Raspberyl)', 'Finish the Raspberyl version.'),
      ],
    },
  ],
};
