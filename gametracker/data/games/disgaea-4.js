import { item, source } from '../helpers.js';

const CHEAT_DB = source('cheat-database.com', 'https://cheat-database.com/display/allcheats.php?game_id=31410');
const AKURASU_SYMBOLS = source('Akurasu Wiki: Evil Symbols', 'https://akurasu.net/wiki/Makai_Senki_Disgaea_4/Evil_Symbols');
const CAPA = source('CAPA guide', 'https://capa.asoh.xyz/guides/disgaea-4');

// The wiki translates the names from the Japanese release: the English game may call some of them differently.
const TRANSLATED = { alt: 'Name translated from the Japanese wiki: the English name may differ.' };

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
      id: 'bills',
      title: 'Bills',
      type: 'checklist',
      intro: 'Propose them in the Senate (Cam-pain HQ) and get them passed: bring mana, bribe senators, or force them through by winning the vote battle. Class bills are listed in Humanoid classes. The postgame bills form a chain: each one appears after clearing the map of the previous one.',
      sources: [CAPA, CHEAT_DB],
      items: [
        item('Open Gates to Mt. Ordeal', 'Appears once a character has 7,000 mana. Opens the Mt. Ordeal maps.', { effect: 'Unlocks Mt. Ordeal.', alt: 'On a new cycle the bill has to be passed again.' }),
        item('Dark Show Opening!', 'First bill after beating the story. 1,000 mana.', { effect: 'Map "Attend the Dark Hero Live Show": clear it to recruit Axel.', tags: ['Postgame'] }),
        item('Love Missionaries', 'Clear "Dark Show Opening!". 2,000 mana.', { effect: 'Map "The Love Evangelist Appears!": recruits Flonne.', tags: ['Postgame'] }),
        item('Volunteering!', 'Clear "Love Missionaries". 4,000 mana.', { effect: 'Map "The Legendary Delinquent Appears!": recruits Raspberyl.', tags: ['Postgame'] }),
        item('Yes! Nice-Bodied!', 'Clear "Volunteering!". 8,000 mana.', { effect: 'Map "The Nice-Bodied Appears!?": recruits Etna (comes with an Elder Spear).', tags: ['Postgame'] }),
        item('From Anether World!', 'Clear "Yes! Nice-Bodied!". 16,000 mana.', { effect: 'Map "Another Netherworld\'s Overlord Appears!": recruits Laharl.', tags: ['Postgame'] }),
        item('New Main Character!', 'Clear "From Anether World!". 32,000 mana.', { effect: 'Map "Destroy the Root of All Evil!": recruits Asagi and unlocks the "Post Game: All Cleared" ending.', tags: ['Postgame'] }),
        item('Defender of Earth Appears!!', 'Talk 5 times to the green Prinny in the Item World Innocent Towns (postgame), and clear "From Anether World!". 64,000 mana.', { effect: 'Map "Fight the Defender of Earth!": recruits Prinny Kurtis.', tags: ['Postgame'] }),
        item('Historical Spectacle!', 'Clear "New Main Character!". 128,000 mana.', { effect: 'Map "Witness a Historical Spectacle!" against Pringer X. No character to recruit.', tags: ['Postgame'] }),
        item('Invasion of the Badass Freakin\' Overlord!', 'Clear "New Main Character!". 256,000 mana.', { effect: 'Map "Challenge the Badass Overlord!": recruits Zetta.', tags: ['Postgame'] }),
      ],
    },
    {
      id: 'evil-symbols',
      title: 'Evil Symbols',
      type: 'checklist',
      intro: 'Pieces for the Cam-pain HQ board. Units placed inside a symbol\'s area get its effect. Unlocking all 23 (placing them is not needed) gives the "Evildoer of the Year" trophy.',
      sources: [AKURASU_SYMBOLS, CAPA],
      items: [
        item('Base', 'Available from the start.', { effect: 'None: the base panel.' }),
        item('Aura Pyramid', 'Available from the start.', { effect: 'Members get 50% of the mana another member gains.' }),
        item('Training Ground', 'Available from the start.', { effect: 'Members get 10% of the EXP another member gains.' }),
        item('Defense Fortress', 'Its bill can be proposed from the start.', { effect: 'Defending units take the damage for adjacent members. Needed for Desco\'s epilogue (protect her 10 times).' }),
        item('Heart Cannon', 'Its bill can be proposed from the start.', { effect: 'Members in range fire an extra attack at an attacked enemy.' }),
        item('Rosen Queen', 'Clear Episode 2.', { effect: 'Item shop in the base: its stock depends on where the truck is.' }),
        item('Nether Shoe Lab', 'Clear part of Episode 2.', { effect: '+5 movement, only in the direction it faces.' }),
        item('Legendary Tree', 'Clear part of Episode 4.', { effect: 'New relationships between the leader and members. Decides some story epilogues (Artina, Fenrich, Fuka, Desco, Emizel).', alt: 'The epilogues have to be set up before the last story map.' }),
        item('Information Bureau', 'Clear Episode 4.', { effect: 'Members take less damage from a special move an enemy repeats.', ...TRANSLATED }),
        item('Blight House', 'Clear Episode 7.', { effect: 'Stats +10%.', ...TRANSLATED }),
        item('Cam-pain Board', 'Pass 3 bills.', { effect: 'Send members to the Senate.' }),
        item('Babel Tower', 'Use a Tower Attack once.', { effect: 'Enables Dual Throw.' }),
        item('Discipline Room', 'Throw enemies 3 times.', { effect: 'Capture enemies with the base panel: reveals treasure or recruits them. Needed for the Ship Parts.' }),
        item('Hall Monitor', 'Steal from an enemy once, or have a Disgaea 3 save.', { effect: 'Pat down senators to confiscate their items.' }),
        item('Nether Express', 'Move 10 spaces in a single move.', { effect: 'Creates a hub for the base panel.', ...TRANSLATED }),
        item('General Advisor', 'Have allies die 10 times.', { effect: 'Gain 10% of a fallen member\'s stats.', ...TRANSLATED }),
        item('Sacrificial Altar', 'Have 2 or more units die on 4 different stages (Prinnies thrown to their death don\'t count).', { effect: 'Survive by absorbing other members\' life.' }),
        item('Hell Petanque Club', 'Have monsters "receive" 30 times (wording of the translated wiki: probably catching thrown units).', { effect: 'Bounce off enemies.', ...TRANSLATED }),
        item('Item World Radar', 'Defeat the Item King in the Item World.', { effect: 'Shows more possible encounters in the Item World.', ...TRANSLATED }),
        item('Fusion Weapon Lab', 'Defeat a level 100+ enemy with a Giant (fused) monster.', { effect: 'Turns a Giant monster into a weapon.' }),
        item('Dual Dojo', 'Defeat a level 1000+ enemy while Magichanged.', { effect: 'Wield two weapons.' }),
        item('Beast Lab', 'Clear Extra Map 6.', { effect: 'Adds part of the monster\'s equipment stats when Magichanged or Giant.', tags: ['Postgame'], ...TRANSLATED }),
        item('Carnage Masters', 'Have a unit whose base ATK, DEF, RES, INT, SPD and HIT add up to over 20 million.', { effect: '4 monsters can fuse into a Giant instead of 2.', ...TRANSLATED }),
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
