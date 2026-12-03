import { authStore, collectionsStore } from 'store';

// Where the data comes from, when that matters: offline copy, unpublished seed, save errors.
export default {
  data: () => ({ authStore, collectionsStore }),
  computed: {
    store() {
      return this.collectionsStore;
    },
  },
  template: /*html*/`
    <div v-if="store.error" class="banner banner-error" role="alert">
      <span>{{ store.error }}</span>
      <button type="button" class="link-button" @click="store.error = ''">Dismiss</button>
    </div>
    <div v-else-if="store.offline" class="banner">
      <span>You're offline: showing the last saved copy.</span>
      <button type="button" class="link-button" @click="store.load()">Retry</button>
    </div>
    <div v-else-if="store.source === 'seed' && authStore.isOwner" class="banner banner-owner">
      <span>These collections aren't in Firestore yet. Publish them so your edits are saved.</span>
      <button type="button" class="button button-small" :disabled="store.saving" @click="store.publishSeed()">Publish</button>
    </div>
    <div v-else-if="store.source === 'firestore' && store.seedMerge && authStore.isOwner" class="banner banner-owner">
      <span>
        The data file has
        <template v-if="store.seedMerge.added">{{ store.seedMerge.added }} new item{{ store.seedMerge.added === 1 ? '' : 's' }}</template>
        <template v-if="store.seedMerge.added && store.seedMerge.filled"> and </template>
        <template v-if="store.seedMerge.filled">more details for {{ store.seedMerge.filled }}</template>.
        Importing keeps your statuses and edits.
      </span>
      <button type="button" class="button button-small" :disabled="store.saving" @click="store.importSeed()">Import</button>
    </div>
  `,
};
