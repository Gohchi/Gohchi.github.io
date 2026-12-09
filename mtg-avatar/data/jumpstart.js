// Avatar: The Last Airbender half-deck packs: what's in each 20-card pack.
//   jumpstart: the Jumpstart boosters (MTGJSON type "Jumpstart", set TLE), front cards in JTLA
//   beginner:  the Beginner Box decks (MTGJSON "Beginner Box - …", set TLA), front cards in FTLA
// The lists come from MTGJSON (https://mtgjson.com/api/v5/decks/<file>.json);
// tools/sync-cards.mjs turns them into data/db/jumpstart.json with toDeck() below.
// Pure helpers (used by Node and the browser).
//
// Deck: { id, product, name, theme, variant, colors, front, cards: [{ id, qty, finish, name, set, number }] }
//   id: MTGJSON file name ("Adept1_TLE") · theme: "Adept" · variant: 1 | 2 | null
//   colors: theme color(s) from the front card ("U") · front: Scryfall id of the front card

export const MTGJSON = 'https://mtgjson.com/api/v5';

// which MTGJSON decks are packs, and where their front cards are
export const PRODUCTS = {
  jumpstart: { label: 'Jumpstart', frontSet: 'jtla', test: deck => deck.type === 'Jumpstart' && ['TLE', 'TLA'].includes(deck.code) },
  beginner: { label: 'Beginner Box', frontSet: 'ftla', test: deck => deck.code === 'TLA' && /^Beginner Box - /.test(deck.name) },
};

export const productOf = deck => Object.keys(PRODUCTS).find(key => PRODUCTS[key].test(deck)) || null;

// "Adept (1)" -> { theme: 'Adept', variant: 1 } · "Beginner Box - Allies" -> { theme: 'Allies' }
export function themeOf(name) {
  const clean = String(name).replace(/^Beginner Box - /, '');
  const match = clean.match(/^(.*?)\s*\((\d+)\)$/);
  return match ? { theme: match[1], variant: Number(match[2]) } : { theme: clean, variant: null };
}

// "(Theme color: {W}{U})" / "(Theme: {U})" -> "WU"
export const themeColors = text => [...String(text || '').matchAll(/\{([WUBRG])\}/g)].map(match => match[1]).join('');

// MTGJSON deck (its `data`) + the front cards of its product (slim, data/scryfall.js) -> our deck
export function toDeck(fileName, deck, product, fronts = []) {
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
    product,
    name: themeOf(deck.name).variant ? deck.name : theme,
    theme,
    variant,
    colors: front ? themeColors(front.text) : '',
    front: front?.id || null,
    cards: [...merged.values()],
  };
}

const COLOR_ORDER = 'WUBRG';
const colorRank = colors => (colors.length === 1 ? COLOR_ORDER.indexOf(colors) : 5);
const productRank = product => Object.keys(PRODUCTS).indexOf(product);

// white, blue, black, red, green, then multicolor; Jumpstart then Beginner Box; by theme, then variant
export const sortDecks = decks => [...decks].sort((a, b) =>
  colorRank(a.colors) - colorRank(b.colors) || productRank(a.product) - productRank(b.product) ||
  a.theme.localeCompare(b.theme) || (a.variant || 0) - (b.variant || 0));

export const COLOR_NAMES = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green' };
export const colorGroup = colors => (colors.length === 1 ? COLOR_NAMES[colors] : 'Multicolor');

// "Adept (1)" / "Attacking (Beginner Box)": the label keeps same-name themes apart (Earthbending…)
export const deckLabel = deck => (deck.product === 'beginner' ? `${deck.name} (${PRODUCTS.beginner.label})` : deck.name);

// "Beginner Box · Attacking": the default folder name when adding a deck
export const deckFolder = deck => `${PRODUCTS[deck.product]?.label || PRODUCTS.jumpstart.label} · ${deck.name}`;

// for the selects: every pack by theme color ("Jumpstart · Black" has the Beginner Box decks too)
export function deckGroups(decks) {
  const groups = new Map();
  for (const deck of sortDecks(decks)) {
    const name = `${PRODUCTS.jumpstart.label} · ${colorGroup(deck.colors)}`;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(deck);
  }
  return [...groups].map(([name, list]) => ({ name, decks: list }));
}
