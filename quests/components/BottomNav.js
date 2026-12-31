import { questsStore } from 'store';

export default {
  data: () => ({ questsStore }),
  template: /*html*/`
    <nav class="bottom-nav" aria-label="Secciones">
      <router-link to="/"><PixelIcon name="loop" :size="24" /> Habitual</router-link>
      <router-link to="/activas">
        <PixelIcon name="sword" :size="24" /> Activas
        <span v-if="questsStore.actives.length" class="count">{{ questsStore.actives.length }}</span>
      </router-link>
    </nav>
  `,
};
