import { authStore, questsStore } from 'store';

// Sticky top bar. With "back" it shows an arrow to that route instead of the logo.
export default {
  props: {
    title: { type: String, default: 'Quests' },
    back: String,
  },
  data: () => ({ authStore, questsStore }),
  methods: {
    signOut() {
      if (window.confirm('¿Cerrar la sesión de ' + this.authStore.user?.email + '?')) this.authStore.signOut();
    },
  },
  template: /*html*/`
    <header class="app-header">
      <router-link v-if="back" :to="back" class="icon-button" aria-label="Volver">←</router-link>
      <img v-else src="images/icons/favicon.svg" alt="" width="32" height="32">
      <h1>{{ title }}</h1>
      <span v-if="!questsStore.online" class="chip" title="Los cambios se sincronizan cuando vuelva la conexión">Sin conexión</span>
      <button type="button" class="avatar" :aria-label="'Cerrar sesión (' + authStore.name + ')'" title="Cerrar sesión" @click="signOut">
        {{ authStore.name[0].toUpperCase() }}
      </button>
    </header>
  `,
};
