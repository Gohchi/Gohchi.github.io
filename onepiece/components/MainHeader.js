import { authStore, profileStore, cartStore, ordersStore, saveStatus } from 'store';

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
    return { authStore, profileStore, cartStore, ordersStore };
  },
  computed: {
    saveStatus,
    saveLabel() {
      if (!this.authStore.uid) return '';
      return SAVE_LABELS[this.saveStatus] || '';
    },
    username() {
      return this.profileStore.profile?.username || '';
    },
  },
  template: /*html*/`
    <header class="main-header">
      <router-link to="/" class="brand" aria-label="Home">
        <img src="images/icons/favicon.svg" alt="" width="36" height="36" />
        <span class="brand-text">
          <span class="brand-title">One Piece TCG</span>
          <span class="brand-subtitle">{{ subtitle || 'Collections & sales' }}</span>
        </span>
      </router-link>

      <nav class="header-nav" aria-label="Sections">
        <template v-if="authStore.uid">
          <template v-if="username">
            <router-link :to="'/collection/' + username" class="nav-link" active-class="on">Collection</router-link>
            <router-link :to="'/sale/' + username" class="nav-link" active-class="on">For sale</router-link>
          </template>
          <router-link to="/manage" class="nav-link" active-class="on">Manage</router-link>
          <router-link to="/cart" class="nav-link" active-class="on">
            Cart<span v-if="cartStore.count" class="nav-badge">{{ cartStore.count }}</span>
          </router-link>
          <router-link to="/orders" class="nav-link" active-class="on">
            Orders<span v-if="ordersStore.pendingReceived" class="nav-badge alert" :title="ordersStore.pendingReceived + ' new'">{{ ordersStore.pendingReceived }}</span>
          </router-link>
        </template>
      </nav>

      <div class="header-auth">
        <span v-if="saveLabel" class="save-status" :class="saveStatus" role="status">{{ saveLabel }}</span>
        <span v-if="authStore.status === 'checking'" class="muted small">…</span>
        <template v-else-if="authStore.user">
          <router-link to="/profile" class="profile-link" :title="username ? '@' + username : 'Set up your profile'">
            <img v-if="authStore.user.photoURL" :src="authStore.user.photoURL" class="avatar" alt="" referrerpolicy="no-referrer" />
            <span v-else class="avatar avatar-empty" aria-hidden="true">👤</span>
            <span>{{ username ? '@' + username : 'Profile' }}</span>
          </router-link>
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
