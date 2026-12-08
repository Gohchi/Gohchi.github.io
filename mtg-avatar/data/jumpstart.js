// Avatar: The Last Airbender Jumpstart packs: what's in each 20-card half-deck.
// The lists come from MTGJSON (https://mtgjson.com/api/v5/decks/<file>.json, type "Jumpstart",
// set TLE); tools/sync-cards.mjs turns them into data/db/jumpstart.json with toDeck() below.
// Pure helpers (used by Node and the browser).
//
// Deck: { id, name, theme, variant, colors, front, cards: [{ id, qty, finish, name, set, number }] }
//   id: MTGJSON file name ("Adept1_TLE") · theme: "Adept" · variant: 1 | 2 | null
//   colors: theme color(s) from the front card ("U") · front: Scryfall id of the JTLA front card

export const MTGJSON = 'https://mtgjson.com/api/v5';
export const JUMPSTART_SETS = ['TLE', 'TLA'];

// "Adept (1)" -> { theme: 'Adept', variant: 1 }
export function themeOf(name) {
  const match = String(name).match(/^(.*?)\s*\((\d+)\)$/);
  return match ? { theme: match[1], variant: Number(match[2]) } : { theme: String(name), variant: null };
}

// "(Theme color: {W}{U})" -> "WU"
export const themeColors = text => [...String(text || '').matchAll(/\{([WUBRG])\}/g)].map(match => match[1]).join('');

// MTGJSON deck (its `data`) + the JTLA front cards (slim, data/scryfall.js) -> our deck
export function toDeck(fileName, deck, fronts = []) {
  const { theme, variant } = themeOf(deck.name);
  const front = fronts.find(card => card.name.toLowerCase() === theme.toLowerCase()) || null;
  const merged = new Map();
  for (const item of deck.mainBoard || []) {
    const id = item.identifiers?.scryfallId;
    if (!id) continue;
    const finish = item.isFoil ? 'foil' : 'nonfoil';
    const key = `${id}:${finish}`;
    const before = merged.get(key);
    merged.set(key, {
      id,
      qty: (before?.qty || 0) + (Number(item.count) || 1),
      finish,
      name: item.name,
      set: String(item.setCode || '').toLowerCase(),
      number: String(item.number || ''),
    });
  }
  return {
    id: fileName,
    name: deck.name,
    theme,
    variant,
    colors: front ? themeColors(front.text) : '',
    front: front?.id || null,
    cards: [...merged.values()],
  };
}

const COLOR_ORDER = 'WUBRG';
const colorRank = colors => (colors.length === 1 ? COLOR_ORDER.indexOf(colors) : 5);

// white, blue, black, red, green, then multicolor; by theme, then variant
export const sortDecks = decks => [...decks].sort((a, b) =>
  colorRank(a.colors) - colorRank(b.colors) || a.theme.localeCompare(b.theme) || (a.variant || 0) - (b.variant || 0));

export const COLOR_NAMES = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green' };
export const colorGroup = colors => (colors.length === 1 ? COLOR_NAMES[colors] : 'Multicolor');
