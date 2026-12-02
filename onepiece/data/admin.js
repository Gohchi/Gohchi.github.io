// The admin page (#/admin) is only for the site owner. This only hides the UI:
// the data it reads (all orders, carts) is protected by isAdmin() in firestore.rules,
// which checks the same verified Google email on the server.

export const ADMIN_EMAIL = 'martin.akg1991@gmail.com';

export const isAdmin = user =>
  !!user && user.emailVerified === true && String(user.email || '').toLowerCase() === ADMIN_EMAIL;

// where the owner runs the card data sync (.github/workflows/optcg-sync.yml)
export const SYNC_WORKFLOW_URL = 'https://github.com/Gohchi/Gohchi.github.io/actions/workflows/optcg-sync.yml';
export const FIREBASE_USERS_URL = 'https://console.firebase.google.com/project/tcg-collection-pwa/authentication/users';
