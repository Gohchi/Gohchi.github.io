import { authStore, collectionStore } from 'store';

const SAVE_LABELS = {
  pending: 'Unsaved changes…',
  saving: 'Saving…',
  saved: 'Saved',
  error: 'Offline: will save later',
  denied: 'Firestore refused the save (check rules)',
};

export default {
  props: {
    subtitle: String,
  },
  data() {
    return { authStore, collectionStore };
  },
  computed: {
    saveLabel() {
      if (!this.authStore.isOwner) return '';
      const status = this.collectionStore.saveStatus;
      if (status === 'pending' && !this.authStore.user) return 'Sign in to save';
      return SAVE_LABELS[status] || '';
    },
  },
  template: /*html*/`
    <header class="main-header">
      <router-link to="/" class="brand" aria-label="Collection home">
        <img src="images/icons/favicon.svg" alt="" width="36" height="36" />
        <span class="brand-text">
          <span class="brand-title">One Piece TCG</span>
          <span class="brand-subtitle">{{ subtitle || 'My collection' }}</span>
        </span>
      </router-link>

      <nav class="header-nav" aria-label="Sections">
        <router-link to="/" class="nav-link" exact-active-class="on">Collection</router-link>
        <router-link v-if="authStore.isOwner" to="/manage" class="nav-link" active-class="on">Manage</router-link>
      </nav>

      <div class="header-auth">
        <span v-if="saveLabel" class="save-status" :class="collectionStore.saveStatus" role="status">{{ saveLabel }}</span>
        <span v-if="authStore.status === 'checking'" class="muted small">…</span>
        <template v-else-if="authStore.user">
          <img v-if="authStore.user.photoURL" :src="authStore.user.photoURL" class="avatar" alt="" referrerpolicy="no-referrer" />
          <button type="button" class="btn ghost small" :disabled="authStore.status !== ''" @click="authStore.signOut()">Sign out</button>
        </template>
        <button v-else type="button" class="btn ghost small" :disabled="authStore.status !== ''" @click="authStore.signIn()">
          {{ authStore.status === 'signing-in' ? 'Signing in…' : 'Sign in' }}
        </button>
      </div>
      <p v-if="authStore.error" class="auth-error" role="alert">{{ authStore.error }}</p>
    </header>
  `,
};
