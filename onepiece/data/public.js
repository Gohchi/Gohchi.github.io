// Read-only access to anyone's public pages by username (no login needed).

import { getUsername, getProfile, readDoc } from './firebase.js';
import { sanitizeProfile, normalizeUsername } from './profile.js';

const users = new Map(); // username -> Promise<{ uid, profile } | null>

export function loadUser(username) {
  const name = normalizeUsername(username);
  if (!users.has(name)) {
    const promise = (async () => {
      const uid = await getUsername(name);
      if (!uid) return null;
      const profile = sanitizeProfile(await getProfile(uid)) || { username: name, displayName: '' };
      return { uid, profile };
    })();
    promise.catch(() => users.delete(name));
    users.set(name, promise);
  }
  return users.get(name);
}

// forget a cached lookup (after the signed-in user renames themselves)
export const forgetUser = username => users.delete(normalizeUsername(username));

// name: 'collection' | 'sale'
export const loadPublicDoc = (uid, name) => readDoc(['profiles', uid, 'optcg', name]);
