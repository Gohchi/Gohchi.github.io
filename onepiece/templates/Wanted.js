export default /*html*/`
  <div class="wanted">
    <MainHeader :subtitle="owner ? ownerName + ' · looking for' : 'Looking for'" />

    <main class="page">
      <div v-if="pageStatus === 'loading'" class="empty">
        <div class="spinner"></div>
        <p>Loading the lists…</p>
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
            <p class="eyebrow">Looking for · @{{ owner.profile.username }}</p>
            <h1>{{ isMine ? 'I’m looking for' : ownerName + ' is looking for' }}</h1>
            <p class="muted">
              {{ totals.cards }} {{ totals.cards === 1 ? 'card' : 'cards' }}
              <template v-if="totals.cards"> · <strong>{{ totals.available }}</strong> for sale by other collectors</template>
            </p>
            <div class="action-row start">
              <router-link :to="'/sale/' + owner.profile.username" class="small">Cards for sale →</router-link>
              <QrShare v-if="isMine" :url="pageLink" title="I’m looking for" :filename="'optcg-wanted-' + owner.profile.username" />
            </div>
          </div>
          <form v-if="isMine" class="new-list" @submit.prevent="addList">
            <input v-model="newList" type="text" :maxlength="nameMax" placeholder="New list, e.g. Red Zoro deck" aria-label="New list name" />
            <button type="submit" class="btn small">Add list</button>
          </form>
        </section>

        <p v-if="marketStore.status === 'error'" class="banner small">
          Couldn’t check who sells these cards: {{ marketStore.error }}
        </p>

        <div v-if="!lists.length" class="empty">
          <p v-if="isMine">
            No lists yet. Create one above, then open any card (in <router-link to="/manage">Manage</router-link>
            or the <router-link to="/market">Market</router-link>) and use “I’m looking for it”.
          </p>
          <p v-else>{{ ownerName }} isn’t looking for anything right now.</p>
        </div>

        <section v-for="list in lists" :key="list.id" class="wanted-list">
          <header class="wanted-list-head">
            <form v-if="editing && editing.id === list.id" class="list-edit" @submit.prevent="saveEdit">
              <input v-model="editing.name" type="text" :maxlength="nameMax" aria-label="List name" required />
              <input v-model="editing.note" type="text" :maxlength="noteMax" placeholder="Note (optional)" aria-label="List note" />
              <div class="action-row start">
                <button type="submit" class="btn small">Save</button>
                <button type="button" class="btn ghost small" @click="editing = null">Cancel</button>
              </div>
            </form>
            <template v-else>
              <div>
                <h2>{{ list.name }}</h2>
                <p v-if="list.note" class="muted small">{{ list.note }}</p>
                <p class="muted small">
                  {{ list.cards.length }} {{ list.cards.length === 1 ? 'card' : 'cards' }}
                  <template v-if="list.available"> · <span class="ok">{{ list.available }} for sale</span></template>
                </p>
              </div>
              <div v-if="isMine" class="action-row">
                <button type="button" class="btn ghost small" @click="startEdit(list)">Rename</button>
                <button type="button" class="btn ghost small" @click="removeList(list)">Delete</button>
              </div>
            </template>
          </header>

          <p v-if="!list.cards.length" class="muted small">
            Empty. Open a card and use “I’m looking for it” to add it here.
          </p>

          <div class="card-grid">
            <div v-for="card in list.cards" :key="card.id" class="wanted-card">
              <CardTile
                :card="card"
                :qty="card.wanted"
                :price-tag="priceTag(card)"
                :caption="caption(card)"
                @open="open"
              />
              <div v-if="isMine" class="qty-controls">
                <button type="button" class="qty-btn" @click="setQty(list, card, card.wanted - 1)" :aria-label="'One less ' + card.name">−</button>
                <span class="qty-value">{{ card.wanted }}</span>
                <button type="button" class="qty-btn add" @click="setQty(list, card, card.wanted + 1)" :aria-label="'One more ' + card.name">+</button>
              </div>
            </div>
          </div>
        </section>
      </template>
    </main>

    <CardModal
      :card="selected"
      :qty="selected && isMine ? collectionStore.qty(selected.id) : 0"
      :offers="selected ? offers(selected.id) : null"
      @close="selected = null"
    />

    <footer class="page-footer">
      Card data and images from <a href="https://optcgapi.com/" target="_blank" rel="noopener">OPTCG API</a>.
      One Piece Card Game © Eiichiro Oda / Shueisha, Toei Animation, Bandai.
    </footer>
  </div>
`;
