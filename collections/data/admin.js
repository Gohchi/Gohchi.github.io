// Only the site owner edits the collections. This only hides the UI: writes are
// protected by isAdmin() in /onepiece/firestore.rules, which checks the same
// verified Google email on the server.

export const OWNER_EMAIL = 'martin.akg1991@gmail.com';

export const isOwner = user =>
  !!user && user.emailVerified === true && String(user.email || '').toLowerCase() === OWNER_EMAIL;
