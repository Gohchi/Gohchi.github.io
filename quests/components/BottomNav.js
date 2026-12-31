import { questsStore } from 'store';

export default {
  data: () => ({ questsStore }),
  template: /*html*/`
    <nav class="bottom-nav" aria-label="Secciones">
      <router-link to="/"><span aria-hidden="true">🔁</span> Habitual</router-link>
      <router-link to="/activas">
        <span aria-hidden="true">🗡️</span> Activas
        <span v-if="questsStore.actives.length" class="count">{{ questsStore.actives.length }}</span>
      </router-link>
    </nav>
  `,
};
