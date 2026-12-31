import ProfileMenu from 'components/ProfileMenu.js';
import { questsStore } from 'store';

// Sticky top bar. With "back" it shows an arrow to that route instead of the logo.
export default {
  components: { ProfileMenu },
  props: {
    title: { type: String, default: 'Quests' },
    back: String,
  },
  data: () => ({ questsStore }),
  template: /*html*/`
    <header class="app-header">
      <router-link v-if="back" :to="back" class="icon-button" aria-label="Volver"><PixelIcon name="back" /></router-link>
      <img v-else src="images/icons/favicon.svg" alt="" width="32" height="32">
      <h1>{{ title }}</h1>
      <span v-if="!questsStore.online" class="chip" title="Los cambios se sincronizan cuando vuelva la conexión">Sin conexión</span>
      <ProfileMenu />
    </header>
  `,
};
