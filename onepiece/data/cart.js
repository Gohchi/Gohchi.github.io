// Cart (Firestore profiles/{uid}/private/cart, only the user can read it):
//
// {
//   v: 1,
//   sellers: {
//     [sellerUid]: {
//       username, displayName,
//       items: { [cardId]: { q, price, name, code, rarity, addedAt } },
//     },
//   },
//   updatedAt,
// }

export const CART_DOC = {
  path: uid => ['profiles', uid, 'private', 'cart'],
  cacheKey: 'optcg-cart',
  pendingKey: 'optcg-cart-pending',
};

export const emptyCart = () => ({ v: 1, sellers: {}, updatedAt: null });

const toPrice = value => {
  if (value === '' || value == null) return null;
  const number = Math.round(Number(value) * 100) / 100;
  return Number.isFinite(number) && number >= 0 ? number : null;
};

export function sanitizeCart(input) {
  const result = emptyCart();
  if (!input || typeof input !== 'object') return result;
  for (const [uid, seller] of Object.entries(input.sellers || {})) {
    const items = {};
    for (const [id, item] of Object.entries(seller?.items || {})) {
      const q = Math.max(0, Math.min(999, Math.round(Number(item?.q))));
      if (!q) continue;
      items[id] = {
        q,
        price: toPrice(item.price),
        name: String(item.name || id),
        code: String(item.code || id),
        rarity: String(item.rarity || ''),
        addedAt: item.addedAt || null,
      };
    }
    if (Object.keys(items).length) {
      result.sellers[uid] = {
        username: String(seller.username || ''),
        displayName: String(seller.displayName || ''),
        items,
      };
    }
  }
  result.updatedAt = input.updatedAt || null;
  return result;
}

// { total, copies, unpriced } of a list of { q, price }
export function totalsOf(items) {
  let total = 0;
  let copies = 0;
  let unpriced = 0;
  for (const item of items) {
    copies += item.q;
    if (item.price == null) unpriced += item.q;
    else total += item.q * item.price;
  }
  return { total: Math.round(total * 100) / 100, copies, unpriced };
}
