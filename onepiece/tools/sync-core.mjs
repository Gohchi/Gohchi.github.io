// Pure helpers for the card data sync (no Node / browser APIs), used by sync-cards.mjs.
// Kept separate so the logic can be tried in a browser too.

// the raw optcgapi fields data/cards.js#fromApi reads; everything else is dropped
export const FIELDS = [
  'card_image_id', 'card_set_id', 'card_name', 'set_id', 'set_name', 'rarity', 'card_color',
  'card_type', 'card_cost', 'card_power', 'counter_amount', 'life', 'attribute', 'sub_types',
  'card_text', 'market_price', 'card_image',
];

// "OP-01" -> "OP-01", anything odd -> "_" (same rule as data/optcg-api.js#dbFile)
export const fileName = id => String(id).replace(/[^A-Za-z0-9_-]/g, '_');

export const cardKey = card => card.card_image_id || card.card_set_id;

// [{ set_name, set_id }] + [{ structure_deck_name, structure_deck_id }] -> [{ id, name, kind }]
export function toSources(sets, decks) {
  const list = [
    ...(Array.isArray(sets) ? sets : []).map(set => ({ id: set.set_id, name: set.set_name, kind: 'set' })),
    ...(Array.isArray(decks) ? decks : []).map(deck => ({ id: deck.structure_deck_id, name: deck.structure_deck_name, kind: 'deck' })),
  ].filter(source => source.id);
  const seen = new Set();
  return list.filter(source => !seen.has(source.id) && seen.add(source.id));
}

// keep known fields, one entry per printing, stable order (so unchanged data = no git diff)
export function slimCards(cards) {
  if (!Array.isArray(cards)) throw new Error('Unexpected response (not a list of cards)');
  const byKey = new Map();
  for (const card of cards) {
    const key = cardKey(card);
    if (!key || byKey.has(key)) continue;
    const slim = {};
    for (const field of FIELDS) slim[field] = card[field] ?? null;
    byKey.set(key, slim);
  }
  return [...byKey.values()].sort((a, b) => cardKey(a).localeCompare(cardKey(b), 'en', { numeric: true }));
}

// what changed between the previous file and the new list
export function diffCards(previous, next) {
  const before = new Map((previous || []).map(card => [cardKey(card), card]));
  const after = new Map(next.map(card => [cardKey(card), card]));
  let added = 0;
  let removed = 0;
  let priceChanges = 0;
  let edited = 0;
  for (const [key, card] of after) {
    const old = before.get(key);
    if (!old) { added++; continue; }
    if (old.market_price !== card.market_price) priceChanges++;
    if (FIELDS.some(field => field !== 'market_price' && old[field] !== card[field])) edited++;
  }
  for (const key of before.keys()) if (!after.has(key)) removed++;
  return { added, removed, priceChanges, edited };
}

export const stableJson = value => JSON.stringify(value, null, 1) + '\n';

// summary written to data/db/sources.json (read by the app and the admin page)
export function buildStatus({ previous, sources, counts, changes, changed, now }) {
  const cards = sources.reduce((sum, source) => sum + (counts[source.id] || 0), 0);
  return {
    v: 1,
    checkedAt: now,
    updatedAt: changed || !previous?.updatedAt ? now : previous.updatedAt,
    totals: { sources: sources.length, cards },
    sources: sources.map(source => ({ ...source, count: counts[source.id] || 0 })),
    changes,
  };
}
