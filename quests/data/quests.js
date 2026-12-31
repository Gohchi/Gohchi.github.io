// Quest model: pure functions, no Firebase and no Vue.
//
// quest: { id, title, type, status, regular, items, createdBy, createdAt, completedAt, completedBy }
//   title:  '' = use the name of the type
//   status: 'active' | 'done'
//   regular: a list that never ends ("Habitual"): ticking its last item does not complete it
//   items:  [{ id, text, qty, done, order }] here, a map by item id in Firestore
//
// The functions that change a quest return a flat object of Firestore field paths
// ({ 'items.abc.done': true }), so two people can change different items at the same time.

import { TYPES, typeOf } from 'data/types.js';

// Replaced by the real Firestore values in data/firebase.js
export const NOW = Symbol('now');       // server time
export const REMOVE = Symbol('remove'); // delete the field

export const LIMITS = { title: 80, text: 80, qty: 20, items: 200 };

const text = (value, max) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const millis = value => (Number.isFinite(value) ? value : null);

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// accent- and case-insensitive
export const fold = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function sanitizeItem(raw = {}) {
  return {
    id: text(raw.id, 40) || newId(),
    text: text(raw.text, LIMITS.text),
    qty: text(raw.qty, LIMITS.qty),
    done: raw.done === true,
    order: Number.isFinite(raw.order) ? raw.order : 0,
  };
}

export function sanitizeQuest(raw = {}) {
  const items = Object.entries(raw.items && typeof raw.items === 'object' ? raw.items : {})
    .map(([id, item]) => sanitizeItem({ ...item, id }))
    // no text: the item was removed by one person while the other one was ticking it
    .filter(item => item.text)
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  return {
    id: raw.id,
    title: text(raw.title, LIMITS.title),
    type: typeOf(raw.type).id,
    status: raw.status === 'done' ? 'done' : 'active',
    regular: raw.regular === true,
    items,
    createdBy: text(raw.createdBy, 40),
    createdAt: millis(raw.createdAt),
    completedAt: millis(raw.completedAt),
    completedBy: text(raw.completedBy, 40),
  };
}

export const questTitle = quest => quest.title || typeOf(quest.type).label;

export function progress(quest) {
  const total = quest.items.length;
  const done = quest.items.filter(item => item.done).length;
  return { total, done, percent: total ? Math.round((done / total) * 100) : 0 };
}

export const findByText = (items, value) => items.find(item => fold(item.text) === fold(value));

// [{ type, quests }] in the order of TYPES, without the empty ones. Newest quests first.
export function groupByType(quests) {
  return TYPES
    .map(type => ({
      type,
      quests: quests.filter(quest => quest.type === type.id).sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)),
    }))
    .filter(group => group.quests.length);
}

export function matchesQuest(quest, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const haystack = fold([questTitle(quest), typeOf(quest.type).label, ...quest.items.map(item => item.text)].join(' '));
  return words.every(word => haystack.includes(word));
}

// Adds an item to a list that is still being written. A repeated one only updates its quantity.
export function addToList(items, { text: value, qty }) {
  const item = sanitizeItem({ text: value, qty, order: items.length });
  if (!item.text) return items;
  const existing = findByText(items, item.text);
  if (existing) return items.map(other => (other === existing ? { ...other, qty: item.qty || other.qty } : other));
  return items.length >= LIMITS.items ? items : [...items, item];
}

// ---------------------------------------------------------------------------
// Documents and changes for Firestore
// ---------------------------------------------------------------------------

const stored = ({ text, qty, done, order }) => ({ text, qty, done, order });

export function newQuestDoc({ title, type, regular, items = [] }, userName) {
  return {
    title: text(title, LIMITS.title),
    type: typeOf(type).id,
    status: 'active',
    ...(regular ? { regular: true } : {}), // absent on the normal ones
    items: Object.fromEntries(items.map((item, order) => [item.id, stored({ ...item, done: false, order })])),
    createdBy: userName,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

export const completeChanges = userName => ({ status: 'done', completedAt: NOW, completedBy: userName });

export const reopenChanges = () => ({ status: 'active', completedAt: REMOVE, completedBy: REMOVE });

// From the history: back to the active list, with every item pending
export const reactivateChanges = quest => ({
  ...reopenChanges(),
  ...Object.fromEntries(quest.items.map(item => [`items.${item.id}.done`, false])),
});

// Ticking the last pending item also completes the quest, unless it is a regular one
export function toggleChanges(quest, itemId, userName) {
  const item = quest.items.find(other => other.id === itemId);
  if (!item) return null;
  const done = !item.done;
  const completes = done && !quest.regular && quest.items.every(other => other.id === itemId || other.done);
  return {
    completes,
    changes: { [`items.${itemId}.done`]: done, ...(completes ? completeChanges(userName) : {}) },
  };
}

// null when there is nothing to add. A repeated item is updated, and pending again.
export function addItemChanges(quest, { text: value, qty }) {
  const item = sanitizeItem({ text: value, qty });
  if (!item.text) return null;
  const existing = findByText(quest.items, item.text);
  if (existing) {
    return {
      [`items.${existing.id}.done`]: false,
      [`items.${existing.id}.qty`]: item.qty || existing.qty,
    };
  }
  if (quest.items.length >= LIMITS.items) return null;
  const order = Math.max(-1, ...quest.items.map(other => other.order)) + 1;
  return { [`items.${item.id}`]: stored({ ...item, order }) };
}

export function editItemChanges(itemId, values) {
  const item = sanitizeItem(values);
  if (!item.text) return null;
  return { [`items.${itemId}.text`]: item.text, [`items.${itemId}.qty`]: item.qty };
}

export const removeItemChanges = itemId => ({ [`items.${itemId}`]: REMOVE });

export const infoChanges = ({ title, type, regular }) => ({
  title: text(title, LIMITS.title),
  type: typeOf(type).id,
  regular: regular ? true : REMOVE,
});
