// One-time move of the old single-owner data (optcg/collection, optcg/sale) into
// profiles/{uid}/optcg/* the first time that owner signs in. Once done, the
// `match /optcg/{doc}` block can be removed from firestore.rules.

import { readDoc, writeDoc } from './firebase.js';

const LEGACY_OWNER_EMAIL = 'martin.akg1991@gmail.com';
const DONE_KEY = 'optcg-migrated';

export async function migrateLegacy(user) {
  if (!user?.email || user.email.toLowerCase() !== LEGACY_OWNER_EMAIL) return;
  if (localStorage.getItem(DONE_KEY) === user.uid) return;

  for (const name of ['collection', 'sale']) {
    const target = ['profiles', user.uid, 'optcg', name];
    if (await readDoc(target)) continue; // already has data: never overwrite
    let legacy = null;
    try {
      legacy = await readDoc(['optcg', name]);
    } catch {
      continue; // rule already removed
    }
    if (legacy) await writeDoc(target, legacy);
  }
  localStorage.setItem(DONE_KEY, user.uid);
}
