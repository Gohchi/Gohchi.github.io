// Card shape used by every view/component, whatever it comes from (API or collection doc):
// { id, code, name, setId, setName, rarity, color, type, cost, power, counter, life,
//   attribute, subTypes, text, price, image }
// `id` is the API's card_image_id: unique per printing, so parallels / alt arts
// (OP01-077_p1) are separate cards in the collection.

export const COLORS = ['Red', 'Green', 'Blue', 'Purple', 'Black', 'Yellow'];
export const RARITIES = ['L', 'C', 'UC', 'R', 'SR', 'SEC', 'SP', 'P', 'TR'];
export const TYPES = ['Leader', 'Character', 'Event', 'Stage'];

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

export const emptyFilters = () => ({
  query: '',
  set: '',
  color: '',
  rarity: '',
  type: '',
  owned: 'all', // 'all' | 'owned' | 'missing' (manage mode only)
});

const normalize = text => String(text ?? '').toLowerCase();

// qtyOf(card) -> number, only needed for the `owned` filter
export function filterCards(cards, filters, qtyOf = () => 0) {
  const terms = normalize(filters.query).split(/\s+/).filter(Boolean);
  return cards.filter(card => {
    if (filters.set && card.setId !== filters.set) return false;
    if (filters.color && !colorList(card.color).includes(filters.color)) return false;
    if (filters.rarity && card.rarity !== filters.rarity) return false;
    if (filters.type && card.type !== filters.type) return false;
    if (filters.owned === 'owned' && !qtyOf(card)) return false;
    if (filters.owned === 'missing' && qtyOf(card)) return false;
    if (terms.length) {
      const haystack = normalize(`${card.name} ${card.code} ${card.subTypes ?? ''} ${card.setName ?? ''}`);
      if (!terms.every(term => haystack.includes(term))) return false;
    }
    return true;
  });
}

export const SORTS = [
  { key: 'code', label: 'Number' },
  { key: 'name', label: 'Name' },
  { key: 'rarity', label: 'Rarity' },
  { key: 'price', label: 'Price' },
  { key: 'added', label: 'Recently added' },
];

export function sortCards(cards, key) {
  const byCode = (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true });
  const compare = {
    code: byCode,
    name: (a, b) => a.name.localeCompare(b.name) || byCode(a, b),
    rarity: (a, b) => rarityRank(b.rarity) - rarityRank(a.rarity) || byCode(a, b),
    price: (a, b) => (b.price || 0) - (a.price || 0) || byCode(a, b),
    added: (a, b) => (b.addedAt || '').localeCompare(a.addedAt || '') || byCode(a, b),
  }[key] || byCode;
  return [...cards].sort(compare);
}

export const formatPrice = value =>
  value == null || value === '' ? '—' : `$${Number(value).toFixed(2)}`;
