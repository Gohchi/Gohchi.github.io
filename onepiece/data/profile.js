// Public profile: { username, displayName, theme, chatFrom, visibility }. The username is the public URL:
// #/collection/<username> and #/sale/<username>.

export const USERNAME_PATTERN = /^[a-z0-9_-]{3,20}$/; // same as validName() in firestore.rules
export const DISPLAY_NAME_MAX = 40;
const RESERVED = ['admin', 'cart', 'collection', 'manage', 'me', 'orders', 'profile', 'sale', 'onepiece'];

export const normalizeUsername = text => String(text ?? '').trim().toLowerCase();

// '' when valid, otherwise the reason
export function usernameError(name) {
  if (!name) return 'Choose a username.';
  if (name.length < 3) return 'At least 3 characters.';
  if (name.length > 20) return 'At most 20 characters.';
  if (!USERNAME_PATTERN.test(name)) return 'Only lowercase letters, numbers, “-” and “_”.';
  if (RESERVED.includes(name)) return 'That username is reserved.';
  return '';
}

import { THEME_KEYS } from './themes.js';

// the site themes (Profile → Theme) are in data/themes.js
export { THEME_KEYS };

// Profile → Messages: who can start or continue a chat with me (firestore.rules checks it too)
export const CHAT_FROM = ['everyone', 'friends'];

// #/profile/:username: each section is 'public' or 'private' (only the owner sees it).
// A private doc is saved with kind 'private' (data/firebase.js writeDoc): the rules hide it,
// and its listings leave the Market.
export const SECTIONS = ['collection', 'sale', 'wanted', 'friends'];
export const VISIBILITY = ['public', 'private'];
export const defaultVisibility = () => Object.fromEntries(SECTIONS.map(key => [key, 'public']));
export function sanitizeVisibility(input) {
  const out = defaultVisibility();
  for (const key of SECTIONS) if (VISIBILITY.includes(input?.[key])) out[key] = input[key];
  return out;
}
export const isPrivate = (profile, section) => profile?.visibility?.[section] === 'private';

export function sanitizeProfile(input) {
  if (!input || typeof input !== 'object') return null;
  const username = normalizeUsername(input.username);
  if (!USERNAME_PATTERN.test(username)) return null;
  return {
    username,
    displayName: String(input.displayName ?? '').trim().slice(0, DISPLAY_NAME_MAX),
    theme: THEME_KEYS.includes(input.theme) ? input.theme : '', // '' = never chosen
    chatFrom: CHAT_FROM.includes(input.chatFrom) ? input.chatFrom : 'everyone', // who can message me
    visibility: sanitizeVisibility(input.visibility),
  };
}

export const nameOf = profile => profile?.displayName || (profile?.username ? '@' + profile.username : '');

// sub: an extra path part, e.g. a "looking for" list id (#/wanted/mando/<listId>)
export const publicLink = (kind, username, sub) =>
  `${location.origin}/onepiece/#/${kind}/${encodeURIComponent(username)}${sub ? '/' + encodeURIComponent(sub) : ''}`;
