import { notifyStore } from 'data/notify.js';

// The in-app notifications (data/notify.js), stacked at the bottom of every page.
export default {
  data() {
    return { notifyStore };
  },
  template: /*html*/`
    <div class="notify-stack" aria-live="polite" aria-atomic="false">
      <div v-for="toast in notifyStore.toasts" :key="toast.id" class="notify" role="status">
        <span class="notify-icon" aria-hidden="true">🔔</span>
        <div class="notify-text">
          <strong>{{ toast.title }}</strong>
          <span v-if="toast.body" class="small">{{ toast.body }}</span>
        </div>
        <router-link
          v-if="toast.to && $route.path !== toast.to"
          :to="toast.to"
          class="notify-link small"
          @click="notifyStore.dismiss(toast.id)"
        >View</router-link>
        <button type="button" class="notify-close" @click="notifyStore.dismiss(toast.id)" aria-label="Dismiss">✕</button>
      </div>
    </div>
  `,
};
