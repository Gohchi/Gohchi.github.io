// Scryfall (https://scryfall.com/docs/api) -> our slim card shape.
// Pure helpers plus a paged set download. Used by the browser (data/db.js, when the
// copy in data/db/ is missing) and by tools/sync-cards.mjs (Node), so no DOM / Node APIs.
//
// Slim card:
// { id, set, number, name, rarity, colors, identity, type, mana, cmc, text,
//   finishes: ['nonfoil' | 'foil' | 'etched'], treatment, prices: { usd, usd_foil, usd_etched },
//   image, imageBack? }

export const API = 'https://api.scryfall.com';

// Every Avatar: The Last Airbender product on Scryfall, in the order the app shows them.
// kind: 'main' | 'eternal' | 'promo' | 'extra'
export const SETS = [
  { code: 'tla', name: 'Avatar: The Last Airbender', kind: 'main' },
  { code: 'tle', name: 'Avatar: The Last Airbender Eternal', kind: 'eternal' },
  { code: 'ptla', name: 'Promos', kind: 'promo' },
  { code: 'jtla', name: 'Jumpstart Front Cards', kind: 'extra' },
  { code: 'ftla', name: 'Beginner Box Front Cards', kind: 'extra' },
  { code: 'ttla', name: 'Tokens', kind: 'extra' },
  { code: 'ttle', name: 'Eternal Tokens', kind: 'extra' },
  { code: 'atla', name: 'Art Series', kind: 'extra' },
  { code: 'atle', name: 'Eternal Art Series', kind: 'extra' },
  { code: 'stla', name: 'Substitute Cards', kind: 'extra' },
];

export const FINISHES = ['nonfoil', 'foil', 'etched'];
export const PRICE_KEY = { nonfoil: 'usd', foil: 'usd_foil', etched: 'usd_etched' };

export const searchUrl = code => `${API}/cards/search?` + new URLSearchParams({
  q: `e:${code}`,
  unique: 'prints',
  order: 'set',
  include_extras: 'true',
  include_variations: 'true',
}).toString();

const TREATMENTS = [
  [card => card.border_color === 'borderless', 'Borderless'],
  [card => card.frame_effects?.includes('showcase'), 'Showcase'],
  [card => card.frame_effects?.includes('extendedart'), 'Extended art'],
  [card => card.frame_effects?.includes('inverted'), 'Inverted'],
  [card => card.full_art && card.border_color !== 'borderless', 'Full art'],
  [card => card.promo_types?.includes('textured'), 'Textured'],
  [card => card.promo_types?.includes('serialized'), 'Serialized'],
  [card => card.promo_types?.includes('prerelease'), 'Prerelease'],
  [card => card.promo_types?.includes('promopack'), 'Promo pack'],
  [card => card.promo_types?.includes('buyabox'), 'Buy-a-Box'],
  [card => card.promo_types?.includes('bundle'), 'Bundle'],
];

// "Borderless · Textured", '' for the regular frame
export const treatmentOf = card => TREATMENTS.filter(([test]) => test(card)).map(([, label]) => label).join(' · ');

const price = value => (value == null || value === '' ? null : Number(value));
const joinFaces = (faces, key, glue) => faces.map(face => face[key]).filter(Boolean).join(glue);

export function slimCard(card) {
  const faces = Array.isArray(card.card_faces) ? card.card_faces : [];
  // single-image cards (split, adventure, flip) have image_uris on the card; double-faced ones per face
  const front = card.image_uris ? card : faces[0] || {};
  const back = !card.image_uris && faces[1]?.image_uris ? faces[1] : null;
  const slim = {
    id: card.id,
    set: card.set,
    number: String(card.collector_number ?? ''),
    name: card.name,
    rarity: card.rarity || '',
    colors: card.colors ?? faces[0]?.colors ?? [],
    identity: card.color_identity || [],
    type: card.type_line || joinFaces(faces, 'type_line', ' // '),
    mana: card.mana_cost ?? joinFaces(faces, 'mana_cost', ' // '),
    cmc: card.cmc ?? null,
    text: card.oracle_text ?? joinFaces(faces, 'oracle_text', '\n—\n'),
    finishes: FINISHES.filter(finish => (card.finishes || ['nonfoil']).includes(finish)),
    treatment: treatmentOf(card),
    prices: {
      usd: price(card.prices?.usd),
      usd_foil: price(card.prices?.usd_foil),
      usd_etched: price(card.prices?.usd_etched),
    },
    image: front.image_uris?.normal || '',
  };
  if (back) slim.imageBack = back.image_uris.normal;
  if (!slim.finishes.length) slim.finishes = ['nonfoil'];
  return slim;
}

export const byNumber = (a, b) => a.number.localeCompare(b.number, 'en', { numeric: true }) || a.id.localeCompare(b.id);

export function slimCards(cards) {
  if (!Array.isArray(cards)) throw new Error('Unexpected response (not a list of cards)');
  const seen = new Set();
  return cards
    .filter(card => card?.id && !seen.has(card.id) && seen.add(card.id))
    .map(slimCard)
    .sort(byNumber);
}

// getJson(url) -> parsed JSON (must throw on HTTP errors, with error.status);
// pause() between pages (Scryfall asks for 50–100 ms between requests)
export async function fetchSetCards(code, getJson, pause = async () => {}) {
  const raw = [];
  let url = searchUrl(code);
  while (url) {
    let page;
    try {
      page = await getJson(url);
    } catch (error) {
      if (error?.status === 404 && !raw.length) return []; // Scryfall: "no cards found"
      throw error;
    }
    raw.push(...(page.data || []));
    url = page.has_more ? page.next_page : null;
    if (url) await pause();
  }
  return slimCards(raw);
}

// "tla" -> "tla" (set codes are already safe file names; anything odd -> "_")
export const fileName = code => String(code).toLowerCase().replace(/[^a-z0-9_-]/g, '_');
