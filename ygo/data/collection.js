// Collection document (what is stored in Firestore and cached in localStorage):
//
// {
//   v: 1,
//   cards: { [cardId]: { q, n, c, s, r, x, f, at, rc, l, p, a } },  // compact keys keep the doc small
//   sets:  { [setId]: { name, size } },                             // so view mode can show completion
//   updatedAt: ISO string,
// }
//
//   q qty · n name · c set code (LOB-EN001) · s setId · r rarity · x rarity code · f frame type
//   at attribute · rc race (monster / spell / trap type) · l level / rank · p market price · a added (ISO)

import { imageUrl, largeImageUrl } from './cards.js';
import { passcodeOf } from '../tools/sync-core.mjs';

export const COLLECTION_DOC = {
  path: uid => ['profiles', uid, 'ygo', 'collection'],
  cacheKey: 'ygo-collection',
  pendingKey: 'ygo-collection-pending',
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
  x: card.rarityCode,
  f: card.frameType,
  at: card.attribute ?? null,
  rc: card.race ?? null,
  l: card.level ?? null,
  p: card.price ?? null,
  a: addedAt || new Date().toISOString(),
});

// entry -> card shape of data/cards.js (only the fields the doc keeps)
export const fromEntry = (id, entry, sets = {}) => ({
  id,
  code: entry.c || id,
  passcode: passcodeOf(id),
  name: entry.n || id,
  setId: entry.s || '',
  setName: sets[entry.s]?.name || entry.s || '',
  rarity: entry.r || '',
  rarityCode: entry.x || '',
  frameType: entry.f || '',
  attribute: entry.at || '',
  race: entry.rc || '',
  level: entry.l ?? null,
  price: entry.p ?? null,
  addedAt: entry.a || '',
  image: imageUrl(id),
  imageLarge: largeImageUrl(id),
});
