import { authStore, collectionsStore } from 'store';

// Sticky top bar: back to the list of collections + editing state for the owner.
export default {
  props: {
    title: String, // current collection, if any
  },
  data: () => ({ authStore, collectionsStore }),
  template: /*html*/`
    <header class="app-header">
      <router-link to="/" class="brand">
        <img src="favicon.svg" alt="" width="24" height="24">
        <span>Collections</span>
      </router-link>
      <template v-if="title">
        <span class="crumb-sep" aria-hidden="true">/</span>
        <span class="crumb">{{ title }}</span>
      </template>
      <span class="spacer"></span>
      <span v-if="collectionsStore.saving" class="chip chip-muted">Saving…</span>
      <span v-else-if="authStore.isOwner" class="chip chip-owner" title="You can edit the collections">Editing</span>
    </header>
  `,
};
