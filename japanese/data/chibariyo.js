// Settings > Chibariyo: turns on the filters and options that only make sense for Chibariyo students
// (today: the "chibariyo-week-N" tags in the Pool menus and on the word cards).
// Off by default; remembered in this browser.

import { reactive } from 'vue';

const KEY = 'chibariyo-student';
const TAG_PREFIX = 'chibariyo-';

export const chibariyo = reactive({
  on: (() => {
    try {
      return localStorage.getItem(KEY) === 'true';
    } catch {
      return false;
    }
  })(),

  set(value) {
    this.on = Boolean(value);
    try {
      localStorage.setItem(KEY, String(this.on));
    } catch {
      // ignore privacy-mode errors
    }
  },
});

export const isChibariyoTag = tag => String(tag).startsWith(TAG_PREFIX);

// The tags to show: Chibariyo ones only for Chibariyo students.
export const visibleTags = tags => {
  const list = tags || [];
  return chibariyo.on ? list : list.filter(tag => !isChibariyoTag(tag));
};
