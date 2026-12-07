import NotificationToasts from 'components/NotificationToasts.js';
import { authStore, profileStore, cartStore, ordersStore, socialStore, saveStatus } from 'store';

const SAVE_LABELS = {
  pending: 'Unsaved changes…',
  saving: 'Saving…',
  saved: 'Saved',
  error: 'Offline: will save later',
  denied: 'Firestore refused the save (check rules)',
};

// Desktop: links inline. Phone: a menu button in the corner opens the links,
// the profile and "Sign out" as a list.
export default {
  components: { NotificationToasts },
  props: {
    subtitle: String,
  },
  data() {
    return { authStore, profileStore, cartStore, ordersStore, socialStore, menuOpen: false };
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
    // the 🛒 icon: on for both tabs of the cart & orders screen
    shopOn() {
      return ['/cart', '/orders'].includes(this.$route.path);
    },
    shopLabel() {
      const parts = ['Cart & orders'];
      if (this.cartStore.count) parts.push(`${this.cartStore.count} in the cart`);
      if (this.ordersStore.pendingReceived) parts.push(`${this.ordersStore.pendingReceived} new ${this.ordersStore.pendingReceived === 1 ? 'order' : 'orders'}`);
      return parts.join(' · ');
    },
    chatLabel() {
      const unread = this.socialStore.unreadCount;
      return unread ? `Chats · ${unread} unread` : 'Chats';
    },
    // dot on the menu button when something needs attention
    menuAlert() {
      return this.ordersStore.pendingReceived + this.socialStore.unreadCount + this.socialStore.requestCount > 0;
    },
  },
  watch: {
    $route() {
      this.closeMenu();
    },
    menuOpen(open) {
      if (open) {
        document.addEventListener('keydown', this.onKey);
        document.addEventListener('click', this.onOutside, true);
      } else {
        document.removeEventListener('keydown', this.onKey);
        document.removeEventListener('click', this.onOutside, true);
      }
    },
  },
  unmounted() {
    this.closeMenu();
  },
  methods: {
    closeMenu() {
      this.menuOpen = false;
    },
    onKey(event) {
      if (event.key === 'Escape') {
        this.closeMenu();
        this.$refs.menuButton?.focus();
      }
    },
    onOutside(event) {
      if (!this.$el.contains(event.target)) this.closeMenu();
    },
    signOut() {
      this.closeMenu();
      this.authStore.signOut();
    },
  },
  template: /*html*/`
    <header class="main-header" :class="{ 'menu-open': menuOpen }">
      <router-link to="/" class="brand" aria-label="Home">
        <img src="images/icons/favicon.svg" alt="" width="36" height="36" />
        <span class="brand-text">
          <span class="brand-title">One Piece TCG</span>
          <span class="brand-subtitle">{{ subtitle || 'Collections & sales' }}</span>
        </span>
      </router-link>

      <button
        v-if="authStore.status !== 'checking'"
        ref="menuButton"
        type="button"
        class="menu-button"
        :aria-expanded="menuOpen"
        aria-controls="main-menu"
        :aria-label="menuOpen ? 'Close menu' : 'Open menu'"
        @click="menuOpen = !menuOpen"
      >
        <span class="menu-icon" aria-hidden="true"><span></span><span></span><span></span></span>
        <span v-if="menuAlert && !menuOpen" class="menu-dot" aria-hidden="true"></span>
      </button>

      <div id="main-menu" class="header-menu">
        <nav class="header-nav" aria-label="Sections">
          <router-link to="/" class="nav-link home-link" exact-active-class="on">Home</router-link>
          <router-link to="/market" class="nav-link" active-class="on">Market</router-link>
          <template v-if="authStore.uid">
            <template v-if="username">
              <router-link :to="'/collection/' + username" class="nav-link" active-class="on">Collection</router-link>
              <router-link :to="'/sale/' + username" class="nav-link" active-class="on">Sale/Trade</router-link>
              <router-link :to="'/wanted/' + username" class="nav-link" active-class="on">Wanted</router-link>
            </template>
            <router-link to="/manage" class="nav-link" active-class="on">Manage</router-link>
            <router-link to="/friends" class="nav-link" active-class="on">
              Friends<span v-if="socialStore.requestCount" class="nav-badge alert" :title="socialStore.requestCount + ' requests'">{{ socialStore.requestCount }}</span>
            </router-link>
            <router-link v-if="authStore.isAdmin" to="/admin" class="nav-link" active-class="on">Admin</router-link>
          </template>
        </nav>

        <div class="header-auth">
          <span v-if="saveLabel" class="save-status" :class="saveStatus" role="status">{{ saveLabel }}</span>
          <span v-if="authStore.status === 'checking'" class="muted small">…</span>
          <template v-else-if="authStore.user">
            <div class="header-me">
              <!-- cart & orders (one screen) and chats, left of my picture -->
              <router-link to="/cart" class="header-icon" :class="{ on: shopOn }" :aria-label="shopLabel" :title="shopLabel">
                <span aria-hidden="true">🛒</span>
                <span v-if="ordersStore.pendingReceived" class="icon-badge alert">{{ ordersStore.pendingReceived }}</span>
                <span v-else-if="cartStore.count" class="icon-badge">{{ cartStore.count }}</span>
              </router-link>
              <router-link to="/chats" class="header-icon" active-class="on" :aria-label="chatLabel" :title="chatLabel">
                <span aria-hidden="true">💬</span>
                <span v-if="socialStore.unreadCount" class="icon-badge alert">{{ socialStore.unreadCount }}</span>
              </router-link>
              <router-link to="/profile" class="profile-link" exact-active-class="on" :title="username ? 'My profile settings (@' + username + ')' : 'Set up your profile'">
                <img v-if="authStore.user.photoURL" :src="authStore.user.photoURL" class="avatar" alt="" referrerpolicy="no-referrer" />
                <span v-else class="avatar avatar-empty" aria-hidden="true">👤</span>
                <span class="profile-name">{{ username ? '@' + username : 'Profile' }}</span>
              </router-link>
            </div>
            <button type="button" class="btn ghost small sign-out" :disabled="authStore.status !== ''" @click="signOut">Sign out</button>
          </template>
          <button v-else type="button" class="btn ghost small" :disabled="authStore.status !== ''" @click="authStore.signIn()">
            {{ authStore.status === 'signing-in' ? 'Signing in…' : 'Sign in' }}
          </button>
        </div>
      </div>
      <p v-if="authStore.error" class="auth-error" role="alert">{{ authStore.error }}</p>
      <!-- order notifications (every page has this header) -->
      <Teleport to="body"><NotificationToasts /></Teleport>
    </header>
  `,
};
