export default /*html*/`
  <div class="collection">
    <MainHeader :subtitle="owner ? ownerName : 'Collection'" />

    <main class="page">
      <div v-if="pageStatus === 'loading'" class="empty">
        <div class="spinner"></div>
        <p>Loading the collection…</p>
      </div>

      <div v-else-if="pageStatus === 'notfound'" class="empty">
        <h2>@{{ username }} not found</h2>
        <p>There’s no one with that username.</p>
        <router-link to="/" class="btn ghost">Search again</router-link>
      </div>

      <div v-else-if="pageStatus === 'private'" class="empty">
        <h2>🔒 {{ ownerName }}’s collection is private</h2>
        <p>Only {{ ownerName }} can see it.</p>
        <router-link :to="profilePath" class="btn ghost">See their profile</router-link>
      </div>

      <div v-else-if="pageStatus === 'error'" class="empty" role="alert">
        <p>{{ pageError }}</p>
        <button type="button" class="btn" @click="loadPage">Try again</button>
      </div>

      <div v-else-if="blockedByOwner" class="empty">
        <h2>This page isn’t available</h2>
        <router-link to="/" class="btn ghost">Go home</router-link>
      </div>

      <template v-else>
        <section class="hero">
          <div>
            <p class="eyebrow">Collection · <router-link :to="profilePath" class="eyebrow-link" title="Their profile">@{{ owner.profile.username }}</router-link></p>
            <h1>{{ isMine ? 'My collection' : ownerName + '’s collection' }}</h1>
            <p v-if="isMine && collectionStore.fromCache" class="muted small">Offline: showing the last saved copy.</p>
            <div class="action-row start">
              <router-link :to="'/sale/' + owner.profile.username" class="small">See the cards for sale →</router-link>
              <QrShare
                :url="pageLink"
                :title="isMine ? 'My collection' : ownerName + '’s collection'"
                :filename="'optcg-collection-' + owner.profile.username"
              />
              <VisitTheme :owner-name="ownerName" />
              <CollectionImport v-if="isMine" @imported="onImported" />
              <PersonActions v-if="owner && !isMine" :uid="owner.uid" :profile="owner.profile" />
            </div>
          </div>
          <div class="summary">
            <div class="summary-tile"><span class="summary-value">{{ totals.unique }}</span><span class="summary-label">unique cards</span></div>
            <div class="summary-tile"><span class="summary-value">{{ totals.copies }}</span><span class="summary-label">copies</span></div>
            <div class="summary-tile"><span class="summary-value">{{ setProgress.length }}</span><span class="summary-label">sets</span></div>
            <div class="summary-tile"><span class="summary-value">{{ totals.value }}</span><span class="summary-label">est. market value</span></div>
          </div>
        </section>

        <p v-if="blockingOwner" class="banner small">You blocked {{ ownerName }}: they don’t see your pages in the app and can’t reach you.</p>

        <div class="view-switch" role="group" aria-label="View">
          <button type="button" class="btn small" :class="{ ghost: isSets || view !== 'grid' }" :aria-pressed="!isSets && view === 'grid'" @click="showView('grid')">▦ Cards</button>
          <button v-if="isMine" type="button" class="btn small" :class="{ ghost: isSets || view !== 'folders' }" :aria-pressed="!isSets && view === 'folders'" @click="showView('folders')">📁 Folders</button>
          <router-link :to="setsPath" class="btn small" :class="{ ghost: !isSets }" :aria-pressed="isSets" :title="isMine ? 'Browse any set and add the cards you own' : 'Browse a set: what ' + ownerName + ' owns and what’s missing'">{{ isMine ? '➕ Sets' : '🗂 Sets' }}</router-link>
        </div>

        <SetBrowser
          v-if="isSets"
          :source="source"
          :owned="pageData.cards"
          :owner-name="ownerName"
          :editable="isMine"
          :base-path="setsPath"
          @open="openCard"
          @loaded="setCards = $event"
          @resolve="onResolveSet"
        />

        <div v-else-if="!totals.unique" class="empty">
          <p>No cards here yet.</p>
          <router-link v-if="isMine" :to="setsPath" class="btn">Start adding cards</router-link>
        </div>

        <template v-else>
          <div v-if="setProgress.length > 1" class="sets-head">
            <span class="muted small">Sets ({{ setProgress.length }})</span>
            <button type="button" class="link-btn small" :aria-expanded="setsOpen" @click="setsOpen = !setsOpen">
              {{ setsOpen ? 'Show less ▴' : 'Show all ▾' }}
            </button>
          </div>
          <section ref="sets" class="set-progress" :class="{ compact: !setsOpen && setProgress.length > 1 }" aria-label="Sets">
            <button
              v-for="set in setProgress" :key="set.id"
              type="button"
              class="set-chip"
              :title="set.name"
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

          <CardFilters :filters="filters" :cards="cards" :sets="setOptions" v-model:sort="sort" />

          <FolderBoard
            v-if="isMine && view === 'folders'"
            :cards="filtered"
            v-model:folder="folder"
            @open="openCard"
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
              :qty="qty(card.id)"
              :price-tag="priceTag(card)"
              @open="openCard"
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

    <CardModal
      :card="selected"
      :qty="selected ? total(selected.id) : 0"
      :editable="isMine"
      :in-groups="selectedGroups"
      :share-link="cardShareLink"
      :set-base="setsPath"
      @close="closeCard"
      @shown="onShown"
      @change="onChange"
    />

    <footer class="page-footer">
      Card data and images from <a href="https://optcgapi.com/" target="_blank" rel="noopener">OPTCG API</a>.
      One Piece Card Game © Eiichiro Oda / Shueisha, Toei Animation, Bandai.
    </footer>
  </div>
`;
