import { displayStore, THEMES } from 'store';

// Dark / Light / One Piece, with a small preview of each. Saved in this browser.
export default {
  data() {
    return { displayStore, themes: THEMES };
  },
  template: /*html*/`
    <div class="theme-picker" role="radiogroup" aria-label="Theme">
      <button
        v-for="theme in themes" :key="theme.key"
        type="button"
        role="radio"
        class="theme-option"
        :class="{ on: displayStore.theme === theme.key }"
        :aria-checked="displayStore.theme === theme.key"
        @click="displayStore.setTheme(theme.key)"
      >
        <span class="theme-swatch" :data-swatch="theme.key" aria-hidden="true">
          <span class="swatch-bar"></span>
          <span class="swatch-card"></span>
          <span class="swatch-card"></span>
        </span>
        <span class="theme-name">{{ theme.label }}</span>
      </button>
    </div>
  `,
};
