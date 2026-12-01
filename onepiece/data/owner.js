// Only the owner can edit the collection. Everyone else gets the view mode.
// The Firestore rules must say the same thing (see data/firebase.js).
export const OWNER_EMAIL = 'martin.akg1991@gmail.com';

export const isOwnerUser = user =>
  !!user?.email && user.email.toLowerCase() === OWNER_EMAIL;
