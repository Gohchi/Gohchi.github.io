export default /*html*/`
  <div class="sale">
    <MainHeader :subtitle="owner ? ownerName + ' · for sale' : 'For sale'" />

    <main class="page">
      <div v-if="pageStatus === 'loading'" class="empty">
        <div class="spinner"></div>
        <p>Loading the cards for sale…</p>
      </div>

      <div v-else-if="pageStatus === 'notfound'" class="empty">
        <h2>@{{ username }} not found</h2>
        <p>There’s no one with that username.</p>
        <router-link to="/" class="btn ghost">Search again</router-link>
      </div>

      <div v-else-if="pageStatus === 'error'" class="empty" role="alert">
        <p>{{ pageError }}</p>
        <button type="button" class="btn" @click="loadPage">Try again</button>
      </div>

      <template v-else>
        <section class="hero">
          <div>
            <p class="eyebrow">For sale · @{{ owner.profile.username }}</p>
            <h1>{{ isMine ? 'My cards for sale' : ownerName + '’s cards for sale' }}</h1>
            <p class="muted">Search by name, effect or crew, and filter by color, type, cost, power, life, counter or price.</p>
            <div class="action-row start">
              <router-link :to="'/collection/' + owner.profile.username" class="small">See the full collection →</router-link>
              <QrShare
                :url="pageLink"
                :title="isMine ? 'My cards for sale' : ownerName + '’s cards for sale'"
                :filename="'optcg-sale-' + owner.profile.username"
              />
            </div>
          </div>
          <div class="summary two">
            <div class="summary-tile"><span class="summary-value">{{ totals.listings }}</span><span class="summary-label">cards listed</span></div>
            <div class="summary-tile"><span class="summary-value">{{ totals.copies }}</span><span class="summary-label">copies available</span></div>
          </div>
        </section>

        <div v-if="!totals.listings" class="empty">
          <p>Nothing for sale right now. Check back soon!</p>
          <p v-if="isMine" class="small">To list a card, open it in <router-link to="/manage">Manage</router-link> or in your collection and use “Sell this card”.</p>
        </div>

        <template v-else>
          <CardFilters
            :filters="filters"
            :sets="setOptions"
            :sorts="sorts"
            v-model:sort="sort"
          />

          <p class="result-count muted small">{{ visible.length }} of {{ totals.listings }} cards</p>

          <section class="card-grid">
            <CardTile
              v-for="card in shown" :key="card.id"
              :card="card"
              :qty="card.forSale"
              :price-tag="priceTag(card)"
              :demand="isMine ? marketStore.demandFromOthers(card.id).length : 0"
              :wanted="!isMine && wantedStore.wantedQty(card.id) > 0"
              @open="selectedId = $event.id"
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
      :qty="selected && isMine ? collectionStore.qty(selected.id) : 0"
      :editable="isMine"
      :sale-item="selected ? pageData.items[selected.id] : null"
      :can-buy="!isMine"
      :cart-qty="selected ? cartQty(selected) : 0"
      @close="selectedId = null"
      @change="onChange"
      @add-to-cart="addToCart"
    />

    <p v-if="added" class="toast" role="status">{{ added }} <router-link to="/cart">View cart</router-link></p>

    <footer class="page-footer">
      Card data and images from <a href="https://optcgapi.com/" target="_blank" rel="noopener">OPTCG API</a>.
      One Piece Card Game © Eiichiro Oda / Shueisha, Toei Animation, Bandai.
    </footer>
  </div>
`;
