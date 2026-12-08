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

      <div v-else-if="pageStatus === 'private'" class="empty">
        <h2>🔒 {{ ownerName }}’s “looking for” lists are private</h2>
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
            <p class="eyebrow">Looking for · <router-link :to="profilePath" class="eyebrow-link" title="Their profile">@{{ owner.profile.username }}</router-link></p>
            <h1 v-if="single">{{ single.name }}</h1>
            <h1 v-else>{{ isMine ? 'I’m looking for' : ownerName + ' is looking for' }}</h1>
            <p v-if="single && single.note" class="muted">{{ single.note }}</p>
            <p v-if="!missingList" class="muted">
              {{ totals.cards }} {{ totals.cards === 1 ? 'card' : 'cards' }}
              <template v-if="totals.cards"> · <strong>{{ totals.available }}</strong> for sale by other collectors</template>
            </p>
            <div class="action-row start">
              <router-link v-if="listId" :to="'/wanted/' + owner.profile.username" class="small">
                ← All {{ totals.lists }} {{ totals.lists === 1 ? 'list' : 'lists' }}
              </router-link>
              <router-link :to="'/sale/' + owner.profile.username" class="small">Cards for sale →</router-link>
              <QrShare
                v-if="single"
                :url="listLink(single)"
                :title="single.name"
                :filename="'optcg-wanted-' + owner.profile.username + '-' + single.id"
              />
              <StackImage
                v-if="single && single.cards.length"
                :cards="stackCards(single)"
                :title="single.name"
                :filename="'optcg-wanted-' + owner.profile.username + '-' + single.id"
              />
              <QrShare
                v-else-if="!listId"
                :url="pageLink"
                :title="(isMine ? 'I’m' : ownerName + ' is') + ' looking for (all lists)'"
                :filename="'optcg-wanted-' + owner.profile.username"
              />
              <VisitTheme :owner-name="ownerName" />
              <PersonActions v-if="owner && !isMine" :uid="owner.uid" :profile="owner.profile" />
            </div>
          </div>
          <form v-if="isMine && !listId" class="new-list" @submit.prevent="addList">
            <input v-model="newList" type="text" :maxlength="nameMax" placeholder="New list, e.g. Red Zoro deck" aria-label="New list name" />
            <button type="submit" class="btn small">Add list</button>
          </form>
        </section>

        <p v-if="blockingOwner" class="banner small">You blocked {{ ownerName }}: they don’t see your pages in the app and can’t reach you.</p>

        <p v-if="marketStore.status === 'error'" class="banner small">
          Couldn’t check who sells these cards: {{ marketStore.error }}
        </p>

        <div v-if="missingList" class="empty">
          <h2>List not found</h2>
          <p>{{ isMine ? 'This list was deleted.' : 'This list doesn’t exist anymore.' }}</p>
          <router-link :to="'/wanted/' + owner.profile.username" class="btn ghost">See all the lists</router-link>
        </div>

        <div v-else-if="!lists.length" class="empty">
          <p v-if="isMine">
            No lists yet. Create one above, then open any card (in <router-link to="/manage">your collection → Sets</router-link>
            or the <router-link to="/market">Market</router-link>) and use “I’m looking for it”.
          </p>
          <p v-else>{{ ownerName }} isn’t looking for anything right now.</p>
        </div>

        <p v-if="gotNotice" class="banner ok small" role="status">
          {{ gotNotice }} <router-link :to="'/collection/' + owner.profile.username">See the collection →</router-link>
        </p>

        <div v-if="totals.cards" class="list-toolbar">
          <QtyViewSwitch />
        </div>

        <section v-for="list in shownLists" :key="list.id" class="wanted-list">
          <!-- wanted poster pieces: only the One Piece theme shows them (styles.css) -->
          <p class="poster-top op-only" aria-hidden="true">WANTED</p>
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
                <h2 v-if="listId">{{ list.name }}</h2>
                <h2 v-else><router-link :to="listPath(list)" class="list-link" title="Open only this list">{{ list.name }}</router-link></h2>
                <p v-if="list.note && !listId" class="muted small">{{ list.note }}</p>
                <p class="muted small">
                  {{ list.cards.length }} {{ list.cards.length === 1 ? 'card' : 'cards' }}
                  <template v-if="list.available"> · <span class="ok">{{ list.available }} for sale</span></template>
                </p>
              </div>
              <div v-if="isMine || !listId" class="action-row">
                <QrShare
                  v-if="!listId"
                  :url="listLink(list)"
                  :title="list.name"
                  :filename="'optcg-wanted-' + owner.profile.username + '-' + list.id"
                />
                <StackImage
                  v-if="!listId && list.cards.length"
                  :cards="stackCards(list)"
                  :title="list.name"
                  :filename="'optcg-wanted-' + owner.profile.username + '-' + list.id"
                />
                <template v-if="isMine">
                  <button type="button" class="btn ghost small" @click="startEdit(list)">Rename</button>
                  <button type="button" class="btn ghost small" @click="removeList(list)">Delete</button>
                </template>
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
              <button v-if="isMine" type="button" class="btn ghost small got-it" @click="gotIt(list, card)" :aria-label="'Got ' + card.name + ': add it to my collection'">✓ Got it</button>
            </div>
          </div>
          <p class="poster-dead op-only" aria-hidden="true">DEAD OR ALIVE</p>
          <p class="poster-bounty op-only" :title="'Market value of the ' + list.copies + ' copies wanted'">
            ฿ {{ bountyLabel(list.bounty) }}
            <small>bounty · market value</small>
          </p>
        </section>
      </template>
    </main>

    <CardModal
      :card="selected"
      :qty="selected && isMine ? collectionStore.qty(selected.id) : 0"
      :offers="selected ? offers(selected.id) : null"
      :share-link="cardShareLink"
      :set-base="owner ? '/collection/' + owner.profile.username + '/sets' : ''"
      @close="closeCard"
      @shown="onShown"
    />

    <GotItDialog v-if="isMine" ref="gotIt" @done="onGot" />

    <footer class="page-footer">
      Card data and images from <a href="https://optcgapi.com/" target="_blank" rel="noopener">OPTCG API</a>.
      One Piece Card Game © Eiichiro Oda / Shueisha, Toei Animation, Bandai.
    </footer>
  </div>
`;
