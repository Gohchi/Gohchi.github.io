// Collection document (what is stored in Firestore and cached in localStorage):
//
// {
//   v: 1,
//   cards: { [cardId]: { q, n, c, s, r, k, t, p, a, g } },  // compact keys keep the doc small
//   sets:  { [setId]: { name, size } },                   // so view mode can show completion
//   groups: { [groupId]: { name, createdAt } },           // folders: decks, binders, imports…
//   updatedAt: ISO string,
// }
//
//   q qty · n name · c code · s setId · r rarity · k color · t type · p market price · a added (ISO)
//   g copies per group: { [groupId]: n }, the sum is at most q. The rest is in "No group"
//     (NO_GROUP): a system group that is never stored, so cards without g are all there.

import { imageUrl } from './cards.js';

export const NO_GROUP = 'none';
export const NO_GROUP_NAME = 'No group';
export const GROUP_NAME_MAX = 40;
export const DEFAULT_GROUP_NAME = 'New group';
export const DEFAULT_IMPORT_NAME = 'Imported group';

const cleanName = (name, fallback = DEFAULT_GROUP_NAME) =>
  String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, GROUP_NAME_MAX) || fallback;

export const makeGroup = (name, createdAt) => ({
  name: cleanName(name),
  createdAt: createdAt || new Date().toISOString(),
});

// copies of the entry in named groups (not "No group")
export const groupedQty = entry => Object.values(entry?.g || {}).reduce((sum, n) => sum + n, 0);

// copies of the entry in one group; NO_GROUP: the ones in no named group
export function qtyIn(entry, groupId) {
  if (!entry) return 0;
  if (groupId === NO_GROUP) return Math.max(0, (entry.q || 0) - groupedQty(entry));
  return entry.g?.[groupId] || 0;
}

// groups oldest first
export const sortedGroups = doc =>
  Object.entries(doc?.groups || {})
    .map(([id, group]) => ({ id, ...group }))
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)) || a.id.localeCompare(b.id));

// where the copies are, for the card dialog: "Zoro deck ×2 · No group ×1" ('' when all in No group)
export function groupsLabel(entry, doc) {
  if (!entry?.g) return '';
  return [
    ...sortedGroups(doc).map(group => [group.name, qtyIn(entry, group.id)]),
    [NO_GROUP_NAME, qtyIn(entry, NO_GROUP)],
  ].filter(([, n]) => n > 0).map(([name, n]) => `${name} ×${n}`).join(' · ');
}

// g for a new quantity: fewer copies leave "No group" first, then the newest groups
export function trimGroups(g, q, groups = {}) {
  const next = { ...(g || {}) };
  let extra = Object.values(next).reduce((sum, n) => sum + n, 0) - q;
  if (extra <= 0) return next;
  const newestFirst = Object.keys(next).sort((a, b) =>
    String(groups[b]?.createdAt || '').localeCompare(String(groups[a]?.createdAt || '')));
  for (const id of newestFirst) {
    if (extra <= 0) break;
    const take = Math.min(next[id], extra);
    next[id] -= take;
    extra -= take;
    if (!next[id]) delete next[id];
  }
  return next;
}

// an entry with g cleaned up (known groups, whole numbers, sum ≤ q); no g when empty
export function withGroups(entry, groups) {
  const g = {};
  for (const [id, n] of Object.entries(entry.g || {})) {
    const count = Math.round(Number(n));
    if (groups[id] && count > 0) g[id] = Math.min(999, count);
  }
  const trimmed = trimGroups(g, entry.q, groups);
  const { g: _old, ...rest } = entry;
  return Object.keys(trimmed).length ? { ...rest, g: trimmed } : rest;
}

export const COLLECTION_DOC = {
  path: uid => ['profiles', uid, 'optcg', 'collection'],
  cacheKey: 'optcg-collection',
  pendingKey: 'optcg-collection-pending',
};

export const emptyCollection = () => ({ v: 1, cards: {}, sets: {}, groups: {}, updatedAt: null });

export function sanitizeCollection(input) {
  const result = emptyCollection();
  if (!input || typeof input !== 'object') return result;

  for (const [id, group] of Object.entries(input.groups || {})) {
    if (group && typeof group === 'object') result.groups[id] = makeGroup(group.name, group.createdAt);
  }
  for (const [id, entry] of Object.entries(input.cards || {})) {
    const q = Math.max(0, Math.min(999, Math.round(Number(entry?.q))));
    if (q > 0) result.cards[id] = withGroups({ ...entry, q }, result.groups);
  }
  for (const [id, set] of Object.entries(input.sets || {})) {
    if (set && typeof set === 'object') {
      result.sets[id] = { name: String(set.name || id), size: Number(set.size) || 0 };
    }
  }
  result.updatedAt = input.updatedAt || null;
  return result;
}

// (the store keeps the entry's g: see collectionStore.setQty)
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

