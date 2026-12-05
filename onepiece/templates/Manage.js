export default /*html*/`
  <div class="manage">
    <MainHeader subtitle="Manage" />

    <main class="page">
      <div v-if="authStore.status === 'checking'" class="empty">
        <div class="spinner"></div>
        <p>Checking your session…</p>
      </div>

      <div v-else-if="!authStore.uid" class="empty">
        <h2>Sign in to manage your cards</h2>
        <p>Anyone can keep a collection and sell cards. Sign in with Google to start.</p>
        <button type="button" class="btn" :disabled="authStore.status !== ''" @click="authStore.signIn()">Sign in with Google</button>
      </div>

      <template v-else>
        <p v-if="profileStore.status === 'ready' && !profileStore.profile" class="banner">
          Your cards are saved, but nobody can see them yet:
          <router-link to="/profile">choose a username</router-link> to get your public collection and sale pages.
        </p>
        <section class="hero">
          <div>
            <p class="eyebrow">Manage</p>
            <h1>{{ current ? current.name : 'Choose a set' }}</h1>
            <p v-if="isAll" class="muted">Search any card of every set and starter deck.</p>
            <template v-else-if="current">
              <p class="muted">
                {{ progress.owned }} / {{ progress.size }} cards owned ({{ progress.percent }}%)
              </p>
              <span class="bar wide"><span :style="{ width: progress.percent + '%' }"></span></span>
            </template>
          </div>
          <div class="hero-actions">
            <select
              class="source-select"
              :value="currentId"
              @change="selectSource($event.target.value)"
              aria-label="Set or starter deck"
            >
              <option :value="all">🔎 All sets (search)</option>
              <optgroup label="Booster sets">
                <option v-for="item in boosters" :key="item.id" :value="item.id">
                  {{ item.id }} · {{ item.name }}{{ ownedBySource[item.id] ? ' (' + ownedBySource[item.id] + ')' : '' }}
                </option>
              </optgroup>
              <optgroup label="Starter decks">
                <option v-for="item in decks" :key="item.id" :value="item.id">
                  {{ item.id }} · {{ item.name }}{{ ownedBySource[item.id] ? ' (' + ownedBySource[item.id] + ')' : '' }}
                </option>
              </optgroup>
            </select>
            <GroupPicker v-model="addTo" />
            <div class="action-row">
              <button type="button" class="btn ghost small" :disabled="loading || !visible.length" @click="addMissing">+1 to all missing shown</button>
              <button type="button" class="btn ghost small" @click="exportJson">Export JSON</button>
            </div>
          </div>
        </section>

        <p v-if="sourcesError" class="error" role="alert">{{ sourcesError }}</p>

        <p v-if="partial" class="banner small">{{ partial }} {{ partial === 1 ? 'set' : 'sets' }} could not be loaded: some cards may be missing.</p>

        <CardFilters :filters="filters" :sets="setOptions" show-owned v-model:sort="sort" />
        <p v-if="isAll && !filters.query && !loading" class="muted small">Type a name or number above (e.g. Zoro or OP12-020) to search every set.</p>

        <div v-if="loading" class="empty">
          <div class="spinner"></div>
          <p>Loading cards…</p>
        </div>
        <div v-else-if="error" class="empty" role="alert">
          <p>{{ error }}</p>
          <button type="button" class="btn" @click="loadCards(currentId)">Try again</button>
        </div>
        <template v-else>
          <p class="result-count muted small">{{ visible.length }} of {{ cards.length }} cards</p>
          <section class="card-grid">
            <CardTile
              v-for="card in shown" :key="card.id"
              :card="card"
              :qty="collectionStore.qty(card.id)"
              :price-tag="priceTag(card)"
              :caption="caption(card)"
              :demand="marketStore.demandFromOthers(card.id).length"
              :wanted="wantedStore.wantedQty(card.id) > 0"
              editable
              @open="selected = $event"
              @change="onChange"
            />
          </section>
          <div v-if="shown.length < visible.length" class="more">
            <button type="button" class="btn" @click="limit += 60">Show more ({{ visible.length - shown.length }} left)</button>
          </div>
          <p v-if="!visible.length" class="empty">No cards match these filters.</p>
        </template>
      </template>
    </main>

    <CardModal
      :card="selected"
      :qty="selected ? collectionStore.qty(selected.id) : 0"
      :editable="!!authStore.uid"
      :in-groups="selectedGroups"
      @close="selected = null"
      @change="onChange"
    />

    <footer class="page-footer">
      Card data and images from <a href="https://optcgapi.com/" target="_blank" rel="noopener">OPTCG API</a>.
    </footer>
  </div>
`;
