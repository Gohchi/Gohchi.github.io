import { authStore } from 'store';

// Avatar button with a small menu: who is signed in, the history, the settings and sign out.
export default {
  data: () => ({ authStore, open: false }),
  mounted() {
    document.addEventListener('pointerdown', this.onOutside);
  },
  unmounted() {
    document.removeEventListener('pointerdown', this.onOutside);
  },
  methods: {
    onOutside(event) {
      if (!this.$el.contains(event.target)) this.open = false;
    },
    onEscape() {
      if (!this.open) return;
      this.open = false;
      this.$refs.button.focus();
    },
    signOut() {
      this.open = false;
      if (window.confirm('¿Cerrar la sesión de ' + this.authStore.user?.email + '?')) this.authStore.signOut();
    },
  },
  template: /*html*/`
    <div class="profile" @keydown.esc="onEscape">
      <button ref="button" type="button" class="avatar" aria-label="Perfil" :aria-expanded="open" aria-controls="profile-menu" @click="open = !open">
        {{ authStore.name[0].toUpperCase() }}
      </button>
      <div v-show="open" id="profile-menu" class="profile-menu">
        <p>
          <strong>{{ authStore.user?.displayName || authStore.name }}</strong>
          <span class="muted small">{{ authStore.user?.email }}</span>
        </p>
        <router-link to="/historial" @click="open = false"><PixelIcon name="book" :size="24" /> Historial</router-link>
        <router-link to="/ajustes" @click="open = false"><PixelIcon name="gear" :size="24" /> Ajustes</router-link>
        <button type="button" @click="signOut"><PixelIcon name="door" :size="24" /> Cerrar sesión</button>
      </div>
    </div>
  `,
};
