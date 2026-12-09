export default /*html*/`
  <div class="browse">
    <MainHeader />

    <main class="page">
      <section class="hero">
        <div>
          <p class="eyebrow">{{ pack ? (pack.product === 'beginner' ? 'Beginner Box deck' : 'Jumpstart pack') : current ? current.code.toUpperCase() : 'Every set' }} · All cards</p>
          <h1>{{ pack ? pack.name : current ? current.name : 'Avatar: The Last Airbender' }}</h1>
          <p class="muted">{{ progress.owned }} / {{ progress.size }} cards owned ({{ progress.percent }}%)</p>
          <span class="bar wide"><span :style="{ width: progress.percent + '%' }"></span></span>
        </div>
        <div class="hero-actions">
          <div class="action-row">
            <button type="button" class="btn ghost small" :disabled="!missingShown.length" @click="copyMissing">⧉ Copy missing list ({{ missingShown.length }})</button>
            <template v-if="isOwner">
              <JumpstartAdd :deck-id="filters.jumpstart" @added="onPackAdded" />
              <button type="button" class="btn ghost small" :disabled="!missingShown.length" @click="addMissing">+1 to all missing shown</button>
              <button type="button" class="btn ghost small" @click="exportJson">Export JSON</button>
            </template>
          </div>
          <p v-if="copied" class="ok small" role="status">{{ copied }}</p>
          <p v-else-if="!isOwner" class="muted small">View only: the owner signs in to edit.</p>
        </div>
      </section>

      <div v-if="cardsStore.status === 'loading' || cardsStore.status === 'idle'" class="empty">
        <div class="spinner"></div>
        <p>Loading cards…</p>
      </div>
      <div v-else-if="cardsStore.status === 'error'" class="empty" role="alert">
        <p>Could not load the card data. Are you offline?</p>
        <button type="button" class="btn" @click="cardsStore.retry()">Try again</button>
      </div>

      <template v-else>
        <p v-if="cardsStore.failed.length" class="banner small">
          Could not load {{ cardsStore.failed.map(code => code.toUpperCase()).join(', ') }}. Reload to try again.
        </p>

        <CardFilters :filters="filters" :sets="cardsStore.sets" show-owned v-model:sort="sort" />

        <div class="result-row">
          <p class="result-count muted small">{{ visible.length }} cards</p>
          <EditGroupPicker v-if="isOwner" />
        </div>
        <section class="card-grid" :class="{ editing: isOwner }">
          <CardTile
            v-for="card in shown" :key="card.id"
            :card="card"
            :counts="countsOf(card)"
            :editable="isOwner"
            dim-missing
            @open="selected = $event"
            @step="onStep"
          />
        </section>
        <div v-if="shown.length < visible.length" class="more">
          <button type="button" class="btn" @click="limit += 90">Show more ({{ visible.length - shown.length }} left)</button>
        </div>
        <p v-if="!visible.length" class="empty">No cards match these filters.</p>
      </template>
    </main>

    <CardModal :card="selected" :editable="isOwner" @close="selected = null" />
    <PageFooter />
  </div>
`;
