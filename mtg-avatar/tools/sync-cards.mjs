// Copies the Avatar: The Last Airbender card data from Scryfall into mtg-avatar/data/db/
// (run by .github/workflows/mtg-avatar-sync.yml, or locally: `node mtg-avatar/tools/sync-cards.mjs`).
//
//   data/db/sets.json          the sets + summary of the last run
//   data/db/cards/<code>.json  slim cards of one set (data/scryfall.js#slimCard)
//   data/db/jumpstart.json     the Jumpstart + Beginner Box pack lists, from MTGJSON (data/jumpstart.js#toDeck)
//
// Rerun it to refresh the prices. A set that fails keeps its previous file;
// the run fails only if nothing worked.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SETS, fetchSetCards, fileName } from '../data/scryfall.js';
import { MTGJSON, PRODUCTS, productOf, toDeck, sortDecks } from '../data/jumpstart.js';

const PAUSE = 150;
const DB = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'db');
const CARDS = join(DB, 'cards');
// Scryfall requires a User-Agent and an Accept header
const HEADERS = { 'user-agent': 'GohchiSite-MtgAvatarSync/1.0', accept: 'application/json' };

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const stableJson = value => JSON.stringify(value, null, 1) + '\n';

async function getJson(url, tries = 3) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: HEADERS }).catch(error => ({ ok: false, status: 0, error }));
    if (res.ok) return res.json();
    if (res.status === 404 || attempt >= tries) {
      const error = new Error(`${url}: ${res.error?.message || 'HTTP ' + res.status}`);
      error.status = res.status;
      throw error;
    }
    await sleep(PAUSE * 10 * attempt); // 429 / 5xx / network: wait and retry
  }
}

async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return null;
  }
}

const priceOf = card => JSON.stringify(card.prices);

async function main() {
  await mkdir(CARDS, { recursive: true });
  const previous = await readJson(join(DB, 'sets.json'));
  const sets = [];
  const changes = { added: 0, removed: 0, priceChanges: 0, failed: [] };
  const bySet = {}; // set code -> cards of this run (or the previous file)
  let changed = !previous;

  for (const set of SETS) {
    const file = join(CARDS, `${fileName(set.code)}.json`);
    const old = await readJson(file);
    try {
      await sleep(PAUSE);
      const cards = await fetchSetCards(set.code, getJson, () => sleep(PAUSE));
      if (!cards.length && old?.length) throw new Error('empty response');
      const before = new Map((old || []).map(card => [card.id, card]));
      for (const card of cards) {
        const was = before.get(card.id);
        if (!was) changes.added++;
        else if (priceOf(was) !== priceOf(card)) changes.priceChanges++;
        before.delete(card.id);
      }
      changes.removed += before.size;
      const text = stableJson(cards);
      if (!old || stableJson(old) !== text) {
        await writeFile(file, text);
        changed = true;
      }
      sets.push({ ...set, count: cards.length });
      bySet[set.code] = cards;
      console.log(`${set.code}: ${cards.length} cards`);
    } catch (error) {
      console.warn(`${set.code}: failed (${error.message}), keeping the previous file`);
      changes.failed.push(set.code);
      sets.push({ ...set, count: old?.length || 0 });
      bySet[set.code] = old || [];
    }
  }

  if (changes.failed.length === SETS.length) throw new Error('Every set failed: nothing updated');

  if (await syncJumpstart(bySet)) changed = true;

  const now = new Date().toISOString();
  const status = {
    v: 1,
    checkedAt: now,
    updatedAt: changed || !previous?.updatedAt ? now : previous.updatedAt,
    totals: { sets: sets.length, cards: sets.reduce((sum, set) => sum + set.count, 0) },
    sets,
    changes,
  };
  await writeFile(join(DB, 'sets.json'), stableJson(status));
  console.log(`Done: ${status.totals.cards} cards, +${changes.added} −${changes.removed}, ${changes.priceChanges} price changes.`);
}

// Pack lists (Jumpstart + Beginner Box) from MTGJSON -> data/db/jumpstart.json.
// Returns true when the file changed. A failure keeps the previous file (the lists don't change).
// bySet: set code -> slim cards, for the front cards (jtla, ftla)
async function syncJumpstart(bySet) {
  const file = join(DB, 'jumpstart.json');
  const old = await readJson(file);
  try {
    const list = (await getJson(`${MTGJSON}/DeckList.json`)).data
      .map(deck => ({ ...deck, product: productOf(deck) }))
      .filter(deck => deck.product);
    const decks = [];
    for (const entry of list) {
      await sleep(PAUSE);
      const deck = (await getJson(`${MTGJSON}/decks/${entry.fileName}.json`)).data;
      decks.push(toDeck(entry.fileName, deck, entry.product, bySet[PRODUCTS[entry.product].frontSet] || []));
    }
    if (!decks.length) throw new Error('no packs found');
    const text = stableJson({ v: 1, source: 'mtgjson', decks: sortDecks(decks) });
    if (old && stableJson(old) === text) return false;
    await writeFile(file, text);
    console.log(`packs: ${decks.length} decks`);
    return true;
  } catch (error) {
    console.warn(`packs: failed (${error.message}), keeping the previous file`);
    return false;
  }
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
