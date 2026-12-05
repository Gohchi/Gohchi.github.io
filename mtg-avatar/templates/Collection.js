export default /*html*/`
  <div class="collection">
    <MainHeader />

    <main class="page">
      <section class="hero">
        <div>
          <p class="eyebrow">Magic: The Gathering · Avatar: The Last Airbender</p>
          <h1>My collection</h1>
          <p v-if="collectionStore.fromCache" class="muted small">Offline: showing the last saved copy.</p>
          <div class="action-row start">
            <router-link to="/browse" class="small">Every card, and what I’m missing →</router-link>
            <CollectionImport v-if="isOwner" @imported="onImported" />
          </div>
        </div>
        <div class="summary">
          <div class="summary-tile"><span class="summary-value">{{ totals.unique }}</span><span class="summary-label">unique cards</span></div>
          <div class="summary-tile"><span class="summary-value">{{ totals.copies }}</span><span class="summary-label">copies</span></div>
          <div class="summary-tile"><span class="summary-value">✦ {{ totals.foils }}</span><span class="summary-label">foils</span></div>
          <div class="summary-tile"><span class="summary-value">{{ totals.value }}</span><span class="summary-label">est. value (USD)</span></div>
        </div>
      </section>

      <div v-if="loading" class="empty">
        <div class="spinner"></div>
        <p>Loading the collection…</p>
      </div>

      <div v-else-if="cardsStore.status === 'error'" class="empty" role="alert">
        <p>Could not load the card data. Are you offline?</p>
        <button type="button" class="btn" @click="cardsStore.retry()">Try again</button>
      </div>

      <template v-else>
        <section class="set-progress" aria-label="Sets">
          <button
            v-for="set in setProgress" :key="set.code"
            type="button"
            class="set-chip"
            :class="['kind-' + set.kind, { on: filters.set === set.code }]"
            :aria-pressed="filters.set === set.code"
            @click="toggleSet(set.code)"
          >
            <span class="set-id">{{ set.code.toUpperCase() }}</span>
            <span class="set-name">{{ set.name }}</span>
            <span class="set-count">{{ set.owned }} / {{ set.size }}<span class="muted"> · {{ set.percent }}%</span></span>
            <span class="bar"><span :style="{ width: set.percent + '%' }"></span></span>
          </button>
        </section>

        <div v-if="!totals.unique" class="empty">
          <p>No cards here yet.</p>
          <router-link v-if="isOwner" to="/browse/tla" class="btn">Start adding cards</router-link>
        </div>

        <template v-else>
          <p v-if="unknown" class="banner small">{{ unknown }} {{ unknown === 1 ? 'card isn’t' : 'cards aren’t' }} in the card data anymore and {{ unknown === 1 ? 'is' : 'are' }} hidden.</p>

          <CardFilters :filters="filters" :sets="cardsStore.sets" v-model:sort="sort" />

          <div v-if="isOwner" class="view-switch" role="group" aria-label="View">
            <button type="button" class="btn small" :class="{ ghost: view !== 'grid' }" :aria-pressed="view === 'grid'" @click="view = 'grid'">▦ Grid</button>
            <button type="button" class="btn small" :class="{ ghost: view !== 'folders' }" :aria-pressed="view === 'folders'" @click="view = 'folders'">📁 Folders</button>
          </div>

          <FolderBoard
            v-if="isOwner && view === 'folders'"
            :items="entries"
            v-model:folder="folder"
            @open="selected = $event"
          />

          <template v-else>
            <nav v-if="groupChips.length" class="group-chips" aria-label="Groups">
              <button
                v-for="chip in groupChips" :key="chip.id"
                type="button"
                class="group-chip"
                :class="{ active: group === chip.id }"
                :aria-pressed="group === chip.id"
                @click="group = chip.id"
              >{{ chip.name }} <span class="muted">{{ chip.copies }}</span></button>
            </nav>

            <p class="result-count muted small">{{ visible.length }} of {{ totals.unique }} cards</p>

            <section class="card-grid">
              <CardTile
                v-for="card in shown" :key="card.id"
                :card="card"
                :counts="groupCounts(card)"
                @open="selected = $event"
              />
            </section>

            <div v-if="shown.length < visible.length" class="more">
              <button type="button" class="btn" @click="limit += 60">Show more ({{ visible.length - shown.length }} left)</button>
            </div>
            <p v-if="!visible.length" class="empty">{{ group ? 'No cards in this group match these filters.' : 'No cards match these filters.' }}</p>
          </template>
        </template>
      </template>
    </main>

    <CardModal :card="selected" :editable="isOwner" @close="selected = null" />
    <PageFooter />
  </div>
`;
