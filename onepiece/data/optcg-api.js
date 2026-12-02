// Card data. Our own copy in data/db/ comes first (made by tools/sync-cards.mjs, run from
// the GitHub Action "OPTCG card data sync"); https://optcgapi.com is the fallback, e.g.
// for a set that came out after the last sync. Both have the same raw card shape.
//
// The API is run for free by one person, so responses are kept in Cache Storage
// for a day: browsing the same set again costs no request. A stale copy is used
// when the network fails (offline).

const API = 'https://optcgapi.com/api';
const DB = new URL('../data/db/', import.meta.url).href; // /onepiece/data/db/
const CACHE = 'onepiece-api-v1';
const MAX_AGE = 24 * 60 * 60 * 1000;
const STAMP = 'x-cached-at';

const memory = new Map(); // url -> Promise<json>, avoids duplicate requests in one page load

// same rule as tools/sync-core.mjs#fileName
const dbFile = id => String(id).replace(/[^A-Za-z0-9_-]/g, '_');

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

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function load(url) {
  const cached = await fromCache(url);
  if (cached && cached.age < MAX_AGE) return cached.json;

  try {
    const json = await fetchJson(url);
    await toCache(url, json);
    return json;
  } catch (error) {
    if (cached) return cached.json; // stale is better than nothing
    throw error;
  }
}

function get(url) {
  if (!memory.has(url)) {
    const promise = load(url);
    promise.catch(() => memory.delete(url));
    memory.set(url, promise);
  }
  return memory.get(url);
}

// our copy, or null when there's none (not synced yet, missing set, offline without cache)
const fromDb = path => get(DB + path).catch(() => null);
const fromApi = path => get(`${API}/${path}`);

// [{ id, name, kind: 'set' | 'deck' }] booster sets first, then starter decks.
export async function getSources() {
  const status = await fromDb('sources.json');
  if (status?.sources?.length) return status.sources.map(({ id, name, kind }) => ({ id, name, kind }));

  const [sets, decks] = await Promise.all([
    fromApi('allSets/').catch(() => []),
    fromApi('allDecks/').catch(() => []),
  ]);
  const list = [
    ...sets.map(set => ({ id: set.set_id, name: set.set_name, kind: 'set' })),
    ...decks.map(deck => ({ id: deck.structure_deck_id, name: deck.structure_deck_name, kind: 'deck' })),
  ];
  if (!list.length) throw new Error('No sets available');
  return list;
}

// Raw API cards of a set ("OP-01", "EB-01", ...) or a starter deck ("ST-01", ...).
export async function getSourceCards(id) {
  const local = await fromDb(`cards/${dbFile(id)}.json`);
  if (Array.isArray(local) && local.length) return local;
  const path = /^ST-/i.test(id) ? 'decks' : 'sets';
  return fromApi(`${path}/${encodeURIComponent(id)}/`);
}

// Admin: the sync summary, always fresh from the server (null = never synced).
export async function getDbStatus() {
  const res = await fetch(`${DB}sources.json?t=${Date.now()}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// Admin: after a sync, forget the cached copies of our data so the new one is used.
export async function clearDbCache() {
  for (const url of [...memory.keys()]) if (url.startsWith(DB)) memory.delete(url);
  if (!('caches' in self)) return;
  try {
    const cache = await caches.open(CACHE);
    for (const request of await cache.keys()) {
      if (request.url.startsWith(DB)) await cache.delete(request);
    }
  } catch {
    // nothing cached
  }
}
