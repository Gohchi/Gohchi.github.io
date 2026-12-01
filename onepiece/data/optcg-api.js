// Client for https://optcgapi.com (read-only, no auth, CORS open).
//
// The API is run for free by one person, so responses are kept in Cache Storage
// for a day: browsing the same set again costs no request. A stale copy is used
// when the network fails (offline).

const BASE = 'https://optcgapi.com/api';
const CACHE = 'onepiece-api-v1';
const MAX_AGE = 24 * 60 * 60 * 1000;
const STAMP = 'x-cached-at';

const memory = new Map(); // url -> Promise<json>, avoids duplicate requests in one page load

async function fromCache(url) {
  if (!('caches' in self)) return null;
  try {
    const cache = await caches.open(CACHE);
    const res = await cache.match(url);
    if (!res) return null;
    return { json: await res.json(), age: Date.now() - Number(res.headers.get(STAMP) || 0) };
  } catch {
    return null;
  }
}

async function toCache(url, json) {
  if (!('caches' in self)) return;
  try {
    const cache = await caches.open(CACHE);
    await cache.put(url, new Response(JSON.stringify(json), {
      headers: { 'content-type': 'application/json', [STAMP]: String(Date.now()) },
    }));
  } catch {
    // quota / privacy mode: just don't cache
  }
}

async function load(url) {
  const cached = await fromCache(url);
  if (cached && cached.age < MAX_AGE) return cached.json;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    await toCache(url, json);
    return json;
  } catch (error) {
    if (cached) return cached.json; // stale is better than nothing
    throw error;
  }
}

function get(path) {
  const url = `${BASE}/${path}`;
  if (!memory.has(url)) {
    const promise = load(url);
    promise.catch(() => memory.delete(url));
    memory.set(url, promise);
  }
  return memory.get(url);
}

// [{ id, name, kind: 'set' | 'deck' }] booster sets first, then starter decks.
export async function getSources() {
  const [sets, decks] = await Promise.all([
    get('allSets/').catch(() => []),
    get('allDecks/').catch(() => []),
  ]);
  const list = [
    ...sets.map(set => ({ id: set.set_id, name: set.set_name, kind: 'set' })),
    ...decks.map(deck => ({ id: deck.structure_deck_id, name: deck.structure_deck_name, kind: 'deck' })),
  ];
  if (!list.length) throw new Error('No sets available');
  return list;
}

// Raw API cards of a set ("OP-01", "EB-01", ...) or a starter deck ("ST-01", ...).
export function getSourceCards(id) {
  const path = /^ST-/i.test(id) ? 'decks' : 'sets';
  return get(`${path}/${encodeURIComponent(id)}/`);
}
