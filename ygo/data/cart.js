// Cart (Firestore profiles/{uid}/private/ygo-cart, only the user can read it):
//
// {
//   v: 1,
//   sellers: {
//     [sellerUid]: {
//       username, displayName,
//       items: { [cardId]: { q, mode, price, name, code, rarity, addedAt } },   their cards I want
//       give: { [cardId]: { q, name, code, rarity } },                         my cards I offer in exchange
//       cash: number | null,                                                    cash I offer (null = the subtotal)
//     },
//   },
//   updatedAt,
// }
//
// One entry per seller = one offer. Without `give` cards it's a plain purchase.

export const emptyCart = () => ({ v: 1, sellers: {}, updatedAt: null });

export const CART_DOC = {
  path: uid => ['profiles', uid, 'private', 'ygo-cart'],
  cacheKey: 'ygo-cart',
  pendingKey: 'ygo-cart-pending',
};

const MODES = ['sale', 'trade', 'both'];

export const toPrice = value => {
  if (value === '' || value == null) return null;
  const number = Math.round(Number(value) * 100) / 100;
  return Number.isFinite(number) && number >= 0 ? number : null;
};

const toQ = (value, max = 999) => Math.max(0, Math.min(max, Math.round(Number(value) || 0)));

const cardRef = (id, item) => ({
  name: String(item.name || id),
  code: String(item.code || id),
  rarity: String(item.rarity || ''),
});

export function sanitizeCart(input) {
  const result = emptyCart();
  if (!input || typeof input !== 'object') return result;
  for (const [uid, seller] of Object.entries(input.sellers || {})) {
    const items = {};
    for (const [id, item] of Object.entries(seller?.items || {})) {
      const q = toQ(item?.q);
      if (!q) continue;
      const mode = MODES.includes(item.mode) ? item.mode : 'sale';
      items[id] = {
        q,
        mode,
        price: mode === 'trade' ? null : toPrice(item.price),
        ...cardRef(id, item),
        addedAt: item.addedAt || null,
      };
    }
    const give = {};
    for (const [id, item] of Object.entries(seller?.give || {})) {
      const q = toQ(item?.q);
      if (q) give[id] = { q, ...cardRef(id, item) };
    }
    if (Object.keys(items).length) {
      result.sellers[uid] = {
        username: String(seller.username || ''),
        displayName: String(seller.displayName || ''),
        items,
        give,
        cash: toPrice(seller.cash),
      };
    }
  }
  result.updatedAt = input.updatedAt || null;
  return result;
}

// { total, copies, unpriced } of a list of { q, price, mode? } (trade-only items have no price to agree)
export function totalsOf(items) {
  let total = 0;
  let copies = 0;
  let unpriced = 0;
  for (const item of items) {
    copies += item.q;
    if (item.mode === 'trade') continue;
    if (item.price == null) unpriced += item.q;
    else total += item.q * item.price;
  }
  return { total: Math.round(total * 100) / 100, copies, unpriced };
}

// What one seller entry of the cart sends:
//   kind: 'buy' (money only), 'trade' (cards only) or 'mixed' (cards + money)
//   cash: money offered (null on a plain purchase: the listed prices apply)
//   problem: why it can't be sent yet ('' = ok)
export function offerOf(seller) {
  const items = Object.entries(seller.items).map(([id, item]) => ({ id, ...item }));
  const give = Object.entries(seller.give || {}).map(([id, item]) => ({ id, ...item }));
  const totals = totalsOf(items);
  const tradeOnly = items.filter(item => item.mode === 'trade').reduce((sum, item) => sum + item.q, 0);
  const trading = give.length > 0;
  const cash = trading ? (seller.cash ?? totals.total) : null;
  const kind = !trading ? 'buy' : cash > 0 ? 'mixed' : 'trade';
  let problem = '';
  if (tradeOnly && !trading) problem = 'Trade-only cards: add at least one of your cards to offer in exchange.';
  return { items, give, totals, tradeOnly, trading, cash, kind, problem };
}

export const KIND_LABELS = { buy: 'Purchase', trade: 'Trade', mixed: 'Pay + trade' };
