import { authStore, questsStore } from 'store';

// Shows the app (slot) only to a signed-in account that can read the quests.
export default {
  data: () => ({ authStore, questsStore }),
  computed: {
    state() {
      const { configured, user, status } = this.authStore;
      if (!configured) return 'setup';
      if (status === 'checking' || status === 'signing-out') return 'loading';
      if (!user) return 'signed-out';
      if (this.questsStore.denied) return 'denied';
      if (this.questsStore.failed) return 'failed';
      return this.questsStore.ready ? 'ready' : 'loading';
    },
  },
  methods: {
    retry() {
      this.questsStore.start();
    },
  },
  template: /*html*/`
    <slot v-if="state === 'ready'" />
    <main v-else class="gate">
      <div v-if="state === 'loading'" class="spinner" role="status" aria-label="Cargando"></div>
      <section v-else class="gate-card">
        <img src="images/icons/favicon.svg" alt="" width="88" height="88">

        <template v-if="state === 'setup'">
          <h1>Quests</h1>
          <p>Falta configurar Firebase: completá <code>firebaseConfig</code> en <code>quests/data/firebase.js</code>.</p>
        </template>

        <template v-else-if="state === 'signed-out'">
          <h1>Quests</h1>
          <p>Los mandados que no son para ahora, en un solo lugar.</p>
          <button type="button" class="button" :disabled="!!authStore.status" @click="authStore.signIn()">
            {{ authStore.status ? 'Entrando…' : 'Entrar con Google' }}
          </button>
          <p v-if="authStore.error" class="error-text" role="alert">{{ authStore.error }}</p>
        </template>

        <template v-else-if="state === 'denied'">
          <h1>Esta cuenta no tiene acceso</h1>
          <p>Entraste como <strong>{{ authStore.user.email }}</strong>.</p>
          <button type="button" class="button" @click="authStore.signOut()">Usar otra cuenta</button>
          <button type="button" class="link-button" @click="retry">Reintentar</button>
        </template>

        <template v-else>
          <h1>No se pudieron cargar las quests</h1>
          <button type="button" class="button" @click="retry">Reintentar</button>
        </template>
      </section>
    </main>
  `,
};
