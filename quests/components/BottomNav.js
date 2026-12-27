import { questsStore } from 'store';

export default {
  data: () => ({ questsStore }),
  template: /*html*/`
    <nav class="bottom-nav" aria-label="Secciones">
      <router-link to="/">
        <span aria-hidden="true">🗡️</span> Activas
        <span v-if="questsStore.active.length" class="count">{{ questsStore.active.length }}</span>
      </router-link>
      <router-link to="/historial"><span aria-hidden="true">📖</span> Historial</router-link>
    </nav>
  `,
};
