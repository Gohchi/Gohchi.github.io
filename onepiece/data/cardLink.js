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
