// "For sale & trade" document (Firestore profiles/{uid}/ygo/sale, cached in localStorage):
//
// {
//   v: 1,
//   items: { [cardId]: { q, mode, price, cond, note, group, listedAt, card: { ...card fields } } },
//   groups: { [groupId]: { name, note, createdAt } },   optional, each has its own page + QR
//   updatedAt: ISO string,
// }
//
// mode: 'sale' (money), 'trade' (cards in exchange) or 'both'. Older items have no mode: 'sale'.
// Cards can come from any set / deck (or not be in the collection at all). Each item keeps
// a full copy of the card (type, level, ATK, text…) so buyers can search and filter by
// every property without one API call per set.

import { imageUrl, largeImageUrl } from './cards.js';

export const SALE_DOC = {
  path: uid => ['profiles', uid, 'ygo', 'sale'],
  cacheKey: 'ygo-sale',
  pendingKey: 'ygo-sale-pending',
};

export const CONDITIONS = [
  { key: 'NM', label: 'Near Mint' },
  { key: 'LP', label: 'Lightly Played' },
  { key: 'MP', label: 'Moderately Played' },
  { key: 'HP', label: 'Heavily Played' },
  { key: 'DMG', label: 'Damaged' },
];
export const conditionLabel = key => CONDITIONS.find(item => item.key === key)?.label || key || '';

export const MODES = [
  { key: 'sale', label: 'Sell' },
  { key: 'trade', label: 'Trade' },
  { key: 'both', label: 'Both' },
];
export const forMoney = mode => mode !== 'trade'; // 'sale' | 'both'
export const forTrade = mode => mode === 'trade' || mode === 'both';
export const modeLabel = mode => (mode === 'trade' ? 'Trade only' : mode === 'both' ? 'Sale or trade' : 'For sale');

export const NOTE_MAX = 200;
export const GROUP_NAME_MAX = 40;
export const DEFAULT_GROUP_NAME = 'New group';

const CARD_FIELDS = ['code', 'passcode', 'name', 'setId', 'setName', 'rarity', 'rarityCode', 'frameType', 'type', 'race',
  'attribute', 'archetype', 'level', 'atk', 'def', 'linkval', 'linkmarkers', 'scale', 'text', 'price'];

// full copy of a card (data/cards.js shape), kept inside sale / wanted items
export function cardSnapshot(card) {
  const snapshot = {};
  for (const field of CARD_FIELDS) {
    if (card?.[field] != null && card[field] !== '') snapshot[field] = card[field];
  }
  return snapshot;
}

export const emptySale = () => ({ v: 1, items: {}, groups: {}, updatedAt: null });

const toPrice = value => {
  if (value === '' || value == null) return null;
  const number = Math.round(Number(value) * 100) / 100;
  return Number.isFinite(number) && number >= 0 ? number : null;
};

const cleanGroupName = name => String(name ?? '').trim().slice(0, GROUP_NAME_MAX) || DEFAULT_GROUP_NAME;

export const makeGroup = (name, note = '') => ({
  name: cleanGroupName(name),
  note: String(note ?? '').trim().slice(0, NOTE_MAX),
  createdAt: new Date().toISOString(),
});

export function sanitizeItem(input, groups = null) {
  if (!input || typeof input !== 'object') return null;
  const q = Math.max(0, Math.min(999, Math.round(Number(input.q))));
  if (!q) return null;
  const mode = MODES.some(item => item.key === input.mode) ? input.mode : 'sale';
  const group = typeof input.group === 'string' && (!groups || groups[input.group]) ? input.group : '';
  return {
    q,
    mode,
    price: forMoney(mode) ? toPrice(input.price) : null,
    cond: CONDITIONS.some(item => item.key === input.cond) ? input.cond : 'NM',
    note: String(input.note ?? '').trim().slice(0, NOTE_MAX),
    group,
    listedAt: input.listedAt || null,
    card: cardSnapshot(input.card),
  };
}

export function sanitizeSale(input) {
  const result = emptySale();
  if (!input || typeof input !== 'object') return result;
  for (const [id, group] of Object.entries(input.groups || {})) {
    if (!group || typeof group !== 'object') continue;
    result.groups[id] = { ...makeGroup(group.name, group.note), createdAt: group.createdAt || null };
  }
  for (const [id, item] of Object.entries(input.items || {})) {
    const clean = sanitizeItem(item, result.groups);
    if (clean) result.items[id] = clean;
  }
  result.updatedAt = input.updatedAt || null;
  return result;
}

// card (data/cards.js shape) + form values -> stored item
export function toItem(card, { q, mode, price, cond, note, group }, listedAt) {
  return sanitizeItem({
    q, mode, price, cond, note, group,
    listedAt: listedAt || new Date().toISOString(),
    card: cardSnapshot(card),
  });
}

// stored item -> card shape, plus the listing fields
export const fromItem = (id, item) => ({
  ...item.card,
  id,
  code: item.card.code || id,
  name: item.card.name || id,
  image: imageUrl(id),
  imageLarge: largeImageUrl(id),
  ask: item.price,
  forSale: item.q,
  mode: item.mode || 'sale',
  sale: forMoney(item.mode),
  trade: forTrade(item.mode),
  cond: item.cond,
  note: item.note,
  groupId: item.group || '',
  addedAt: item.listedAt || '',
});

// groups ordered by creation (oldest first): [{ id, name, note, createdAt }]
export const sortedGroups = sale =>
  Object.entries(sale.groups || {})
    .map(([id, group]) => ({ id, ...group }))
    .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));

// tile label: "$4.00", "Trade", "$4.00 · Trade", "Ask"
export function listingTag(price, { sale = true, trade = false } = {}, format) {
  const money = sale ? (price != null ? format(price) : 'Ask') : '';
  if (money && trade) return `${money} · Trade`;
  return money || (trade ? 'Trade' : '');
}
