export default /*html*/`
  <div class="market">
    <MainHeader subtitle="Market" />

    <main class="page">
      <section class="hero">
        <div>
          <p class="eyebrow">Market</p>
          <h1>Find a card</h1>
          <p class="muted">Every card for sale from every collector. Search a card to see who sells it, and add it to your cart.</p>
        </div>
        <div class="summary">
          <div class="summary-tile"><span class="summary-value">{{ totals.cards }}</span><span class="summary-label">cards for sale</span></div>
          <div class="summary-tile"><span class="summary-value">{{ totals.sellers }}</span><span class="summary-label">sellers</span></div>
          <div class="summary-tile"><span class="summary-value">{{ totals.wanted }}</span><span class="summary-label">cards wanted</span></div>
          <div v-if="authStore.uid" class="summary-tile"><span class="summary-value">{{ totals.matches }}</span><span class="summary-label">on my lists</span></div>
        </div>
      </section>

      <div class="tabs" role="tablist" aria-label="Market view">
        <button
          v-for="option in views" :key="option.key"
          type="button"
          role="tab"
          :aria-selected="view === option.key"
          :class="{ on: view === option.key }"
          @click="view = option.key"
        >
          {{ option.label }}
          <span v-if="option.key === 'matches' && totals.matches" class="nav-badge alert">{{ totals.matches }}</span>
        </button>
        <button type="button" class="btn ghost small refresh" :disabled="marketStore.status === 'loading'" @click="marketStore.load(true)">
          {{ marketStore.status === 'loading' ? 'Loading…' : 'Refresh' }}
        </button>
      </div>

      <div v-if="marketStore.status === 'loading' && !cards.length" class="empty">
        <div class="spinner"></div>
        <p>Loading the market…</p>
      </div>

      <div v-else-if="marketStore.status === 'error'" class="empty" role="alert">
        <p>{{ marketStore.error }}</p>
        <a v-if="marketStore.indexUrl" :href="marketStore.indexUrl" target="_blank" rel="noopener" class="btn">Create the index</a>
        <button type="button" class="btn ghost" @click="marketStore.load(true)">Try again</button>
      </div>

      <template v-else>
        <CardFilters
          :filters="filters"
          :cards="inView"
          :sets="setOptions"
          :sorts="sorts"
          v-model:sort="sort"
          show-mode
          placeholder="Search a card: name, number (OP01-001), type or effect…"
        />

        <p class="result-count muted small">{{ visible.length }} {{ visible.length === 1 ? 'card' : 'cards' }}</p>

        <section class="card-grid">
          <CardTile
            v-for="card in shown" :key="card.id"
            :card="card"
            :qty="authStore.uid ? collectionStore.qty(card.id) : 0"
            :price-tag="priceTag(card)"
            :demand="card.demand"
            :wanted="wantedStore.wantedQty(card.id) > 0"
            :caption="caption(card)"
            @open="selectedId = $event.id"
          />
        </section>

        <div v-if="shown.length < visible.length" class="more">
          <button type="button" class="btn" @click="limit += 60">Show more ({{ visible.length - shown.length }} left)</button>
        </div>

        <div v-if="!visible.length" class="empty">
          <p v-if="view === 'matches' && !inView.length">
            Nothing from your lists is for sale yet.
            <router-link to="/wanted">Check your “looking for” lists</router-link>.
          </p>
          <p v-else-if="!inView.length">Nothing here yet.</p>
          <p v-else>No cards match these filters.</p>
        </div>
      </template>
    </main>

    <CardModal
      :card="selected"
      :qty="selected && authStore.uid ? collectionStore.qty(selected.id) : 0"
      :offers="selected ? marketStore.offers(selected.id) : null"
      @close="selectedId = null"
    />

    <footer class="page-footer">
      Card data and images from <a href="https://optcgapi.com/" target="_blank" rel="noopener">OPTCG API</a>.
      One Piece Card Game © Eiichiro Oda / Shueisha, Toei Animation, Bandai.
    </footer>
  </div>
`;
