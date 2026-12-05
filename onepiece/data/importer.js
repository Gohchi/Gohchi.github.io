// Deck-list importer (Collection → "Import deck list"). Reads the exports of the OP.TCG app:
//   SIM      1xOP12-020                       one line per card: copies "x" code
//   TOPDECK  ["Exported from OP.TCG", "OP12-020", "OP10-036", "OP10-036"]   one string per copy
//   EGMAN    1 OP12-020 Roronoa Zoro          copies, code, name (the name is ignored)
// Codes like OP12-020, ST01-012, EB01-001, PRB01-001, P-001, with an optional _p1 (alt art).

import { getSources, getSourceCards } from './optcg-api.js';
import { fromApi } from './cards.js';

const CODE = '([A-Z]{1,4}\\d{0,3}-\\d{3}(?:_[A-Za-z]\\d{1,2})?)';
const CODE_ONLY = new RegExp(`^${CODE}$`, 'i');
const SIM_LINE = new RegExp(`^(\\d{1,3})\\s*[x×]\\s*${CODE}\\b`, 'i');
const EGMAN_LINE = new RegExp(`^(\\d{1,3})\\s+${CODE}(?:\\s+.*)?$`, 'i');
const MAX_QTY = 999;

// "op12-020_P1" -> "OP12-020_p1"
const normalizeCode = code => {
  const [base, printing] = code.split('_');
  return base.toUpperCase() + (printing ? '_' + printing.toLowerCase() : '');
};

// text -> { format: 'sim' | 'topdeck' | 'egman' | 'mixed' | '', items: [{ code, qty }], skipped: [line] }
export function parseDeckList(text) {
  const source = String(text ?? '').trim();
  const counts = new Map();
  const skipped = [];
  const formats = new Set();
  const add = (code, qty) => {
    const key = normalizeCode(code);
    counts.set(key, Math.min(MAX_QTY, (counts.get(key) || 0) + qty));
  };

  // TOPDECK: a JSON array of strings, one per copy
  if (source.startsWith('[')) {
    try {
      const list = JSON.parse(source);
      if (Array.isArray(list)) {
        for (const value of list) {
          const item = String(value ?? '').trim();
          if (CODE_ONLY.test(item)) add(item, 1);
          else if (item && !/^exported from/i.test(item)) skipped.push(item);
        }
        return result('topdeck', counts, skipped);
      }
    } catch {
      // not JSON after all: read it line by line
    }
  }

  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^(\/\/|#)/.test(line) || /^exported from/i.test(line)) continue;
    let match = line.match(SIM_LINE);
    if (match) {
      formats.add('sim');
    } else if ((match = line.match(EGMAN_LINE))) {
      formats.add('egman');
    } else if (CODE_ONLY.test(line)) {
      add(line, 1); // a bare code: one copy
      continue;
    } else {
      skipped.push(line);
      continue;
    }
    const qty = Number(match[1]);
    if (qty > 0) add(match[2], qty);
  }
  const format = formats.size > 1 ? 'mixed' : [...formats][0] || (counts.size ? 'sim' : '');
  return result(format, counts, skipped);
}

const result = (format, counts, skipped) => ({
  format,
  items: [...counts].map(([code, qty]) => ({ code, qty })),
  skipped,
});

export const FORMAT_LABELS = { sim: 'SIM', topdeck: 'TOPDECK', egman: 'EGMAN', mixed: 'Mixed' };

// "OP-12" / "OP14-EB04" -> "OP12" / "OP14EB04": the code prefixes it contains
const squash = id => id.replace(/-/g, '').toUpperCase();

// items [{ code, qty }] -> { found: [{ card, qty }], missing: [{ code, qty }], sets: [{ id, name, size }] }
// Loads only the sets / decks the codes point to (cached by data/optcg-api.js).
export async function resolveCodes(items) {
  const sources = await getSources();
  const prefixOf = code => code.split('-')[0].toUpperCase(); // "OP12", "ST01", "P"
  const wanted = new Set(items.map(item => prefixOf(item.code)));
  const needed = sources.filter(source => [...wanted].some(prefix => {
    const id = squash(source.id);
    // "OP12" -> OP-12; "EB04" -> OP14-EB04 and OP15-EB04 (prefixes without digits only match exactly)
    return id === prefix || (/\d/.test(prefix) && id.includes(prefix));
  }));

  const byCode = new Map(); // base code -> [card] (every printing)
  const byId = new Map(); // card id (with _pN) -> card
  const sets = [];
  await Promise.all(needed.map(async source => {
    try {
      const list = (await getSourceCards(source.id)).map(fromApi);
      sets.push({ id: source.id, name: source.name, size: list.length });
      for (const card of list) {
        byId.set(card.id, card);
        const base = String(card.code || '').toUpperCase();
        if (!byCode.has(base)) byCode.set(base, []);
        byCode.get(base).push(card);
      }
    } catch (error) {
      console.warn('[import] could not load', source.id, error);
    }
  }));

  const found = [];
  const missing = [];
  for (const item of items) {
    const [base] = item.code.split('_');
    const printings = byCode.get(base) || [];
    // the exact printing asked for, else the base one (id === code), else any printing
    const card = byId.get(item.code) || printings.find(print => print.id === base) || printings[0];
    if (card) found.push({ card, qty: item.qty });
    else missing.push(item);
  }
  found.sort((a, b) => a.card.code.localeCompare(b.card.code, undefined, { numeric: true }));
  return { found, missing, sets: sets.filter(set => found.some(({ card }) => card.setId === set.id)) };
}
