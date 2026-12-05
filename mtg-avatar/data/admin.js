// Only the site owner edits the collection. This only hides the UI: writes are
// protected by isAdmin() in /onepiece/firestore.rules (match /mtg/{doc}), which checks
// the same verified Google email on the server.

export const OWNER_EMAIL = 'martin.akg1991@gmail.com';

export const isOwner = user =>
  !!user && user.emailVerified === true && String(user.email || '').toLowerCase() === OWNER_EMAIL;

// where the owner refreshes the card data and prices (.github/workflows/mtg-avatar-sync.yml)
export const SYNC_WORKFLOW_URL = 'https://github.com/Gohchi/Gohchi.github.io/actions/workflows/mtg-avatar-sync.yml';
