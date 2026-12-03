export default /*html*/`
  <AppHeader />

  <main class="page">
    <section class="intro">
      <h1>My collections</h1>
      <p v-if="collectionsStore.status === 'ready'" class="muted">
        {{ collectionsStore.list.length }} collection{{ collectionsStore.list.length === 1 ? '' : 's' }} ·
        {{ totals.have }} owned · {{ totals.want }} wanted
      </p>
    </section>

    <StatusBanner />

    <div v-if="collectionsStore.status === 'loading'" class="empty"><div class="spinner"></div></div>
    <div v-else-if="collectionsStore.status === 'error'" class="empty">
      <p>Could not load the collections.</p>
      <button type="button" class="button" @click="collectionsStore.load()">Try again</button>
    </div>

    <div v-else class="collection-grid">
      <CollectionCard v-for="collection in collectionsStore.list" :key="collection.id" :collection="collection" />

      <button v-if="authStore.isOwner" type="button" class="collection-card collection-card-new" @click="creating = true">
        <span class="plus" aria-hidden="true">+</span>
        <span>New collection</span>
      </button>
    </div>
  </main>

  <PageFooter />

  <ModalShell :open="creating" label="New collection" @close="creating = false">
    <CollectionForm v-if="creating" :saving="collectionsStore.saving" @save="create" @cancel="creating = false" />
  </ModalShell>
`;
