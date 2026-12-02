// "Looking for" document (Firestore profiles/{uid}/optcg/wanted, public):
//
// {
//   v: 1,
//   lists: {
//     [listId]: { name, note, createdAt, items: { [cardId]: { q, addedAt, card: { ...card fields } } } },
//   },
//   updatedAt,
// }
//
// Each item keeps a full copy of the card (like sale items), so the public page works
// without the card API.

import { imageUrl } from './cards.js';
import { cardSnapshot } from './sale.js';

export const WANTED_DOC = {
  path: uid => ['profiles', uid, 'optcg', 'wanted'],
  cacheKey: 'optcg-wanted',
  pendingKey: 'optcg-wanted-pending',
};

export const LIST_NAME_MAX = 40;
export const LIST_NOTE_MAX = 200;
export const DEFAULT_LIST_NAME = 'Looking for';

export const emptyWanted = () => ({ v: 1, lists: {}, updatedAt: null });

export const newListId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const cleanName = name => String(name ?? '').trim().slice(0, LIST_NAME_MAX) || DEFAULT_LIST_NAME;

export function sanitizeWanted(input) {
  const result = emptyWanted();
  if (!input || typeof input !== 'object') return result;
  for (const [listId, list] of Object.entries(input.lists || {})) {
    if (!list || typeof list !== 'object') continue;
    const items = {};
    for (const [cardId, item] of Object.entries(list.items || {})) {
      const q = Math.max(0, Math.min(99, Math.round(Number(item?.q))));
      if (!q) continue;
      items[cardId] = { q, addedAt: item.addedAt || null, card: cardSnapshot(item.card) };
    }
    result.lists[listId] = {
      name: cleanName(list.name),
      note: String(list.note ?? '').trim().slice(0, LIST_NOTE_MAX),
      createdAt: list.createdAt || null,
      items,
    };
  }
  result.updatedAt = input.updatedAt || null;
  return result;
}

export const makeList = (name, note = '') => ({
  name: cleanName(name),
  note: String(note ?? '').trim().slice(0, LIST_NOTE_MAX),
  createdAt: new Date().toISOString(),
  items: {},
});

export const toWantedItem = (card, q, addedAt) => ({
  q,
  addedAt: addedAt || new Date().toISOString(),
  card: cardSnapshot(card),
});

// stored item -> card shape (data/cards.js), plus `wanted` copies
export const fromWantedItem = (id, item) => ({
  ...item.card,
  id,
  code: item.card.code || id,
  name: item.card.name || id,
  image: imageUrl(id),
  wanted: item.q,
  addedAt: item.addedAt || '',
});

// lists ordered by creation (oldest first)
export const sortedLists = wanted =>
  Object.entries(wanted.lists)
    .map(([id, list]) => ({ id, ...list }))
    .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
