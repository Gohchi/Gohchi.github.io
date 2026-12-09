import { authStore, collectionStore } from 'store';

const SAVE_LABELS = {
  pending: 'Unsaved changes…',
  saving: 'Saving…',
  saved: 'Saved',
  error: 'Offline: will save later',
  denied: 'Firestore refused the save (check the rules)',
};

// Brand, the two pages, and the owner's sign-in (visitors don't need to sign in).
export default {
  data() {
    return { authStore, collectionStore };
  },
  computed: {
    saveLabel() {
      return this.authStore.isOwner ? SAVE_LABELS[this.collectionStore.saveStatus] || '' : '';
    },
  },
  template: /*html*/`
    <header class="main-header">
      <router-link to="/" class="brand" aria-label="My collection">
        <img src="images/icons/favicon.svg" alt="" width="36" height="36" />
        <span class="brand-text">
          <span class="brand-title">MTG · Avatar</span>
          <span class="brand-subtitle">The Last Airbender collection</span>
        </span>
      </router-link>

      <nav class="header-nav" aria-label="Sections">
        <router-link to="/" class="nav-link" :class="{ on: $route.name === 'collection' }">Collection</router-link>
        <router-link to="/browse" class="nav-link" :class="{ on: $route.name === 'browse' }">All cards</router-link>
        <router-link to="/groups" class="nav-link" :class="{ on: $route.name === 'groups' }">Groups</router-link>
      </nav>

      <div class="header-auth">
        <span v-if="saveLabel" class="save-status" :class="collectionStore.saveStatus" role="status">{{ saveLabel }}</span>
        <span v-if="authStore.status === 'checking'" class="muted small">…</span>
        <template v-else-if="authStore.user">
          <img v-if="authStore.user.photoURL" :src="authStore.user.photoURL" class="avatar" alt="" referrerpolicy="no-referrer" :title="authStore.user.email" />
          <span v-if="!authStore.isOwner" class="small not-owner">View only</span>
          <button type="button" class="btn ghost small" :disabled="authStore.status !== ''" @click="authStore.signOut()">Sign out</button>
        </template>
        <button v-else type="button" class="btn ghost small" :disabled="authStore.status !== ''" title="Only the owner can edit" @click="authStore.signIn()">
          {{ authStore.status === 'signing-in' ? 'Signing in…' : 'Owner sign in' }}
        </button>
      </div>
      <p v-if="authStore.error" class="auth-error" role="alert">{{ authStore.error }}</p>
    </header>
  `,
};
