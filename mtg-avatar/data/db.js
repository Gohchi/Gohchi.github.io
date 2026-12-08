// Card data. Our own copy in data/db/ comes first (made by tools/sync-cards.mjs, run from
// the GitHub Action "MTG Avatar card data sync"); Scryfall is the fallback for a set that
// isn't in the copy yet. Both give the slim shape of data/scryfall.js.
//
// Responses are kept in Cache Storage for a day (stale copies are used offline).

import { SETS, fetchSetCards, fileName, searchUrl } from './scryfall.js';

const DB = new URL('./db/', import.meta.url).href; // /mtg-avatar/data/db/
const CACHE = 'mtg-avatar-data-v1';
const MAX_AGE = 24 * 60 * 60 * 1000;
const STAMP = 'x-cached-at';
const PAUSE = 120;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function fromCache(url) {
  if (!('caches' in self)) return null;
  try {
    const res = await (await caches.open(CACHE)).match(url);
    if (!res) return null;
    return { json: await res.json(), age: Date.now() - Number(res.headers.get(STAMP) || 0) };
  } catch {
    return null;
  }
}

async function toCache(url, json) {
  if (!('caches' in self)) return;
  try {
    await (await caches.open(CACHE)).put(url, new Response(JSON.stringify(json), {
      headers: { 'content-type': 'application/json', [STAMP]: String(Date.now()) },
    }));
  } catch {
    // quota / privacy mode: just don't cache
  }
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) {
    const error = new Error(`HTTP ${res.status}`);
    error.status = res.status;
    throw error;
  }
  return res.json();
}

// cached for a day; `make` builds the value when there's no fresh copy
async function cached(key, make) {
  const hit = await fromCache(key);
  if (hit && hit.age < MAX_AGE) return hit.json;
  try {
    const json = await make();
    await toCache(key, json);
    return json;
  } catch (error) {
    if (hit) return hit.json; // stale is better than nothing
    throw error;
  }
}

// one Scryfall request at a time for the whole page
let queue = Promise.resolve();
const politeFetch = url => {
  const run = queue.then(() => sleep(PAUSE)).then(() => fetchJson(url));
  queue = run.catch(() => {});
  return run;
};

// our copy of a set, or null (not synced yet / offline without cache)
const fromDb = code => cached(`${DB}cards/${fileName(code)}.json`, () => fetchJson(`${DB}cards/${fileName(code)}.json`))
  .then(list => (Array.isArray(list) && list.length ? list : null))
  .catch(() => null);

const fromScryfall = code => cached(searchUrl(code), () => fetchSetCards(code, politeFetch, () => sleep(PAUSE)));

// [{ code, name, kind, count }] in display order, with the date of the last sync
export async function getSets() {
  const status = await cached(`${DB}sets.json`, () => fetchJson(`${DB}sets.json`)).catch(() => null);
  const counts = Object.fromEntries((status?.sets || []).map(set => [set.code, set.count]));
  return {
    sets: SETS.map(set => ({ ...set, count: counts[set.code] ?? null })),
    updatedAt: status?.updatedAt || null,
  };
}

export async function getSetCards(code) {
  return (await fromDb(code)) || fromScryfall(code);
}

// the Jumpstart pack lists (data/jumpstart.js), [] when the file can't be loaded
export async function getJumpstartDecks() {
  const file = `${DB}jumpstart.json`;
  let json = await cached(file, () => fetchJson(file)).catch(() => null);
  // a copy cached before the Beginner Box decks were added (no `product`): fetch it again now
  if (json?.decks?.some(deck => !deck.product)) {
    json = await fetchJson(file).then(fresh => toCache(file, fresh).then(() => fresh)).catch(() => json);
  }
  return Array.isArray(json?.decks) ? json.decks : [];
}

// every card of every set: { cards: [...], failed: [code] }
export async function getAllCards() {
  const failed = [];
  const lists = await Promise.all(SETS.map(set => getSetCards(set.code).catch(error => {
    console.warn('[cards] could not load', set.code, error);
    failed.push(set.code);
    return [];
  })));
  return { cards: lists.flat(), failed };
}
