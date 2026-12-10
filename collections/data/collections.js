// Collection + item model. Everything that comes from Firestore, the cache or the
// seed goes through sanitize*, so the views can trust the shape.
//
// collection: { id, name, subtitle, kind, publisher, country, description, url, image,
//               color, order, items }
// item:       { id, number, status, title, originalTitle, author, editors, year, editionYear,
//               cover, synopsis, notes, format, isbn, translator, coverArtist, source }
//   year: first published (original), editionYear: this edition

// 'none': part of the collection, but I neither have it nor want it
export const STATUSES = {
  have: { label: 'Have', icon: '✓', long: 'In my collection' },
  want: { label: 'Want', icon: '☆', long: 'Still looking for it' },
  none: { label: 'Others', icon: '–', long: 'Not on my lists' },
};
const STATUS_CYCLE = { have: 'want', want: 'none', none: 'have' };
export const nextStatus = status => STATUS_CYCLE[status] || 'have';

export const SORTS = {
  number: 'Number',
  title: 'Title',
  author: 'Author',
  year: 'Year',
};

const DEFAULT_COLOR = '#1d3f8f';

const text = value => (typeof value === 'string' ? value.trim() : '');
const int = value => {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : null;
};

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const slugify = value => text(value)
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  .slice(0, 60);

export function sanitizeItem(raw = {}) {
  return {
    id: text(raw.id) || newId(),
    number: int(raw.number),
    status: raw.status in STATUSES ? raw.status : 'none',
    title: text(raw.title) || 'Untitled',
    originalTitle: text(raw.originalTitle),
    author: text(raw.author),
    editors: text(raw.editors),
    year: int(raw.year),
    editionYear: int(raw.editionYear),
    cover: text(raw.cover),
    synopsis: text(raw.synopsis),
    notes: text(raw.notes),
    format: text(raw.format),
    isbn: text(raw.isbn),
    translator: text(raw.translator),
    coverArtist: text(raw.coverArtist),
    source: text(raw.source),
  };
}

export function sanitizeCollection(raw = {}) {
  const name = text(raw.name) || 'Untitled collection';
  return {
    id: text(raw.id) || slugify(name) || newId(),
    name,
    subtitle: text(raw.subtitle),
    kind: text(raw.kind) || 'books',
    publisher: text(raw.publisher),
    country: text(raw.country),
    description: text(raw.description),
    url: text(raw.url),
    image: text(raw.image),
    color: /^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color : DEFAULT_COLOR,
    order: int(raw.order) ?? 0,
    items: Array.isArray(raw.items) ? raw.items.map(sanitizeItem) : [],
  };
}

export const sortCollections = list =>
  [...list].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));

export function stats(collection) {
  const count = status => collection.items.filter(item => item.status === status).length;
  const total = collection.items.length;
  const have = count('have');
  return { total, have, want: count('want'), none: count('none'), percent: total ? Math.round((have / total) * 100) : 0 };
}

// accent- and case-insensitive
const fold = value => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function matches(item, query) {
  const q = fold(query).trim();
  if (!q) return true;
  return fold([item.number, item.title, item.originalTitle, item.author, item.editors, item.year].join(' ')).includes(q);
}

const nullsLast = (a, b, compare) => (a == null) - (b == null) || (a == null ? 0 : compare(a, b));

export function sortItems(items, key) {
  const byNumber = (a, b) => nullsLast(a.number, b.number, (x, y) => x - y) || a.title.localeCompare(b.title);
  const compare = {
    number: byNumber,
    title: (a, b) => a.title.localeCompare(b.title),
    author: (a, b) => a.author.localeCompare(b.author) || byNumber(a, b),
    year: (a, b) => nullsLast(a.year ?? a.editionYear, b.year ?? b.editionYear, (x, y) => x - y) || byNumber(a, b),
  }[key] || byNumber;
  return [...items].sort(compare);
}

// Name of the site an item's data comes from
const SOURCE_NAMES = { 'tercerafundacion.net': 'Tercera Fundación', 'ivrea.com.ar': 'Ivrea' };
function sourceName(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    return SOURCE_NAMES[host] || host;
  } catch {
    return 'Source';
  }
}

// "Where to read more" links, built from the item (no API calls)
export function lookupLinks(item) {
  const title = item.originalTitle || item.title;
  const q = encodeURIComponent([title, item.author].filter(Boolean).join(' '));
  return [
    item.source && { label: sourceName(item.source), url: item.source },
    { label: 'Wikipedia', url: `https://en.wikipedia.org/w/index.php?search=${q}` },
    { label: 'Goodreads', url: `https://www.goodreads.com/search?q=${q}` },
    { label: 'Open Library', url: `https://openlibrary.org/search?q=${q}` },
  ].filter(Boolean);
}

// Plain-text list to take to a bookstore
export function wantList(collection) {
  const lines = sortItems(collection.items.filter(item => item.status === 'want'), 'number')
    .map(item => `${item.number != null ? item.number + ' - ' : ''}${item.title}${item.author ? ' (' + item.author + ')' : ''}`);
  return `${collection.name}${collection.publisher ? ' - ' + collection.publisher : ''}\n${lines.join('\n')}`;
}
