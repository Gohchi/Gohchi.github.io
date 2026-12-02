// Admin page: how the app is used. Reads every profile, every public ygo doc
// (collection / sale / wanted), and — with isAdmin() in firestore.rules — every cart and order,
// then joins them by user. One read per doc: fine for a community-sized app.

import { listProfiles, listUserDocs, listAllOrders } from './firebase.js';
import { sanitizeCollection } from './collection.js';
import { sanitizeSale, fromItem } from './sale.js';
import { sanitizeWanted, fromWantedItem } from './wanted.js';
import { sanitizeCart, totalsOf } from './cart.js';
import { orderKind } from './orders.js';
import { imageUrl } from './cards.js';

const DAY = 24 * 60 * 60 * 1000;
const TOP = 12;

const round = value => Math.round(value * 100) / 100;
const later = (a, b) => (!a ? b : !b ? a : a > b ? a : b);

const emptyUser = uid => ({
  uid,
  username: '',
  displayName: '',
  hasProfile: false,
  collection: { unique: 0, copies: 0 },
  sale: { listings: 0, copies: 0, value: 0 },
  wanted: { lists: 0, cards: 0 },
  cart: { copies: 0, value: 0 },
  bought: 0,
  sold: 0,
  lastActive: null,
});

// counts cards by id, keeping one card to show: Map<id, { card, count }>
function tally(map, card, amount = 1) {
  const entry = map.get(card.id) || { card, count: 0 };
  entry.count += amount;
  map.set(card.id, entry);
}
const topOf = map => [...map.values()].sort((a, b) => b.count - a.count).slice(0, TOP);

// "permission-denied" -> a hint about the rules, anything else -> the message
const problem = error =>
  error?.code === 'permission-denied'
    ? 'Firestore refused the read: publish the admin rules from onepiece/firestore.rules (shared with the One Piece app).'
    : String(error?.message || error);

export async function loadAdminStats() {
  // profiles + public docs are required; carts and orders are shown when the rules allow them
  const [profiles, publicDocs, privateDocs, orders] = await Promise.all([
    listProfiles(),
    listUserDocs('ygo'),
    listUserDocs('private').catch(error => ({ error: problem(error) })),
    listAllOrders().catch(error => ({ error: problem(error) })),
  ]);
  return buildAdminStats({ profiles, publicDocs, privateDocs, orders });
}

// the join, without Firestore (privateDocs / orders can be { error })
export function buildAdminStats({ profiles, publicDocs, privateDocs, orders }) {
  const users = new Map();
  const user = uid => {
    if (!users.has(uid)) users.set(uid, emptyUser(uid));
    return users.get(uid);
  };
  const seen = (uid, date) => {
    const target = user(uid);
    target.lastActive = later(target.lastActive, date);
  };

  for (const profile of profiles) {
    const target = user(profile.uid);
    target.username = String(profile.username || '');
    target.displayName = String(profile.displayName || '');
    target.hasProfile = !!target.username;
    seen(profile.uid, profile.updatedAt);
  }

  const wanted = new Map();
  const listed = new Map();
  const ordered = new Map();
  const offered = new Set(); // card ids someone sells
  const wantedIds = new Set();
  let wantedLists = 0;
  let collectionCopies = 0;
  const collectionIds = new Set();

  for (const doc of publicDocs) {
    seen(doc.uid, doc.updatedAt);
    const target = user(doc.uid);
    if (doc.id === 'collection') {
      const data = sanitizeCollection(doc.value);
      for (const [id, entry] of Object.entries(data.cards)) {
        target.collection.unique++;
        target.collection.copies += entry.q;
        collectionCopies += entry.q;
        collectionIds.add(id);
      }
    } else if (doc.id === 'sale') {
      const data = sanitizeSale(doc.value);
      for (const [id, item] of Object.entries(data.items)) {
        target.sale.listings++;
        target.sale.copies += item.q;
        if (item.price != null) target.sale.value = round(target.sale.value + item.q * item.price);
        offered.add(id);
        tally(listed, fromItem(id, item));
      }
    } else if (doc.id === 'wanted') {
      const data = sanitizeWanted(doc.value);
      const mine = new Set();
      for (const list of Object.values(data.lists)) {
        target.wanted.lists++;
        wantedLists++;
        for (const [id, item] of Object.entries(list.items)) {
          if (mine.has(id)) continue; // one person, several lists: count once
          mine.add(id);
          wantedIds.add(id);
          tally(wanted, fromWantedItem(id, item));
        }
      }
      target.wanted.cards = mine.size;
    }
  }

  // carts (admin rule)
  let carts = { open: 0, copies: 0, value: 0 };
  const cartsError = privateDocs.error || '';
  if (!cartsError) {
    for (const doc of privateDocs) {
      if (doc.id !== 'ygo-cart') continue;
      const items = Object.values(sanitizeCart(doc.value).sellers).flatMap(seller => Object.values(seller.items));
      if (!items.length) continue;
      const totals = totalsOf(items);
      const target = user(doc.uid);
      target.cart = { copies: totals.copies, value: totals.total };
      seen(doc.uid, doc.updatedAt);
      carts = { open: carts.open + 1, copies: carts.copies + totals.copies, value: round(carts.value + totals.total) };
    }
  }

  // orders (admin rule)
  const ordersError = orders.error || '';
  const orderList = ordersError ? [] : orders;
  const byStatus = {};
  const byKind = { buy: 0, trade: 0, mixed: 0 };
  for (const order of orderList) {
    byKind[orderKind(order)]++;
    const status = order.status || 'pending';
    byStatus[status] = byStatus[status] || { count: 0, total: 0, copies: 0 };
    byStatus[status].count++;
    byStatus[status].total = round(byStatus[status].total + (Number(order.total) || 0));
    byStatus[status].copies += Number(order.copies) || 0;
    if (order.buyerUid) { user(order.buyerUid).bought++; seen(order.buyerUid, order.createdAt); }
    if (order.sellerUid) { user(order.sellerUid).sold++; seen(order.sellerUid, order.updatedAt || order.createdAt); }
    if (status !== 'cancelled') {
      for (const item of order.items || []) {
        if (!item?.id) continue;
        tally(ordered, { id: item.id, code: item.code || item.id, name: item.name || item.id, rarity: item.rarity || '', image: imageUrl(item.id) }, Number(item.q) || 1);
      }
    }
  }

  const list = [...users.values()];
  const now = Date.now();
  const activeWithin = days => list.filter(entry => entry.lastActive && now - entry.lastActive.getTime() < days * DAY).length;
  const sum = (pick) => list.reduce((total, entry) => total + pick(entry), 0);

  return {
    loadedAt: new Date(),
    users: list.sort((a, b) => (b.lastActive || 0) - (a.lastActive || 0)),
    totals: {
      users: list.length,
      withProfile: list.filter(entry => entry.hasProfile).length,
      withoutProfile: list.filter(entry => !entry.hasProfile).length,
      active7: activeWithin(7),
      active30: activeWithin(30),
      collectors: list.filter(entry => entry.collection.copies > 0).length,
      collection: { unique: collectionIds.size, copies: collectionCopies },
      sellers: list.filter(entry => entry.sale.listings > 0).length,
      sale: {
        listings: sum(entry => entry.sale.listings),
        copies: sum(entry => entry.sale.copies),
        value: round(sum(entry => entry.sale.value)),
      },
      wanted: { lists: wantedLists, cards: wantedIds.size, people: list.filter(entry => entry.wanted.cards > 0).length },
      matches: [...wantedIds].filter(id => offered.has(id)).length,
      carts,
      orders: { count: orderList.length, byStatus, byKind },
    },
    top: { wanted: topOf(wanted), listed: topOf(listed), ordered: topOf(ordered) },
    recentOrders: orderList.slice(0, 20),
    errors: { carts: cartsError, orders: ordersError },
  };
}
