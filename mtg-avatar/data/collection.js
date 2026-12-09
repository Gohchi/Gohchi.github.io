// Collection document (Firestore mtg/avatar, cached in localStorage):
//
// {
//   v: 1,
//   cards: { [entryKey]: { q, a, g } },
//   groups: { [groupId]: { name, createdAt, cover? } },   // folders: decks, binders, imports…
//   updatedAt: ISO string,
// }
//
//   entryKey: the Scryfall id for regular copies, "<id>:foil" / "<id>:etched" for the other
//   finishes, so every finish is counted (and grouped) on its own.
//   q copies · a added (ISO) · g copies per group: { [groupId]: n }, the sum is at most q.
//   The rest is in "No group" (NO_GROUP): a system group that is never stored.
//
// Card details are not stored: they come from the card data (data/db.js).

export const NO_GROUP = 'none';
export const NO_GROUP_NAME = 'No group';
export const GROUP_NAME_MAX = 40;
export const DEFAULT_GROUP_NAME = 'New group';
export const DEFAULT_IMPORT_NAME = 'Imported cards';
export const MAX_QTY = 999;

export const entryKey = (id, finish = 'nonfoil') => (finish === 'nonfoil' ? id : `${id}:${finish}`);
export const splitKey = key => {
  const [id, finish = 'nonfoil'] = String(key).split(':');
  return { id, finish };
};

const cleanName = (name, fallback = DEFAULT_GROUP_NAME) =>
  String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, GROUP_NAME_MAX) || fallback;

export const COVER_MAX = 3;

// cover: up to 3 card ids picked for the group's preview (none: picked automatically)
export const cleanCover = cover =>
  [...new Set((Array.isArray(cover) ? cover : []).map(String).filter(id => /^[\w-]{1,64}$/.test(id)))].slice(0, COVER_MAX);

export function makeGroup(name, createdAt, cover) {
  const group = { name: cleanName(name), createdAt: createdAt || new Date().toISOString() };
  const ids = cleanCover(cover);
  if (ids.length) group.cover = ids;
  return group;
}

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
    if (groups[id] && count > 0) g[id] = Math.min(MAX_QTY, count);
  }
  const trimmed = trimGroups(g, entry.q, groups);
  const { g: _old, ...rest } = entry;
  return Object.keys(trimmed).length ? { ...rest, g: trimmed } : rest;
}

export const emptyCollection = () => ({ v: 1, cards: {}, groups: {}, updatedAt: null });

export const clampQty = qty => Math.max(0, Math.min(MAX_QTY, Math.round(Number(qty) || 0)));

export function sanitizeCollection(input) {
  const result = emptyCollection();
  if (!input || typeof input !== 'object') return result;

  for (const [id, group] of Object.entries(input.groups || {})) {
    if (group && typeof group === 'object') result.groups[id] = makeGroup(group.name, group.createdAt, group.cover);
  }
  for (const [key, entry] of Object.entries(input.cards || {})) {
    const q = clampQty(entry?.q);
    if (q > 0) result.cards[key] = withGroups({ q, a: String(entry.a || ''), g: entry.g }, result.groups);
  }
  result.updatedAt = input.updatedAt || null;
  return result;
}

// { [cardId]: { nonfoil, foil, etched } } from the entries
export function countsByCard(cards) {
  const counts = {};
  for (const [key, entry] of Object.entries(cards || {})) {
    const { id, finish } = splitKey(key);
    (counts[id] ||= { nonfoil: 0, foil: 0, etched: 0 })[finish] = entry.q || 0;
  }
  return counts;
}

// the copies in one group (or NO_GROUP): [{ key, id, finish, n }]
export function groupEntries(cards, groupId) {
  const list = [];
  for (const [key, entry] of Object.entries(cards || {})) {
    const n = qtyIn(entry, groupId);
    if (n > 0) list.push({ key, ...splitKey(key), n });
  }
  return list;
}
