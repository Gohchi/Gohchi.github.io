import { displayStore, THEME_GROUPS } from 'store';

// The themes by group (data/themes.js), each with a small preview drawn in its own palette
// (the swatch carries data-theme / data-family, styles.css). Saved in this browser + my profile.
export default {
  data() {
    return { displayStore, groups: THEME_GROUPS };
  },
  template: /*html*/`
    <div class="theme-picker" role="radiogroup" aria-label="Theme">
      <div v-for="group in groups" :key="group.name" class="theme-group" role="group" :aria-label="group.name">
        <h3 class="theme-group-name" aria-hidden="true">{{ group.name }}</h3>
        <div class="theme-options">
          <button
            v-for="theme in group.themes" :key="theme.key"
            type="button"
            role="radio"
            class="theme-option"
            :class="{ on: displayStore.theme === theme.key }"
            :aria-checked="displayStore.theme === theme.key"
            @click="displayStore.setTheme(theme.key)"
          >
            <span class="theme-swatch" :data-theme="theme.key" :data-family="theme.family" aria-hidden="true">
              <span class="swatch-bar"></span>
              <span class="swatch-card"></span>
              <span class="swatch-card"></span>
            </span>
            <span class="theme-name">{{ theme.label }}</span>
          </button>
        </div>
      </div>
    </div>
  `,
};
