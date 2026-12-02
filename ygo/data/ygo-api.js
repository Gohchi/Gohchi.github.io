// Card data. Our own copy in data/db/ comes first (made by tools/sync-cards.mjs, run from
// the GitHub Action "YGO card data sync"); the YGOPRODeck API is the fallback, e.g. for
// a set that came out after the last sync. Both give the same printing shape
// (tools/sync-core.mjs).
//
// YGOPRODeck asks API users not to call it for every page view, so responses are kept
// in Cache Storage for a day: browsing the same set again costs no request. A stale
// copy is used when the network fails (offline).

import { toSources, printingsOf, fileName } from '../tools/sync-core.mjs';

const API = 'https://db.ygoprodeck.com/api/v7';
const DB = new URL('../data/db/', import.meta.url).href; // /ygo/data/db/
const CACHE = 'ygo-api-v1';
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

// [{ id, code, name, date, count }], newest first
let sourcesPromise = null;
export function getSources() {
  if (!sourcesPromise) {
    sourcesPromise = (async () => {
      const status = await fromDb('sources.json');
      if (status?.sources?.length) return status.sources.map(({ id, code, name, date, count }) => ({ id, code, name, date, count }));
      const list = toSources(await fromApi('cardsets.php'));
      if (!list.length) throw new Error('No sets available');
      return list;
    })();
    sourcesPromise.catch(() => { sourcesPromise = null; });
  }
  return sourcesPromise;
}

export async function getSource(id) {
  return (await getSources()).find(source => source.id === id) || null;
}

// Printings of a set, by source id ("LOB", "CT10-20130830"…).
export async function getSourceCards(id) {
  const local = await fromDb(`cards/${fileName(id)}.json`);
  if (Array.isArray(local) && local.length) return local;
  const source = await getSource(id);
  if (!source) throw new Error(`Unknown set ${id}`);
  const json = await fromApi(`cardinfo.php?cardset=${encodeURIComponent(source.name)}`);
  return printingsOf(json?.data || [], source.name);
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
  sourcesPromise = null;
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
