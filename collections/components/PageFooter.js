import { authStore } from 'store';

// Discreet owner sign-in: visitors only read, so it stays out of the way.
export default {
  data: () => ({ authStore }),
  template: /*html*/`
    <footer class="app-footer">
      <a href="/">fromprototype.com</a>
      <span class="spacer"></span>
      <template v-if="authStore.user">
        <span class="muted">
          {{ authStore.isOwner ? 'Signed in as owner' : 'Signed in as ' + (authStore.user.email || 'guest') + ' (read only)' }}
        </span>
        <button type="button" class="link-button" :disabled="authStore.status === 'signing-out'" @click="authStore.signOut()">Sign out</button>
      </template>
      <button
        v-else-if="authStore.status !== 'checking'"
        type="button"
        class="link-button"
        :disabled="authStore.status === 'signing-in'"
        @click="authStore.signIn()"
      >{{ authStore.status === 'signing-in' ? 'Signing in…' : 'Owner sign in' }}</button>
      <p v-if="authStore.error" class="error-text">{{ authStore.error }}</p>
    </footer>
  `,
};
