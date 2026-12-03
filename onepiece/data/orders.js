// Orders: one per seller, created when the buyer confirms the cart.
// The deal is closed in person, so an order is only a list + a status.

import { totalsOf } from './cart.js';
import { formatPrice } from './cards.js';

export const STATUSES = {
  pending: { label: 'Pending', hint: 'Waiting for the seller' },
  accepted: { label: 'Accepted', hint: 'The seller is setting the cards aside' },
  completed: { label: 'Completed', hint: 'Delivered' },
  cancelled: { label: 'Cancelled', hint: '' },
};

export const statusLabel = status => STATUSES[status]?.label || status;

// what each side can do next (the same rules as firestore.rules)
export function nextActions(order, role) {
  if (role === 'seller') {
    if (order.status === 'pending') return ['accepted', 'cancelled'];
    if (order.status === 'accepted') return ['completed', 'cancelled'];
    return [];
  }
  return order.status === 'pending' ? ['cancelled'] : [];
}

export const ACTION_LABELS = {
  accepted: 'Accept',
  completed: 'Mark delivered',
  cancelled: 'Cancel order',
};

// buyer: { uid, username, displayName }, seller: { uid, username },
// items: [{ id, q, mode, price, name, code, rarity }] (the seller's cards),
// trade (optional): { give: [{ id, q, name, code, rarity }], cash }: the buyer's cards + money in exchange.
// `total` is the money of the deal: the listed prices, or the cash offered in a trade.
export function buildOrder(buyer, seller, items, trade = null) {
  const totals = totalsOf(items);
  const give = (trade?.give || []).map(({ id, q, name, code, rarity }) => ({ id, q, name: name || id, code: code || id, rarity: rarity || '' }));
  const cash = give.length ? Math.max(0, Math.round((Number(trade.cash) || 0) * 100) / 100) : null;
  return {
    buyerUid: buyer.uid,
    buyerUsername: buyer.username || '',
    buyerName: buyer.displayName || '',
    sellerUid: seller.uid,
    sellerUsername: seller.username || '',
    sellerName: seller.displayName || '',
    kind: orderKind({ give, cash }),
    items: items.map(({ id, q, mode, price, name, code, rarity }) => ({
      id, q, mode: mode || 'sale', price: price ?? null, name: name || id, code: code || id, rarity: rarity || '',
    })),
    give,
    cash,
    total: give.length ? cash : totals.total,
    copies: totals.copies,
    unpriced: give.length ? 0 : totals.unpriced,
    status: 'pending',
  };
}

// 'buy' | 'trade' | 'mixed' (older orders have no `give`: purchases)
export function orderKind(order) {
  if (!order.give?.length) return 'buy';
  return order.cash > 0 ? 'mixed' : 'trade';
}

const cardCount = n => `${n} ${n === 1 ? 'card' : 'cards'}`;

// "2 cards · $8.00", "1 card for 2 of their cards + $5.00"
export function orderSummary(order, role) {
  const copies = (order.items || []).reduce((n, item) => n + (Number(item.q) || 0), 0);
  if (orderKind(order) === 'buy') return `${cardCount(copies)} · ${formatPrice(order.total || 0)}`;
  const given = order.give.reduce((n, item) => n + (Number(item.q) || 0), 0);
  const cash = order.cash > 0 ? ` + ${formatPrice(order.cash)}` : '';
  return `${cardCount(copies)} for ${given} of ${role === 'seller' ? 'their' : 'your'} cards${cash}`;
}

// What to tell me when an order changes (live listener in store.js). null = nothing.
//   list: 'received' (I sell) or 'placed' (I buy); before: the status I knew (undefined = new order)
export function orderNotice(list, order, before) {
  if (before === order.status) return null;
  const what = orderKind(order) === 'buy' ? 'order' : 'trade offer';
  const tag = 'order-' + order.id;
  if (list === 'received') {
    const who = order.buyerName || (order.buyerUsername ? '@' + order.buyerUsername : 'Someone');
    const body = orderSummary(order, 'seller');
    if (before === undefined && order.status === 'pending') return { title: `New ${what} from ${who}`, body, tag };
    if (before === 'pending' && order.status === 'cancelled') return { title: `${who} cancelled their ${what}`, body, tag };
    return null;
  }
  if (before === undefined) return null; // my own new order
  const who = order.sellerName || (order.sellerUsername ? '@' + order.sellerUsername : 'The seller');
  const titles = {
    accepted: `${who} accepted your ${what}`,
    completed: `${who} marked your ${what} as delivered`,
    cancelled: before === 'pending' ? `${who} declined your ${what}` : `${who} cancelled your ${what}`,
  };
  return titles[order.status] ? { title: titles[order.status], body: orderSummary(order, 'buyer'), tag } : null;
}
