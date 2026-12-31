// Look of the app: font and theme. Saved on this device only, so each person picks their own.
//
// The choice is written on <html> (data-font, data-theme) and styles.css does the rest.
// index.html does the same with a small inline script before the first paint: keep them in step.

import { reactive } from 'vue';

export const FONTS = [
  { id: 'mixta', label: 'Mixta', hint: 'Títulos en píxeles, ítems fáciles de leer' },
  { id: 'pixel', label: 'Pixel', hint: 'Todo en Press Start 2P' },
  { id: 'nunito', label: 'Nunito', hint: 'Redondeada y clara' },
  { id: 'atkinson', label: 'Atkinson', hint: 'Pensada para leer con facilidad' },
  { id: 'sistema', label: 'Del teléfono', hint: 'La misma letra que tus otras apps' },
];

export const THEMES = [
  { id: 'dia', label: 'Día', icon: 'sun' },
  { id: 'noche', label: 'Noche', icon: 'moon' },
  { id: 'auto', label: 'Automático', icon: 'loop' },
];

const KEY = 'quests-settings';
const DEFAULTS = { font: 'mixta', theme: 'auto' };
const HEADER_COLORS = { light: '#8a4b22', dark: '#432a3a' }; // --wood in styles.css

const valid = (options, value, fallback) => (options.some(option => option.id === value) ? value : fallback);

export function sanitizeSettings(raw) {
  return {
    font: valid(FONTS, raw?.font, DEFAULTS.font),
    theme: valid(THEMES, raw?.theme, DEFAULTS.theme),
  };
}

function load() {
  try {
    return sanitizeSettings(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return { ...DEFAULTS };
  }
}

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

export const settingsStore = reactive({
  ...load(),

  set(changes) {
    Object.assign(this, sanitizeSettings({ font: this.font, theme: this.theme, ...changes }));
    try {
      localStorage.setItem(KEY, JSON.stringify({ font: this.font, theme: this.theme }));
    } catch { /* private mode: it lasts until the app is closed */ }
    this.apply();
  },
  apply() {
    const dark = this.theme === 'noche' || (this.theme === 'auto' && systemDark.matches);
    const theme = dark ? 'dark' : 'light';
    document.documentElement.dataset.font = this.font;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', HEADER_COLORS[theme]);
  },
});

systemDark.addEventListener('change', () => settingsStore.apply());
settingsStore.apply();
