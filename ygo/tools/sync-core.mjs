// Pure helpers for the card data (no Node / browser APIs). Used by sync-cards.mjs to
// write our copy in data/db/, and by data/ygo-api.js to read the YGOPRODeck API
// directly when there is no copy, so both give the same shape.
//
// A "printing" is one card in one set with one rarity (LOB-EN001 Ultra Rare). It is
// what a collection counts:
//   { id, code, rarity, rarityCode, price, passcode, name, type, frameType, race,
//     attribute, archetype, level, atk, def, linkval, linkmarkers, scale, desc }
// `id` = "<set code>_<rarity code>_<passcode>", e.g. "LOB-EN001_UR_89631139":
// unique per printing, and the passcode in it gives the image anywhere (orders, carts).

// "OP-01" -> "OP-01", anything odd -> "_" (same rule as data/ygo-api.js uses for file names)
export const fileName = id => String(id).replace(/[^A-Za-z0-9_-]/g, '_');

// rarities the API gives without a code
const RARITY_CODES = {
  'quarter century secret rare': 'QCScR',
  'platinum secret rare': 'PS',
  'grand master rare': 'GMR',
  'normal parallel rare': 'NPR',
  'extra secret rare': 'EScR',
  'extra secret': 'EScR',
  'ultra rare (pharaoh\'s rare)': 'URPR',
  'starfoil': 'SFR',
  'duel terminal normal rare parallel rare': 'DNRPR',
};

// "(UR)" -> "UR"; no code: known name, or the initials ("Some New Rare" -> "SNR")
export function rarityCodeOf(rarity, code) {
  const fromCode = String(code || '').replace(/[^A-Za-z0-9]/g, '');
  if (fromCode) return fromCode;
  const name = String(rarity || '').trim().toLowerCase();
  if (RARITY_CODES[name]) return RARITY_CODES[name];
  const initials = name.split(/[^a-z0-9]+/).filter(Boolean).map(word => /^\d+$/.test(word) ? word : word[0].toUpperCase()).join('');
  return initials || 'X';
}

export const printingId = (code, rarityCode, passcode) =>
  `${fileName(code)}_${rarityCode}_${passcode}`;

// the passcode at the end of a printing id ('' when there is none)
export const passcodeOf = id => (String(id).match(/_(\d+)$/) || [])[1] || '';

// cardsets.php -> [{ id, code, name, date, count }], newest first.
// Some set codes are used by several sets (tins, waves, reprints…): the oldest keeps the
// code, the later ones get their release date in the id ("CT10-20131122"), so every set
// has its own id / file.
export function toSources(sets) {
  const list = (Array.isArray(sets) ? sets : [])
    .filter(set => set?.set_name)
    .map(set => ({
      code: String(set.set_code || '').trim() || fileName(set.set_name),
      name: String(set.set_name).trim(),
      date: set.tcg_date || '',
      count: Number(set.num_of_cards) || 0,
    }));
  const seenNames = new Set();
  const unique = list.filter(set => !seenNames.has(set.name) && seenNames.add(set.name));
  // oldest first: the first set with a code keeps it, later ones get their date
  // (so an id never changes when a new set reuses an old code)
  const byAge = [...unique].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || a.name.localeCompare(b.name));
  const used = new Set();
  const sources = byAge.map(set => {
    let id = fileName(set.code);
    if (used.has(id)) id = fileName(`${set.code}-${set.date.replace(/-/g, '') || 'x'}`);
    for (let n = 2; used.has(id); n++) id = fileName(`${set.code}-${set.date.replace(/-/g, '')}-${n}`);
    used.add(id);
    return { id, ...set };
  });
  return sources.sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));
}

const RAW_FIELDS = ['name', 'type', 'frameType', 'race', 'attribute', 'archetype', 'level', 'atk', 'def', 'linkval', 'linkmarkers', 'scale', 'desc'];

const byPrintingCode = (a, b) =>
  a.code.localeCompare(b.code, 'en', { numeric: true }) || a.rarityCode.localeCompare(b.rarityCode) || a.id.localeCompare(b.id);

// cardinfo.php cards -> Map(set name -> [printing]); stable order (unchanged data = no git diff)
export function printingsBySet(cards) {
  if (!Array.isArray(cards)) throw new Error('Unexpected response (not a list of cards)');
  const sets = new Map();
  for (const card of cards) {
    if (!card?.id) continue;
    const base = {};
    for (const field of RAW_FIELDS) base[field] = card[field] ?? null;
    for (const print of card.card_sets || []) {
      if (!print?.set_name || !print.set_code) continue;
      const rarityCode = rarityCodeOf(print.set_rarity, print.set_rarity_code);
      const id = printingId(print.set_code, rarityCode, card.id);
      if (!sets.has(print.set_name)) sets.set(print.set_name, new Map());
      const list = sets.get(print.set_name);
      if (list.has(id)) continue;
      const price = Number(print.set_price);
      list.set(id, {
        id,
        code: print.set_code,
        rarity: print.set_rarity || '',
        rarityCode,
        price: price > 0 ? price : null,
        passcode: card.id,
        ...base,
      });
    }
  }
  return new Map([...sets].map(([name, list]) => [name, [...list.values()].sort(byPrintingCode)]));
}

// the printings of one set (the API fallback for one set)
export const printingsOf = (cards, setName) => printingsBySet(cards).get(setName) || [];

// what changed between the previous file and the new list
export function diffCards(previous, next) {
  const before = new Map((previous || []).map(card => [card.id, card]));
  const after = new Map(next.map(card => [card.id, card]));
  let added = 0;
  let removed = 0;
  let priceChanges = 0;
  let edited = 0;
  for (const [key, card] of after) {
    const old = before.get(key);
    if (!old) { added++; continue; }
    if (old.price !== card.price) priceChanges++;
    if (RAW_FIELDS.some(field => JSON.stringify(old[field]) !== JSON.stringify(card[field]))) edited++;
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
