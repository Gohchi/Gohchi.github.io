// Card helpers shared by every view: filters, sort, prices, labels.
// Cards have the slim shape of data/scryfall.js plus `setName` and `setOrder` (store.js).

import { SETS, FINISHES, PRICE_KEY } from './scryfall.js';

export { FINISHES };

export const FINISH_LABELS = { nonfoil: 'Regular', foil: 'Foil', etched: 'Etched' };
export const FINISH_MARKS = { nonfoil: '', foil: '✦', etched: '◈' };

// W U B R G, plus colorless and multicolor
export const COLORS = [
  { key: 'W', label: 'White', hex: '#e9e2c4' },
  { key: 'U', label: 'Blue', hex: '#2d6cdf' },
  { key: 'B', label: 'Black', hex: '#3a3340' },
  { key: 'R', label: 'Red', hex: '#d7263d' },
  { key: 'G', label: 'Green', hex: '#1b8a5a' },
  { key: 'C', label: 'Colorless', hex: '#9aa3ad' },
  { key: 'M', label: 'Multicolor', hex: '#d4a72c' },
];
export const RARITIES = ['common', 'uncommon', 'rare', 'mythic', 'special', 'bonus'];
export const RARITY_LABELS = { common: 'C', uncommon: 'U', rare: 'R', mythic: 'M', special: 'S', bonus: 'B' };
export const TYPES = ['Creature', 'Instant', 'Sorcery', 'Enchantment', 'Artifact', 'Land', 'Planeswalker', 'Battle', 'Legendary', 'Token'];
export const TREATMENT_FILTERS = [
  { key: 'regular', label: 'Regular frame' },
  { key: 'special', label: 'Any special frame' },
  { key: 'Borderless', label: 'Borderless' },
  { key: 'Showcase', label: 'Showcase' },
  { key: 'Extended art', label: 'Extended art' },
];

export const setInfo = code => SETS.find(set => set.code === code) || { code, name: code.toUpperCase(), kind: 'extra' };
export const setOrder = code => {
  const index = SETS.findIndex(set => set.code === code);
  return index === -1 ? SETS.length : index;
};

// Scryfall card + set name / order, as the views use it
export const withSet = card => ({ ...card, setName: setInfo(card.set).name, setOrder: setOrder(card.set) });

export const priceOf = (card, finish = 'nonfoil') => card?.prices?.[PRICE_KEY[finish]] ?? null;

// "Aang, the Last Airbender (TLA) 123", the line other apps import
export const cardLine = (card, qty = 1, finish = 'nonfoil') =>
  `${qty} ${card.name} (${card.set.toUpperCase()}) ${card.number}${finish === 'foil' ? ' *F*' : finish === 'etched' ? ' *E*' : ''}`;

// ---------------------------------------------------------------------------
// filter + sort
// ---------------------------------------------------------------------------

export const RANGE_FIELDS = {
  cmc: { label: 'Mana value', step: 1 },
  price: { label: 'Price $', step: 0.5 },
};

export const emptyFilters = () => ({
  query: '',
  set: '',
  color: '',
  rarity: '',
  type: '',
  treatment: '',
  finish: '', // '' | 'foil' (owns a foil / etched copy) | 'nonfoil'
  jumpstart: '', // '' | 'any' (in some Jumpstart pack) | 'none' | a deck id ("Adept1_TLE")
  owned: 'all', // 'all' | 'owned' | 'missing'
  ranges: Object.fromEntries(Object.keys(RANGE_FIELDS).map(key => [key, { min: '', max: '' }])),
});

export const filtersActive = filters =>
  ['query', 'set', 'color', 'rarity', 'type', 'treatment', 'finish', 'jumpstart'].some(key => filters[key]) ||
  filters.owned !== 'all' ||
  Object.values(filters.ranges || {}).some(range => range.min !== '' || range.max !== '');

const normalize = text => String(text ?? '').toLowerCase();
const isSet = value => value !== '' && value != null;

const colorMatch = (card, key) => {
  const colors = card.colors || [];
  if (key === 'C') return colors.length === 0 && !/\bLand\b/.test(card.type);
  if (key === 'M') return colors.length > 1;
  return colors.includes(key);
};

const treatmentMatch = (card, key) => {
  if (key === 'regular') return !card.treatment;
  if (key === 'special') return !!card.treatment;
  return String(card.treatment).split(' · ').includes(key);
};

// counts(card) -> { nonfoil, foil, etched }, only needed for the owned / finish filters
// decksOf(card) -> [Jumpstart deck id], only needed for the jumpstart filter
export function filterCards(cards, filters, counts = () => ({}), decksOf = () => []) {
  const terms = normalize(filters.query).split(/\s+/).filter(Boolean);
  const ranges = Object.entries(filters.ranges || {}).filter(([, range]) => isSet(range.min) || isSet(range.max));
  const total = q => (q.nonfoil || 0) + (q.foil || 0) + (q.etched || 0);

  return cards.filter(card => {
    if (filters.set && card.set !== filters.set) return false;
    if (filters.color && !colorMatch(card, filters.color)) return false;
    if (filters.rarity && card.rarity !== filters.rarity) return false;
    if (filters.type && !normalize(card.type).includes(normalize(filters.type))) return false;
    if (filters.treatment && !treatmentMatch(card, filters.treatment)) return false;
    if (filters.jumpstart) {
      const decks = decksOf(card);
      if (filters.jumpstart === 'any' ? !decks.length : filters.jumpstart === 'none' ? decks.length : !decks.includes(filters.jumpstart)) return false;
    }
    if (filters.owned !== 'all' || filters.finish) {
      const q = counts(card);
      if (filters.owned === 'owned' && !total(q)) return false;
      if (filters.owned === 'missing' && total(q)) return false;
      if (filters.finish === 'foil' && !(q.foil || q.etched)) return false;
      if (filters.finish === 'nonfoil' && !q.nonfoil) return false;
    }
    for (const [key, range] of ranges) {
      const value = key === 'price' ? bestPrice(card) : Number(card[key]);
      if (value == null || Number.isNaN(value)) return false;
      if (isSet(range.min) && value < Number(range.min)) return false;
      if (isSet(range.max) && value > Number(range.max)) return false;
    }
    if (terms.length) {
      const haystack = normalize(`${card.name} ${card.set} ${card.number} ${card.type} ${card.text} ${card.treatment} ${card.setName}`);
      if (!terms.every(term => haystack.includes(term))) return false;
    }
    return true;
  });
}

// regular price, else foil, else etched (a few cards only come in foil)
export const bestPrice = card => priceOf(card, 'nonfoil') ?? priceOf(card, 'foil') ?? priceOf(card, 'etched');

export const SORTS = [
  { key: 'number', label: 'Set & number' },
  { key: 'name', label: 'Name' },
  { key: 'rarity', label: 'Rarity' },
  { key: 'price', label: 'Price' },
  { key: 'cmc', label: 'Mana value' },
  { key: 'added', label: 'Recently added' },
];

// addedOf(card) -> ISO date, for "Recently added"
export function sortCards(cards, key, addedOf = () => '') {
  const byNumber = (a, b) =>
    a.setOrder - b.setOrder || a.number.localeCompare(b.number, 'en', { numeric: true }) || a.id.localeCompare(b.id);
  const byValue = (value, direction = 1) => (a, b) => {
    const x = value(a);
    const y = value(b);
    const missX = x == null || Number.isNaN(x);
    const missY = y == null || Number.isNaN(y);
    if (missX || missY) return missX - missY || byNumber(a, b);
    return (x - y) * direction || byNumber(a, b);
  };
  const compare = {
    number: byNumber,
    name: (a, b) => a.name.localeCompare(b.name) || byNumber(a, b),
    rarity: byValue(card => RARITIES.indexOf(card.rarity), -1),
    price: byValue(bestPrice, -1),
    cmc: byValue(card => card.cmc),
    added: (a, b) => String(addedOf(b)).localeCompare(String(addedOf(a))) || byNumber(a, b),
  }[key] || byNumber;
  return [...cards].sort(compare);
}

export const formatPrice = value =>
  value == null || value === '' || Number.isNaN(Number(value)) ? '—' : `$${Number(value).toFixed(2)}`;

// quantity colors: 1, 2, 3, 4 (a playset) and 5+ (extras, all look the same)
export const QTY_LEVELS = 5;
export const qtyLevel = q => Math.max(0, Math.min(QTY_LEVELS, Math.round(Number(q) || 0)));

// "{2}{R}{G}" -> ['2', 'R', 'G'] (mana symbols for the modal)
export const manaSymbols = mana => [...String(mana || '').matchAll(/\{([^}]+)\}|( \/\/ )/g)].map(match => match[1] ?? '//');

// the cards that represent a group: rarest first, then the most valuable (up to `count`)
export function coverCards(cards, count = 3) {
  const rank = card => RARITIES.indexOf(card.rarity);
  return [...new Set(cards)]
    .sort((a, b) => rank(b) - rank(a) || (bestPrice(b) ?? -1) - (bestPrice(a) ?? -1) || a.name.localeCompare(b.name))
    .slice(0, count);
}
