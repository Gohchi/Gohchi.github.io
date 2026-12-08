// Card shape used by every view/component, whatever it comes from (API or collection doc):
// { id, code, name, setId, setName, rarity, color, type, cost, power, counter, life,
//   attribute, subTypes, text, price, image }
// `id` is the API's card_image_id: unique per printing, so parallels / alt arts
// (OP01-077_p1) are separate cards in the collection.

export const COLORS = ['Red', 'Green', 'Blue', 'Purple', 'Black', 'Yellow'];
export const RARITIES = ['L', 'C', 'UC', 'R', 'SR', 'SEC', 'SP', 'P', 'TR'];
export const TYPES = ['Leader', 'Character', 'Event', 'Stage'];
export const ATTRIBUTES = ['Slash', 'Strike', 'Ranged', 'Special', 'Wisdom'];

// numeric fields that can be filtered with a min / max
export const RANGE_FIELDS = {
  cost: { label: 'Cost', step: 1 },
  power: { label: 'Power', step: 1000 },
  counter: { label: 'Counter', step: 1000 },
  life: { label: 'Life', step: 1 },
  price: { label: 'Market $', step: 0.5 },
  ask: { label: 'Price $', step: 0.5 },
};

export const COLOR_HEX = {
  Red: '#d7263d',
  Green: '#1b998b',
  Blue: '#2d6cdf',
  Purple: '#7b3fa0',
  Black: '#2b2b2b',
  Yellow: '#e8c547',
};

export const imageUrl = id => `https://optcgapi.com/media/static/Card_Images/${id}.jpg`;

export const rarityRank = rarity => {
  const index = RARITIES.indexOf(rarity);
  return index === -1 ? RARITIES.length : index;
};

// "Red Green" / "Red/Green" -> ['Red', 'Green']
export const colorList = color =>
  COLORS.filter(name => String(color || '').toLowerCase().includes(name.toLowerCase()));

export function fromApi(card) {
  return {
    id: card.card_image_id || card.card_set_id,
    code: card.card_set_id,
    name: card.card_name,
    setId: card.set_id,
    setName: card.set_name,
    rarity: card.rarity,
    color: card.card_color,
    type: card.card_type,
    cost: card.card_cost,
    power: card.card_power,
    counter: card.counter_amount,
    life: card.life,
    attribute: card.attribute,
    subTypes: card.sub_types,
    text: card.card_text,
    price: card.market_price,
    image: card.card_image || imageUrl(card.card_image_id || card.card_set_id),
  };
}

// ---------------------------------------------------------------------------
// filter + sort (shared by view mode and manage mode)
// ---------------------------------------------------------------------------

// rangeKeys: which RANGE_FIELDS this view offers (e.g. ['cost', 'power', 'ask'])
export const emptyFilters = (rangeKeys = []) => ({
  query: '',
  set: '',
  color: '',
  rarity: '',
  type: '',
  attribute: '',
  traits: [], // every one of them (a card can be "Straw Hat Crew" and "Supernovas")
  mode: '', // '' | 'sale' | 'trade' (listings: card.sale / card.trade)
  owned: 'all', // 'all' | 'owned' | 'missing' (manage mode only)
  ranges: Object.fromEntries(rangeKeys.map(key => [key, { min: '', max: '' }])),
});

export const filtersActive = filters =>
  ['query', 'set', 'color', 'rarity', 'type', 'attribute', 'mode'].some(key => filters[key]) ||
  filters.traits?.length > 0 ||
  filters.owned !== 'all' ||
  Object.values(filters.ranges || {}).some(range => range.min !== '' || range.max !== '');

// same filters, emptied (keeps the range keys of the view)
export const clearedFilters = filters => emptyFilters(Object.keys(filters.ranges || {}));

const normalize = text => String(text ?? '').toLowerCase();
const isSet = value => value !== '' && value != null;

// "5000" -> 5000, "-" / null -> NaN
const numberOf = value => (value === '' || value == null ? NaN : Number(String(value).replace(/[^\d.-]/g, '')));

// sub_types runs traits together ("Straw Hat Crew Supernovas") and saved cards (collection,
// sale) don't keep it: CardFilters hands over card -> traits (data/related.js loadIndex)
// once the catalog is loaded; until then, the "/" parts of the card's own sub_types
let traitSplitter = null;
export const setTraitSplitter = split => { traitSplitter = split; };
export const cardTraits = card => (traitSplitter
  ? traitSplitter(card)
  : String(card.subTypes ?? '').split('/').map(part => part.trim()).filter(Boolean));

// qtyOf(card) -> number, only needed for the `owned` filter
export function filterCards(cards, filters, qtyOf = () => 0) {
  const terms = normalize(filters.query).split(/\s+/).filter(Boolean);
  const ranges = Object.entries(filters.ranges || {})
    .filter(([, range]) => isSet(range.min) || isSet(range.max));

  const traits = (filters.traits || []).map(normalize);

  return cards.filter(card => {
    if (filters.set && card.setId !== filters.set) return false;
    if (filters.color && !colorList(card.color).includes(filters.color)) return false;
    if (filters.rarity && card.rarity !== filters.rarity) return false;
    if (filters.type && card.type !== filters.type) return false;
    if (filters.attribute && !normalize(card.attribute).includes(normalize(filters.attribute))) return false;
    if (traits.length) {
      const own = cardTraits(card).map(normalize);
      if (!traits.every(trait => own.includes(trait))) return false;
    }
    if (filters.mode === 'sale' && !card.sale) return false;
    if (filters.mode === 'trade' && !card.trade) return false;
    if (filters.owned === 'owned' && !qtyOf(card)) return false;
    if (filters.owned === 'missing' && qtyOf(card)) return false;
    for (const [key, range] of ranges) {
      const value = numberOf(card[key]);
      if (Number.isNaN(value)) return false; // no cost / no power… can't match a range
      if (isSet(range.min) && value < Number(range.min)) return false;
      if (isSet(range.max) && value > Number(range.max)) return false;
    }
    if (terms.length) {
      const haystack = normalize(
        `${card.name} ${card.code} ${card.subTypes ?? ''} ${card.setName ?? ''} ${card.attribute ?? ''} ${card.text ?? ''}`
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
  { key: 'cost', label: 'Cost' },
  { key: 'power', label: 'Power' },
];

export const MARKET_SORTS = [
  { key: 'sellers', label: 'Most sellers' },
  { key: 'demand', label: 'Most wanted' },
  { key: 'askAsc', label: 'Price: low to high' },
  { key: 'askDesc', label: 'Price: high to low' },
  { key: 'name', label: 'Name' },
  { key: 'code', label: 'Number' },
  { key: 'rarity', label: 'Rarity' },
  { key: 'cost', label: 'Cost' },
  { key: 'power', label: 'Power' },
];

export function sortCards(cards, key) {
  const byCode = (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true });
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
    rarity: (a, b) => rarityRank(b.rarity) - rarityRank(a.rarity) || byCode(a, b),
    price: byNumber('price', -1),
    askAsc: byNumber('ask'),
    askDesc: byNumber('ask', -1),
    cost: byNumber('cost'),
    power: byNumber('power', -1),
    sellers: byNumber('sellers', -1),
    demand: byNumber('demand', -1),
    added: (a, b) => (b.addedAt || '').localeCompare(a.addedAt || '') || byCode(a, b),
  }[key] || byCode;
  return [...cards].sort(compare);
}

export const formatPrice = value =>
  value == null || value === '' ? '—' : `$${Number(value).toFixed(2)}`;

// quantity colors: 1, 2, 3, 4 (a full playset) and 5+ (extras, all look the same)
export const QTY_LEVELS = 5;
export const qtyLevel = q => Math.max(0, Math.min(QTY_LEVELS, Math.round(Number(q) || 0)));
