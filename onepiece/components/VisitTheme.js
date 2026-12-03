import { displayStore, THEMES } from 'store';

// On someone else's public page: shows their theme by default, and lets me pick another one
// (remembered for that user in this browser). Hidden on my own pages.
export default {
  props: {
    ownerName: { type: String, default: '' },
  },
  data() {
    return { displayStore, themes: THEMES };
  },
  computed: {
    ownerLabel() {
      const theme = this.themes.find(item => item.key === this.displayStore.visit?.ownerTheme);
      const whose = this.ownerName ? `${this.ownerName}’s` : 'Owner’s';
      return theme ? `${whose} (${theme.label})` : `${whose} (yours)`;
    },
  },
  template: /*html*/`
    <label v-if="displayStore.visit" class="visit-theme small">
      <span class="muted">Theme</span>
      <select :value="displayStore.visitChoice" @change="displayStore.setVisitTheme($event.target.value)">
        <option value="owner">{{ ownerLabel }}</option>
        <option v-for="theme in themes" :key="theme.key" :value="theme.key">{{ theme.label }}</option>
      </select>
    </label>
  `,
};
