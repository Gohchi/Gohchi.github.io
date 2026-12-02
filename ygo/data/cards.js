// Card shape used by every view/component, whatever it comes from (set data or a doc):
// { id, code, passcode, name, setId, setName, rarity, rarityCode, frameType, type, race,
//   attribute, archetype, level, atk, def, linkval, linkmarkers, scale, text, price,
//   image, imageLarge }
// `id` is one printing: set code + rarity + passcode ("LOB-EN001_UR_89631139"), so the
// same card in another set or rarity is a separate card in the collection.

import { passcodeOf } from '../tools/sync-core.mjs';

// card frames, as the filter offers them (a Pendulum monster also counts as its base frame)
export const FRAMES = [
  { key: 'normal', label: 'Normal' },
  { key: 'effect', label: 'Effect' },
  { key: 'ritual', label: 'Ritual' },
  { key: 'fusion', label: 'Fusion' },
  { key: 'synchro', label: 'Synchro' },
  { key: 'xyz', label: 'Xyz' },
  { key: 'pendulum', label: 'Pendulum' },
  { key: 'link', label: 'Link' },
  { key: 'spell', label: 'Spell' },
  { key: 'trap', label: 'Trap' },
  { key: 'token', label: 'Token' },
  { key: 'skill', label: 'Skill' },
];

export const frameMatches = (frameType, key) => {
  const frame = String(frameType || '').toLowerCase();
  return key === 'pendulum' ? frame.includes('pendulum') : frame.split('_')[0] === key;
};

// css class of the frame colors: "effect_pendulum" -> "pendulum"
export const frameClass = frameType => {
  const frame = String(frameType || '').toLowerCase();
  if (frame.includes('pendulum')) return 'pendulum';
  return FRAMES.some(item => item.key === frame) ? frame : 'token';
};

export const ATTRIBUTES = ['DARK', 'LIGHT', 'EARTH', 'WATER', 'FIRE', 'WIND', 'DIVINE'];

export const MONSTER_TYPES = [
  'Aqua', 'Beast', 'Beast-Warrior', 'Creator God', 'Cyberse', 'Dinosaur', 'Divine-Beast', 'Dragon',
  'Fairy', 'Fiend', 'Fish', 'Illusion', 'Insect', 'Machine', 'Plant', 'Psychic', 'Pyro', 'Reptile',
  'Rock', 'Sea Serpent', 'Spellcaster', 'Thunder', 'Warrior', 'Winged Beast', 'Wyrm', 'Zombie',
];
export const SPELL_TRAP_TYPES = ['Normal', 'Continuous', 'Quick-Play', 'Equip', 'Field', 'Ritual', 'Counter'];

// rarity codes, lowest first (sorting); the filter offers these
export const RARITIES = [
  { code: 'C', name: 'Common' },
  { code: 'SP', name: 'Short Print' },
  { code: 'SSP', name: 'Super Short Print' },
  { code: 'R', name: 'Rare' },
  { code: 'SR', name: 'Super Rare' },
  { code: 'UR', name: 'Ultra Rare' },
  { code: 'SFR', name: 'Starfoil Rare' },
  { code: 'MSR', name: 'Mosaic Rare' },
  { code: 'SHR', name: 'Shatterfoil Rare' },
  { code: 'DNPR', name: 'Duel Terminal Parallel' },
  { code: 'GUR', name: 'Gold Rare' },
  { code: 'PG', name: 'Premium Gold Rare' },
  { code: 'UtR', name: 'Ultimate Rare' },
  { code: 'ScR', name: 'Secret Rare' },
  { code: 'GScR', name: 'Gold Secret Rare' },
  { code: 'PScR', name: 'Prismatic Secret Rare' },
  { code: 'PS', name: 'Platinum Secret Rare' },
  { code: 'CR', name: "Collector's Rare" },
  { code: 'StR', name: 'Starlight Rare' },
  { code: 'GR', name: 'Ghost Rare' },
  { code: 'QCScR', name: 'Quarter Century Secret Rare' },
];

// numeric fields that can be filtered with a min / max
export const RANGE_FIELDS = {
  level: { label: 'Level / Rank', step: 1 },
  atk: { label: 'ATK', step: 100 },
  def: { label: 'DEF', step: 100 },
  linkval: { label: 'Link', step: 1 },
  price: { label: 'Market $', step: 0.5 },
  ask: { label: 'Price $', step: 0.5 },
};

export const imageUrl = id => {
  const passcode = passcodeOf(id) || id;
  return `https://images.ygoprodeck.com/images/cards_small/${passcode}.jpg`;
};
export const largeImageUrl = id => {
  const passcode = passcodeOf(id) || id;
  return `https://images.ygoprodeck.com/images/cards/${passcode}.jpg`;
};
export const CARD_BACK = new URL('../assets/img/card-back.png', import.meta.url).href;

// <img @error="cardBack">: a missing image shows the back of a card
export const cardBack = event => {
  if (event?.target && event.target.src !== CARD_BACK) event.target.src = CARD_BACK;
};

export const rarityRank = code => {
  const index = RARITIES.findIndex(item => item.code === code);
  return index === -1 ? RARITIES.length / 2 : index;
};

export const isMonster = card => !/spell|trap|skill/i.test(card?.frameType || '');
export const isXyz = card => /xyz/i.test(card?.frameType || '');
export const isLink = card => /link/i.test(card?.frameType || '');

// printing (tools/sync-core.mjs) + its set -> card
export function fromApi(printing, source = {}) {
  return {
    id: printing.id,
    code: printing.code,
    passcode: printing.passcode,
    name: printing.name,
    setId: source.id || '',
    setName: source.name || '',
    rarity: printing.rarity,
    rarityCode: printing.rarityCode,
    frameType: printing.frameType,
    type: printing.type,
    race: printing.race,
    attribute: printing.attribute,
    archetype: printing.archetype,
    level: printing.level,
    atk: printing.atk,
    def: printing.def,
    linkval: printing.linkval,
    linkmarkers: printing.linkmarkers,
    scale: printing.scale,
    text: printing.desc,
    price: printing.price,
    image: imageUrl(printing.id),
    imageLarge: largeImageUrl(printing.id),
  };
}

// ---------------------------------------------------------------------------
// filter + sort (shared by view mode and manage mode)
// ---------------------------------------------------------------------------

// rangeKeys: which RANGE_FIELDS this view offers (e.g. ['level', 'atk', 'ask'])
export const emptyFilters = (rangeKeys = []) => ({
  query: '',
  set: '',
  frame: '',
  attribute: '',
  rarity: '',
  race: '',
  mode: '', // '' | 'sale' | 'trade' (listings: card.sale / card.trade)
  owned: 'all', // 'all' | 'owned' | 'missing' (manage mode only)
  ranges: Object.fromEntries(rangeKeys.map(key => [key, { min: '', max: '' }])),
});

export const filtersActive = filters =>
  ['query', 'set', 'frame', 'attribute', 'rarity', 'race', 'mode'].some(key => filters[key]) ||
  filters.owned !== 'all' ||
  Object.values(filters.ranges || {}).some(range => range.min !== '' || range.max !== '');

// same filters, emptied (keeps the range keys of the view)
export const clearedFilters = filters => emptyFilters(Object.keys(filters.ranges || {}));

const normalize = text => String(text ?? '').toLowerCase();
const isSet = value => value !== '' && value != null;

// "2500" -> 2500, "?" / null -> NaN
const numberOf = value => (value === '' || value == null ? NaN : Number(String(value).replace(/[^\d.-]/g, '')));

// qtyOf(card) -> number, only needed for the `owned` filter
export function filterCards(cards, filters, qtyOf = () => 0) {
  const terms = normalize(filters.query).split(/\s+/).filter(Boolean);
  const ranges = Object.entries(filters.ranges || {})
    .filter(([, range]) => isSet(range.min) || isSet(range.max));

  return cards.filter(card => {
    if (filters.set && card.setId !== filters.set) return false;
    if (filters.frame && !frameMatches(card.frameType, filters.frame)) return false;
    if (filters.attribute && card.attribute !== filters.attribute) return false;
    if (filters.rarity && card.rarityCode !== filters.rarity) return false;
    if (filters.race && card.race !== filters.race) return false;
    if (filters.mode === 'sale' && !card.sale) return false;
    if (filters.mode === 'trade' && !card.trade) return false;
    if (filters.owned === 'owned' && !qtyOf(card)) return false;
    if (filters.owned === 'missing' && qtyOf(card)) return false;
    for (const [key, range] of ranges) {
      const value = numberOf(card[key]);
      if (Number.isNaN(value)) return false; // no level / no ATK… can't match a range
      if (isSet(range.min) && value < Number(range.min)) return false;
      if (isSet(range.max) && value > Number(range.max)) return false;
    }
    if (terms.length) {
      const haystack = normalize(
        `${card.name} ${card.code} ${card.archetype ?? ''} ${card.race ?? ''} ${card.setName ?? ''} ${card.rarity ?? ''} ${card.text ?? ''}`
      );
      if (!terms.every(term => haystack.includes(term))) return false;
    }
    return true;
  });
}

export const SORTS = [
  { key: 'code', label: 'Number' },
  { key: 'name', label: 'Name' },
  { key: 'rarity', label: 'Rarity' },
  { key: 'price', label: 'Market price' },
  { key: 'added', label: 'Recently added' },
];

export const SALE_SORTS = [
  { key: 'added', label: 'Newest' },
  { key: 'askAsc', label: 'Price: low to high' },
  { key: 'askDesc', label: 'Price: high to low' },
  { key: 'name', label: 'Name' },
  { key: 'code', label: 'Number' },
  { key: 'rarity', label: 'Rarity' },
  { key: 'level', label: 'Level / Rank' },
  { key: 'atk', label: 'ATK' },
];

export const MARKET_SORTS = [
  { key: 'sellers', label: 'Most sellers' },
  { key: 'demand', label: 'Most wanted' },
  { key: 'askAsc', label: 'Price: low to high' },
  { key: 'askDesc', label: 'Price: high to low' },
  { key: 'name', label: 'Name' },
  { key: 'code', label: 'Number' },
  { key: 'rarity', label: 'Rarity' },
  { key: 'level', label: 'Level / Rank' },
  { key: 'atk', label: 'ATK' },
];

export function sortCards(cards, key) {
  const byCode = (a, b) =>
    String(a.code || a.id).localeCompare(String(b.code || b.id), undefined, { numeric: true }) ||
    rarityRank(a.rarityCode) - rarityRank(b.rarityCode) ||
    a.id.localeCompare(b.id);
  // cards without the value always go last
  const byNumber = (field, direction = 1) => (a, b) => {
    const x = numberOf(a[field]);
    const y = numberOf(b[field]);
    if (Number.isNaN(x) || Number.isNaN(y)) return Number.isNaN(x) - Number.isNaN(y) || byCode(a, b);
    return (x - y) * direction || byCode(a, b);
  };
  const compare = {
    code: byCode,
    name: (a, b) => a.name.localeCompare(b.name) || byCode(a, b),
    rarity: (a, b) => rarityRank(b.rarityCode) - rarityRank(a.rarityCode) || byCode(a, b),
    price: byNumber('price', -1),
    askAsc: byNumber('ask'),
    askDesc: byNumber('ask', -1),
    level: byNumber('level', -1),
    atk: byNumber('atk', -1),
    sellers: byNumber('sellers', -1),
    demand: byNumber('demand', -1),
    added: (a, b) => (b.addedAt || '').localeCompare(a.addedAt || '') || byCode(a, b),
  }[key] || byCode;
  return [...cards].sort(compare);
}

export const formatPrice = value =>
  value == null || value === '' ? '—' : `$${Number(value).toFixed(2)}`;

// quantity colors: 1, 2, 3 (a full playset) and 4+ (extras, all look the same)
export const QTY_LEVELS = 4;
export const qtyLevel = q => Math.max(0, Math.min(QTY_LEVELS, Math.round(Number(q) || 0)));
