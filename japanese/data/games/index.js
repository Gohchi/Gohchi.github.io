// The games of the Games section (#/games). To add a game: one entry here + its route in scripts.js.
//   players: how many can play at once ('1' = solo only)
export const GAMES = [
  {
    id: 'tutti-frutti',
    to: '/games/tutti-frutti',
    title: 'Tutti Frutti',
    jp: 'あいうえおゲーム',
    icon: '🍉',
    players: '1–16',
    text: 'A kana (or a kanji) is drawn: fill every column (a name, a food, a color...) with a word that starts with it. Play alone or online, then vote on everyone\'s answers.',
  },
  {
    id: 'kotoba-blocks',
    to: '/games/kotoba-blocks',
    title: 'Kotoba Blocks',
    jp: 'ことばブロック',
    icon: '🧱',
    players: '1',
    text: 'Falling pieces with a character on every block. Spell a word along a row or down a column to clear it. Hiragana, katakana or kanji.',
  },
  {
    id: 'word-search',
    to: '/games/word-search',
    title: 'Word Search',
    jp: 'ことばさがし',
    icon: '🔍',
    players: '1–16',
    text: 'Find the hiragana or katakana words hidden in the board. Play alone against the clock, or online on a shared board where the first to find a word keeps it.',
  },
];
