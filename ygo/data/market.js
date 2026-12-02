// Market: every user's cards for sale + what everyone is looking for, joined by card id.
//
// index: {
//   [cardId]: {
//     card,                                                    // best snapshot we have
//     offers:   [{ uid, username, displayName, q, price, cond, note }],  // cheapest first
//     wantedBy: [{ uid, username, displayName, q, listName }],
//   }
// }

import { queryMarket, getProfile } from './firebase.js';
import { sanitizeSale } from './sale.js';
import { sanitizeWanted } from './wanted.js';
import { sanitizeProfile } from './profile.js';
import { imageUrl, largeImageUrl } from './cards.js';

const profiles = new Map(); // uid -> Promise<profile | null>

function profileOf(uid) {
  if (!profiles.has(uid)) {
    const promise = getProfile(uid).then(sanitizeProfile).catch(() => null);
    profiles.set(uid, promise);
  }
  return profiles.get(uid);
}

// cheapest first; trade-only offers last
const byPrice = (a, b) => (a.mode === 'trade') - (b.mode === 'trade') || (a.price ?? Infinity) - (b.price ?? Infinity);

export async function loadMarket() {
  const rows = await queryMarket();
  const uids = [...new Set(rows.map(row => row.uid))];
  const found = await Promise.all(uids.map(profileOf));
  const people = Object.fromEntries(uids.map((uid, i) => [uid, found[i]]));

  const index = {};
  const entry = (id, card) => {
    if (!index[id]) index[id] = { card: { ...card, id, image: imageUrl(id), imageLarge: largeImageUrl(id) }, offers: [], wantedBy: [] };
    else if (!index[id].card.text && card?.text) index[id].card = { ...card, id, image: imageUrl(id), imageLarge: largeImageUrl(id) };
    return index[id];
  };

  for (const { uid, kind, value } of rows) {
    const profile = people[uid];
    if (!profile) continue; // no username: no public pages, not in the market
    const who = { uid, username: profile.username, displayName: profile.displayName };

    if (kind === 'sale') {
      for (const [id, item] of Object.entries(sanitizeSale(value).items)) {
        entry(id, item.card).offers.push({ ...who, q: item.q, mode: item.mode, price: item.price, cond: item.cond, note: item.note });
      }
    } else if (kind === 'wanted') {
      for (const list of Object.values(sanitizeWanted(value).lists)) {
        for (const [id, item] of Object.entries(list.items)) {
          const wanted = entry(id, item.card).wantedBy;
          const same = wanted.find(person => person.uid === uid);
          if (same) same.q = Math.max(same.q, item.q); // one person, several lists
          else wanted.push({ ...who, q: item.q, listName: list.name });
        }
      }
    }
  }

  Object.values(index).forEach(item => item.offers.sort(byPrice));
  return index;
}

// card shape for grids: snapshot + market numbers
export function marketCard(id, item) {
  const offers = item.offers;
  const prices = offers.map(offer => offer.price).filter(price => price != null);
  return {
    ...item.card,
    id,
    code: item.card.code || id,
    name: item.card.name || id,
    ask: prices.length ? Math.min(...prices) : null, // cheapest, for filters / sorting
    sellers: offers.length,
    forSale: offers.reduce((sum, offer) => sum + offer.q, 0),
    demand: item.wantedBy.length,
  };
}
