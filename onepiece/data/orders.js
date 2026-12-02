// Orders: one per seller, created when the buyer confirms the cart.
// The deal is closed in person, so an order is only a list + a status.

import { totalsOf } from './cart.js';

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

// buyer: { uid, username, displayName }, seller: { uid, username }, items: [{ id, q, price, name, code, rarity }]
export function buildOrder(buyer, seller, items) {
  const totals = totalsOf(items);
  return {
    buyerUid: buyer.uid,
    buyerUsername: buyer.username || '',
    buyerName: buyer.displayName || '',
    sellerUid: seller.uid,
    sellerUsername: seller.username || '',
    sellerName: seller.displayName || '',
    items: items.map(({ id, q, price, name, code, rarity }) => ({
      id, q, price: price ?? null, name, code, rarity: rarity || '',
    })),
    total: totals.total,
    copies: totals.copies,
    unpriced: totals.unpriced,
    status: 'pending',
  };
}
