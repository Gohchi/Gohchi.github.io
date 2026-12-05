// Card-list importer (Collection → "Import list"). Reads:
//   text lists (Moxfield, Arena, Archidekt, ManaBox "text" export…), one card per line:
//     2 Aang, at the Crossroads (TLA) 123 *F*
//     1x Katara, Water Tribe's Hope
//     Appa, Loyal Sky Bison [TLE] 45 foil
//   CSV exports with a header row (ManaBox, Moxfield, Deckbox…): the name, set code,
//   collector number, quantity and foil columns are found by their header.
// Lines are matched against the card data: set + number first, then set + name, then name.

import { FINISHES } from './scryfall.js';

const MAX_QTY = 999;
const FOIL_MARK = /\s*(?:\*F\*|\(foil\)|\[foil\]|\bfoil\b)\s*/i;
const ETCHED_MARK = /\s*(?:\*E\*|\(etched\)|\[etched\]|\betched\b)\s*/i;
// [qty[x]] name [(SET) [number]]
const LINE = /^(?:(\d{1,3})\s*[x×]?\s+)?(.+?)(?:\s+[([]([A-Za-z0-9]{2,6})[)\]](?:\s+([A-Za-z0-9★†-]+))?)?$/;

// text -> { format: 'text' | 'csv' | '', items: [{ qty, name, set, number, finish }], skipped: [line] }
export function parseList(text) {
  const source = String(text ?? '').replace(/^﻿/, '').trim();
  if (!source) return { format: '', items: [], skipped: [] };
  const lines = source.split(/\r?\n/);
  const csv = parseCsvList(lines);
  if (csv) return csv;

  const items = [];
  const skipped = [];
  for (const raw of lines) {
    let line = raw.trim();
    if (!line || /^(\/\/|#)/.test(line) || /^(deck|sideboard|commander|companion|maybeboard)\s*:?\s*$/i.test(line)) continue;
    let finish = 'nonfoil';
    if (ETCHED_MARK.test(line)) {
      finish = 'etched';
      line = line.replace(ETCHED_MARK, ' ').trim();
    } else if (FOIL_MARK.test(line)) {
      finish = 'foil';
      line = line.replace(FOIL_MARK, ' ').trim();
    }
    const match = line.match(LINE);
    if (!match || !match[2]) {
      skipped.push(raw.trim());
      continue;
    }
    items.push({
      qty: Math.min(MAX_QTY, Number(match[1] || 1)),
      name: match[2].trim(),
      set: (match[3] || '').toLowerCase(),
      number: match[4] || '',
      finish,
    });
  }
  return { format: items.length ? 'text' : '', items, skipped };
}

// --- CSV -------------------------------------------------------------------

function splitCsvLine(line, separator) {
  const cells = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === separator) { cells.push(cell); cell = ''; }
    else cell += char;
  }
  cells.push(cell);
  return cells.map(value => value.trim());
}

const COLUMNS = {
  name: ['name', 'card name', 'card'],
  set: ['set code', 'edition code', 'set', 'edition', 'expansion code'],
  number: ['collector number', 'card number', 'number', 'collector #', 'cn'],
  qty: ['quantity', 'count', 'qty', 'amount'],
  foil: ['foil', 'finish', 'printing', 'foil/etched'],
};

function parseCsvList(lines) {
  const header = lines[0];
  const separator = [',', ';', '\t'].find(sep => header.split(sep).length > 2);
  if (!separator) return null;
  const heads = splitCsvLine(header, separator).map(value => value.toLowerCase());
  const column = key => COLUMNS[key].map(name => heads.indexOf(name)).find(index => index !== -1) ?? -1;
  const at = { name: column('name'), set: column('set'), number: column('number'), qty: column('qty'), foil: column('foil') };
  if (at.name === -1) return null;

  const items = [];
  const skipped = [];
  for (const raw of lines.slice(1)) {
    if (!raw.trim()) continue;
    const cells = splitCsvLine(raw, separator);
    const name = cells[at.name];
    if (!name) {
      skipped.push(raw.trim());
      continue;
    }
    const foil = String(cells[at.foil] ?? '').toLowerCase();
    items.push({
      qty: Math.min(MAX_QTY, Math.max(1, Number(cells[at.qty]) || 1)),
      name,
      set: at.set === -1 ? '' : String(cells[at.set] || '').toLowerCase(),
      number: at.number === -1 ? '' : String(cells[at.number] || ''),
      finish: foil.includes('etched') ? 'etched' : foil === 'foil' || foil === 'true' || foil === 'yes' ? 'foil' : 'nonfoil',
    });
  }
  return { format: 'csv', items, skipped };
}

export const FORMAT_LABELS = { text: 'Text list', csv: 'CSV' };

// --- matching ----------------------------------------------------------------

const normalizeName = name => String(name).toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
// "Front // Back" -> both halves also match
const namesOf = card => [card.name, ...String(card.name).split(' // ')].map(normalizeName);

// items + every card -> { found: [{ card, finish, qty }], missing: [item] }
// The same card + finish twice is merged.
export function resolveItems(items, cards) {
  const byNumber = new Map();
  const byName = new Map();
  for (const card of cards) {
    byNumber.set(`${card.set}#${String(card.number).toLowerCase()}`, card);
    for (const name of namesOf(card)) {
      if (!byName.has(name)) byName.set(name, []);
      byName.get(name).push(card); // cards come sorted: main set + lowest number first
    }
  }

  const found = new Map();
  const missing = [];
  for (const item of items) {
    const named = byName.get(normalizeName(item.name)) || [];
    const numbered = item.set && item.number ? byNumber.get(`${item.set}#${item.number.toLowerCase()}`) : null;
    // set + number only wins when the name agrees (or no card has that name at all)
    const card =
      (numbered && namesOf(numbered).includes(normalizeName(item.name)) && numbered) ||
      (item.set && named.find(print => print.set === item.set)) ||
      named.find(print => !print.treatment) ||
      named[0] ||
      numbered;
    if (!card) {
      missing.push(item);
      continue;
    }
    // a finish the printing doesn't have: the first one it has
    const finish = card.finishes.includes(item.finish) ? item.finish : card.finishes.find(f => FINISHES.includes(f)) || 'nonfoil';
    const key = `${card.id}:${finish}`;
    const before = found.get(key);
    found.set(key, { card, finish, qty: Math.min(MAX_QTY, (before?.qty || 0) + item.qty) });
  }
  return { found: [...found.values()], missing };
}
