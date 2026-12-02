// Collection document (what is stored in Firestore and cached in localStorage):
//
// {
//   v: 1,
//   cards: { [cardId]: { q, n, c, s, r, k, t, p, a } },  // compact keys keep the doc small
//   sets:  { [setId]: { name, size } },                   // so view mode can show completion
//   updatedAt: ISO string,
// }
//
//   q qty · n name · c code · s setId · r rarity · k color · t type · p market price · a added (ISO)

import { imageUrl } from './cards.js';

export const COLLECTION_DOC = {
  path: uid => ['profiles', uid, 'optcg', 'collection'],
  cacheKey: 'optcg-collection',
  pendingKey: 'optcg-collection-pending',
};

export const emptyCollection = () => ({ v: 1, cards: {}, sets: {}, updatedAt: null });

export function sanitizeCollection(input) {
  const result = emptyCollection();
  if (!input || typeof input !== 'object') return result;

  for (const [id, entry] of Object.entries(input.cards || {})) {
    const q = Math.max(0, Math.min(999, Math.round(Number(entry?.q))));
    if (q > 0) result.cards[id] = { ...entry, q };
  }
  for (const [id, set] of Object.entries(input.sets || {})) {
    if (set && typeof set === 'object') {
      result.sets[id] = { name: String(set.name || id), size: Number(set.size) || 0 };
    }
  }
  result.updatedAt = input.updatedAt || null;
  return result;
}

export const toEntry = (card, q, addedAt) => ({
  q,
  n: card.name,
  c: card.code,
  s: card.setId,
  r: card.rarity,
  k: card.color,
  t: card.type,
  p: card.price ?? null,
  a: addedAt || new Date().toISOString(),
});

// entry -> card shape of data/cards.js (only the fields the doc keeps)
export const fromEntry = (id, entry, sets = {}) => ({
  id,
  code: entry.c || id,
  name: entry.n || id,
  setId: entry.s || '',
  setName: sets[entry.s]?.name || entry.s || '',
  rarity: entry.r || '',
  color: entry.k || '',
  type: entry.t || '',
  price: entry.p ?? null,
  addedAt: entry.a || '',
  image: imageUrl(id),
});

