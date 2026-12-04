// Every game the tracker knows. To add a game: write data/games/<id>.js (see data/helpers.js
// for the shape) and add it here.
import disgaeaDs from 'data/games/disgaea-ds.js';
import disgaea2 from 'data/games/disgaea-2.js';
import disgaea3 from 'data/games/disgaea-3.js';
import disgaea4 from 'data/games/disgaea-4.js';
import disgaea5 from 'data/games/disgaea-5.js';
import disgaea6 from 'data/games/disgaea-6.js';

export const SERIES = [
  { id: 'disgaea', title: 'Disgaea', games: [disgaeaDs, disgaea2, disgaea3, disgaea4, disgaea5, disgaea6] },
];

export const GAMES = SERIES.flatMap(series => series.games.map(game => ({ ...game, series: series.title })));

export const getGame = id => GAMES.find(game => game.id === id) || null;

// sections that can be checked off (tools don't count)
export const trackable = game => game.sections.filter(section => section.type !== 'tool');

// how many "steps" a section has: one per checklist item, one per tier
export const sectionTotal = section => section.type === 'tiers'
  ? section.items.reduce((sum, item) => sum + item.tiers.length, 0)
  : section.items.length;
