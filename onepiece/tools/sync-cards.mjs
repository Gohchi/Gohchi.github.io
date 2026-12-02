// Copies the card data from https://optcgapi.com into onepiece/data/db/ (run by
// .github/workflows/optcg-sync.yml, or locally: `node onepiece/tools/sync-cards.mjs`).
//
//   data/db/sources.json        list of sets / decks + summary of the last run
//   data/db/cards/<ID>.json     slimmed raw cards of one set or deck
//
// The API is run for free by one person: requests go one at a time with a pause.
// A set that fails keeps its previous file; the run fails only if nothing worked.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toSources, slimCards, diffCards, buildStatus, stableJson, fileName } from './sync-core.mjs';

const API = 'https://optcgapi.com/api';
const PAUSE = 300;
const DB = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'db');
const CARDS = join(DB, 'cards');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function getJson(path, tries = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(`${API}/${path}`, { headers: { accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (error) {
      if (attempt >= tries) throw new Error(`${path}: ${error.message}`);
      await sleep(PAUSE * 5 * attempt);
    }
  }
}

async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return null;
  }
}

async function main() {
  await mkdir(CARDS, { recursive: true });
  const previous = await readJson(join(DB, 'sources.json'));

  const sets = await getJson('allSets/').catch(error => (console.warn(error.message), []));
  await sleep(PAUSE);
  const decks = await getJson('allDecks/').catch(error => (console.warn(error.message), []));
  let sources = toSources(sets, decks);
  if (!sources.length) {
    if (!previous?.sources?.length) throw new Error('No sets from the API and no previous data');
    console.warn('No set list from the API: keeping the previous one');
    sources = previous.sources.map(({ id, name, kind }) => ({ id, name, kind }));
  }

  const known = new Set((previous?.sources || []).map(source => source.id));
  const changes = {
    newSources: previous ? sources.filter(source => !known.has(source.id)).map(source => source.id) : [],
    removedSources: (previous?.sources || []).filter(old => !sources.some(source => source.id === old.id)).map(source => source.id),
    added: 0, removed: 0, priceChanges: 0, edited: 0,
    failed: [],
  };
  const counts = {};
  let changed = !previous || changes.newSources.length > 0 || changes.removedSources.length > 0;

  for (const source of sources) {
    const file = join(CARDS, `${fileName(source.id)}.json`);
    const old = await readJson(file);
    try {
      await sleep(PAUSE);
      const path = source.kind === 'deck' ? 'decks' : 'sets';
      const cards = slimCards(await getJson(`${path}/${encodeURIComponent(source.id)}/`));
      if (!cards.length && old?.length) throw new Error('empty response');
      const diff = diffCards(old, cards);
      for (const key of ['added', 'removed', 'priceChanges', 'edited']) changes[key] += diff[key];
      const text = stableJson(cards);
      if (!old || stableJson(old) !== text) {
        await writeFile(file, text);
        changed = true;
      }
      counts[source.id] = cards.length;
      console.log(`${source.id}: ${cards.length} cards (+${diff.added} −${diff.removed}, ${diff.priceChanges} prices)`);
    } catch (error) {
      console.warn(`${source.id}: failed (${error.message}), keeping the previous file`);
      changes.failed.push(source.id);
      counts[source.id] = old?.length || 0;
    }
  }

  if (changes.failed.length === sources.length) throw new Error('Every set failed: nothing updated');

  const status = buildStatus({ previous, sources, counts, changes, changed, now: new Date().toISOString() });
  await writeFile(join(DB, 'sources.json'), stableJson(status));
  console.log(`Done: ${status.totals.sources} sources, ${status.totals.cards} cards, ${changed ? 'data changed' : 'no changes'}.`);
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
