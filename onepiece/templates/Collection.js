export default /*html*/`
  <div class="collection">
    <MainHeader subtitle="My collection" />

    <main class="page">
      <section class="hero">
        <div>
          <p class="eyebrow">ワンピースカードゲーム</p>
          <h1>My collection</h1>
          <p v-if="collectionStore.fromCache" class="muted small">Offline: showing the last saved copy.</p>
        </div>
        <div class="summary">
          <div class="summary-tile"><span class="summary-value">{{ totals.unique }}</span><span class="summary-label">unique cards</span></div>
          <div class="summary-tile"><span class="summary-value">{{ totals.copies }}</span><span class="summary-label">copies</span></div>
          <div class="summary-tile"><span class="summary-value">{{ setProgress.length }}</span><span class="summary-label">sets</span></div>
          <div class="summary-tile"><span class="summary-value">{{ totals.value }}</span><span class="summary-label">est. market value</span></div>
        </div>
      </section>

      <div v-if="collectionStore.status === 'loading' && !totals.unique" class="empty">
        <div class="spinner"></div>
        <p>Loading the collection…</p>
      </div>

      <div v-else-if="collectionStore.status === 'error'" class="empty" role="alert">
        <p>{{ collectionStore.error }}</p>
        <button type="button" class="btn" @click="collectionStore.load()">Try again</button>
        <router-link v-if="authStore.isOwner" to="/manage" class="btn ghost">Manage</router-link>
      </div>

      <div v-else-if="!totals.unique" class="empty">
        <p>No cards here yet.</p>
        <router-link v-if="authStore.isOwner" to="/manage" class="btn">Start adding cards</router-link>
      </div>

      <template v-else>
        <section class="set-progress" aria-label="Sets">
          <button
            v-for="set in setProgress" :key="set.id"
            type="button"
            class="set-chip"
            :class="{ on: filters.set === set.id }"
            :aria-pressed="filters.set === set.id"
            @click="toggleSet(set.id)"
          >
            <span class="set-id">{{ set.id }}</span>
            <span class="set-name">{{ set.name }}</span>
            <span class="set-count">{{ set.owned }}<template v-if="set.size"> / {{ set.size }}</template></span>
            <span v-if="set.percent != null" class="bar"><span :style="{ width: set.percent + '%' }"></span></span>
          </button>
        </section>

        <CardFilters :filters="filters" :sets="setOptions" v-model:sort="sort" />

        <p class="result-count muted small">{{ visible.length }} of {{ totals.unique }} cards</p>

        <section class="card-grid">
          <CardTile
            v-for="card in shown" :key="card.id"
            :card="card"
            :qty="collectionStore.qty(card.id)"
            @open="selected = $event"
          />
        </section>

        <div v-if="shown.length < visible.length" class="more">
          <button type="button" class="btn" @click="limit += 60">Show more ({{ visible.length - shown.length }} left)</button>
        </div>
        <p v-if="!visible.length" class="empty">No cards match these filters.</p>
      </template>
    </main>

    <CardModal
      :card="selected"
      :qty="selected ? collectionStore.qty(selected.id) : 0"
      :editable="authStore.isOwner"
      @close="selected = null"
      @change="onChange"
    />

    <footer class="page-footer">
      Card data and images from <a href="https://optcgapi.com/" target="_blank" rel="noopener">OPTCG API</a>.
      One Piece Card Game © Eiichiro Oda / Shueisha, Toei Animation, Bandai.
    </footer>
  </div>
`;
