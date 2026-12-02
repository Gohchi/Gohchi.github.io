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
            <p v-if="current" class="muted">
              {{ progress.owned }} / {{ progress.size }} cards owned ({{ progress.percent }}%)
            </p>
            <span v-if="current" class="bar wide"><span :style="{ width: progress.percent + '%' }"></span></span>
          </div>
          <div class="hero-actions">
            <select
              class="source-select"
              :value="currentId"
              @change="selectSource($event.target.value)"
              aria-label="Set or starter deck"
            >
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
            <div class="action-row">
              <button type="button" class="btn ghost small" :disabled="loading || !visible.length" @click="addMissing">+1 to all missing shown</button>
              <button type="button" class="btn ghost small" @click="exportJson">Export JSON</button>
            </div>
          </div>
        </section>

        <p v-if="sourcesError" class="error" role="alert">{{ sourcesError }}</p>

        <CardFilters :filters="filters" show-owned v-model:sort="sort" />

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
              v-for="card in visible" :key="card.id"
              :card="card"
              :qty="collectionStore.qty(card.id)"
              :price-tag="priceTag(card)"
              :demand="marketStore.demandFromOthers(card.id).length"
              :wanted="wantedStore.wantedQty(card.id) > 0"
              editable
              @open="selected = $event"
              @change="onChange"
            />
          </section>
          <p v-if="!visible.length" class="empty">No cards match these filters.</p>
        </template>
      </template>
    </main>

    <CardModal
      :card="selected"
      :qty="selected ? collectionStore.qty(selected.id) : 0"
      :editable="!!authStore.uid"
      @close="selected = null"
      @change="onChange"
    />

    <footer class="page-footer">
      Card data and images from <a href="https://optcgapi.com/" target="_blank" rel="noopener">OPTCG API</a>.
    </footer>
  </div>
`;
