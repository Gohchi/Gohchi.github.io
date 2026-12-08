// Shareable card links on the public pages: the open card goes at the end of the URL.
//   #/sale/mando/OP01-001            #/sale/mando/<groupId>/OP01-001
//   #/collection/mando/OP01-001
//   #/wanted/mando/OP01-001          #/wanted/mando/<listId>/OP01-001
// Card ids always have a "-" (OP01-001, P-001, ST22-006_p1); group / list ids (newId(),
// base36) and "ungrouped" never do, so one segment is told apart by that.

export const isCardId = segment => typeof segment === 'string' && segment.includes('-');

// route props for `/:kind/:username/:sub?/:cardId?` -> { username, [key], cardId }
export const splitCardParams = key => route => {
  const { username, cardId } = route.params;
  const sub = route.params[key] || '';
  if (cardId) return { username, [key]: sub, cardId };
  return isCardId(sub) ? { username, [key]: '', cardId: sub } : { username, [key]: sub, cardId: '' };
};

export const cardPath = (base, cardId) => base.replace(/\/+$/, '') + '/' + encodeURIComponent(cardId);

// absolute link to an app path ("/sale/mando/OP01-001")
export const appLink = path => `${location.origin}/onepiece/#${path}`;

// the card open in a route: its own :cardId, or the optional segment before it when that one
// holds a card id (/sale/:username/:groupId? with no group, see splitCardParams + meta.cardSlot)
const routeCardId = route => {
  if (route.params.cardId) return route.params.cardId;
  const slot = route.meta?.cardSlot;
  return slot && isCardId(route.params[slot]) ? route.params[slot] : '';
};
const withoutCard = route => (routeCardId(route) ? route.path.replace(/\/[^/]*\/?$/, '') : route.path);
// a navigation that only opens, closes or swaps the card dialog: don't scroll the page
export const keepsScroll = (to, from) =>
  to.name === from.name && !!(routeCardId(to) || routeCardId(from)) && withoutCard(to) === withoutCard(from);
