// Copies the card data from https://db.ygoprodeck.com/api/v7 into ygo/data/db/ (run by
// .github/workflows/ygo-sync.yml, or locally: `node ygo/tools/sync-cards.mjs`).
//
//   data/db/sources.json        list of sets + summary of the last run
//   data/db/cards/<ID>.json     printings of one set (see sync-core.mjs)
//
// Only two requests: the set list and the whole card list (YGOPRODeck asks API users
// to keep a local copy instead of calling it for every page). A set without cards in
// the list (OCG only, not out yet) keeps its previous file.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toSources, printingsBySet, diffCards, buildStatus, stableJson, fileName } from './sync-core.mjs';

const API = 'https://db.ygoprodeck.com/api/v7';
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
      await sleep(2000 * attempt);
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

  const allSources = toSources(await getJson('cardsets.php'));
  if (!allSources.length) throw new Error('No sets from the API');
  await sleep(500);
  const { data } = await getJson('cardinfo.php');
  const bySet = printingsBySet(data);

  // sets with cards now, or that had a file before
  const before = new Map((previous?.sources || []).map(source => [source.id, source]));
  const sources = allSources.filter(source => bySet.get(source.name)?.length || before.get(source.id)?.count);

  const changes = {
    newSources: previous ? sources.filter(source => !before.has(source.id)).map(source => source.id) : [],
    removedSources: (previous?.sources || []).filter(old => !sources.some(source => source.id === old.id)).map(source => source.id),
    added: 0, removed: 0, priceChanges: 0, edited: 0,
    failed: [],
  };
  const counts = {};
  let changed = !previous || changes.newSources.length > 0 || changes.removedSources.length > 0;

  for (const source of sources) {
    const file = join(CARDS, `${fileName(source.id)}.json`);
    const old = await readJson(file);
    const cards = bySet.get(source.name) || [];
    if (!cards.length) {
      console.warn(`${source.id}: no cards in the list, keeping the previous file`);
      changes.failed.push(source.id);
      counts[source.id] = old?.length || 0;
      continue;
    }
    const diff = diffCards(old, cards);
    for (const key of ['added', 'removed', 'priceChanges', 'edited']) changes[key] += diff[key];
    const text = stableJson(cards);
    if (!old || stableJson(old) !== text) {
      await writeFile(file, text);
      changed = true;
    }
    counts[source.id] = cards.length;
    if (diff.added || diff.removed) console.log(`${source.id}: ${cards.length} cards (+${diff.added} −${diff.removed})`);
  }

  const status = buildStatus({ previous, sources, counts, changes, changed, now: new Date().toISOString() });
  await writeFile(join(DB, 'sources.json'), stableJson(status));
  console.log(`Done: ${status.totals.sources} sets, ${status.totals.cards} printings, ${changed ? 'data changed' : 'no changes'}.`);
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
