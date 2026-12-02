// "For sale" document (Firestore profiles/{uid}/optcg/sale, cached in localStorage):
//
// {
//   v: 1,
//   items: { [cardId]: { q, price, cond, note, listedAt, card: { ...card fields } } },
//   updatedAt: ISO string,
// }
//
// Cards can come from any set / deck (or not be in the collection at all). Each item keeps
// a full copy of the card (cost, power, life, text…) so buyers can search and filter by
// every property without one API call per set.

import { imageUrl } from './cards.js';

export const SALE_DOC = {
  path: uid => ['profiles', uid, 'optcg', 'sale'],
  cacheKey: 'optcg-sale',
  pendingKey: 'optcg-sale-pending',
};

export const CONDITIONS = [
  { key: 'NM', label: 'Near Mint' },
  { key: 'LP', label: 'Lightly Played' },
  { key: 'MP', label: 'Moderately Played' },
  { key: 'HP', label: 'Heavily Played' },
  { key: 'DMG', label: 'Damaged' },
];
export const conditionLabel = key => CONDITIONS.find(item => item.key === key)?.label || key || '';

export const NOTE_MAX = 200;

const CARD_FIELDS = ['code', 'name', 'setId', 'setName', 'rarity', 'color', 'type', 'cost', 'power',
  'counter', 'life', 'attribute', 'subTypes', 'text', 'price'];

// full copy of a card (data/cards.js shape), kept inside sale / wanted items
export function cardSnapshot(card) {
  const snapshot = {};
  for (const field of CARD_FIELDS) {
    if (card?.[field] != null && card[field] !== '') snapshot[field] = card[field];
  }
  return snapshot;
}

export const emptySale = () => ({ v: 1, items: {}, updatedAt: null });

const toPrice = value => {
  if (value === '' || value == null) return null;
  const number = Math.round(Number(value) * 100) / 100;
  return Number.isFinite(number) && number >= 0 ? number : null;
};

export function sanitizeItem(input) {
  if (!input || typeof input !== 'object') return null;
  const q = Math.max(0, Math.min(999, Math.round(Number(input.q))));
  if (!q) return null;
  const card = cardSnapshot(input.card);
  return {
    q,
    price: toPrice(input.price),
    cond: CONDITIONS.some(item => item.key === input.cond) ? input.cond : 'NM',
    note: String(input.note ?? '').trim().slice(0, NOTE_MAX),
    listedAt: input.listedAt || null,
    card,
  };
}

export function sanitizeSale(input) {
  const result = emptySale();
  if (!input || typeof input !== 'object') return result;
  for (const [id, item] of Object.entries(input.items || {})) {
    const clean = sanitizeItem(item);
    if (clean) result.items[id] = clean;
  }
  result.updatedAt = input.updatedAt || null;
  return result;
}

// card (data/cards.js shape) + form values -> stored item
export function toItem(card, { q, price, cond, note }, listedAt) {
  return sanitizeItem({ q, price, cond, note, listedAt: listedAt || new Date().toISOString(), card: cardSnapshot(card) });
}

// stored item -> card shape, plus the sale fields
export const fromItem = (id, item) => ({
  ...item.card,
  id,
  code: item.card.code || id,
  name: item.card.name || id,
  image: imageUrl(id),
  ask: item.price,
  forSale: item.q,
  cond: item.cond,
  note: item.note,
  addedAt: item.listedAt || '',
});
