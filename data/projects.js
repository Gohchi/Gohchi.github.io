// Projects shown on the welcome page, grouped by what they are about.
// url: a folder of this site (opens in the same tab) or a full link (opens in a new tab).
export default [
  {
    id: 'languages',
    title: 'Languages',
    projects: [
      { id: 'japanese', url: 'japanese', icon: '🗾', title: 'Japanese notes', description: 'My notes for my Japanese learning journey.' },
      { id: 'hangeul', url: 'hangeul', icon: '🔢', title: 'Hangeul numbers', description: 'Practice reading numbers in Hangeul.' },
    ],
  },
  {
    id: 'tools',
    title: 'Tools & experiments',
    projects: [
      { id: 'mosaicos', url: 'tools', icon: '🧩', title: 'Mosaicos', description: 'Create a pattern from an image.' },
      { id: 'portrait', url: 'portrait', icon: '🗿', title: 'Portrait', description: 'A Three.js test with a model I created.' },
      { id: 'my-links', url: 'my-links', icon: '🔗', title: 'My links', description: 'A tool for links.' },
    ],
  },
  {
    id: 'collections',
    title: 'Collections',
    projects: [
      { id: 'ygo', url: 'ygo', icon: '🃏', title: 'Yu-Gi-Oh!', description: 'My collection of Yu-Gi-Oh! cards.' },
      { id: 'onepiece', url: 'onepiece', icon: '🏴‍☠️', title: 'One Piece TCG', description: 'My collection of One Piece TCG cards.' },
      { id: 'mtg-avatar', url: 'mtg-avatar', icon: '🌊', title: 'MTG: Avatar', description: 'My Magic: The Gathering collection of Avatar: The Last Airbender cards.' },
      { id: 'books', url: 'collections', icon: '📚', title: 'Books', description: 'The books I collect: what I have and what I\'m looking for.' },
    ],
  },
  {
    id: 'games',
    title: 'Games',
    projects: [
      { id: 'gametracker', url: 'gametracker', icon: '🎮', title: 'Game Tracker', description: 'How to unlock things, and what I already did: Disgaea DS to Disgaea 6.' },
      { id: 'slots', url: 'https://slots-marshall-lee.vercel.app/', icon: '🎰', title: 'Slots', description: 'A simple slots game demo made with Phaser 3.' },
      { id: 'psvita', url: 'PSVita', icon: '🕹️', title: 'PS Vita tools', description: 'Tools for the PS Vita.' },
    ],
  },
];
