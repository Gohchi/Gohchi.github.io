export default /*html*/`
  <div class="sale">
    <MainHeader :subtitle="owner ? ownerName + ' · for sale & trade' : 'For sale & trade'" />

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

      <div v-else-if="pageStatus === 'private'" class="empty">
        <h2>🔒 {{ ownerName }}’s cards for sale & trade are private</h2>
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
            <p class="eyebrow">For sale & trade · <router-link :to="profilePath" class="eyebrow-link" title="Their profile">@{{ owner.profile.username }}</router-link></p>
            <form v-if="editing" class="list-edit" @submit.prevent="saveEdit">
              <input v-model="editing.name" type="text" :maxlength="nameMax" aria-label="Group name" required />
              <input v-model="editing.note" type="text" :maxlength="noteMax" placeholder="Note (optional)" aria-label="Group note" />
              <div class="action-row start">
                <button type="submit" class="btn small">Save</button>
                <button type="button" class="btn ghost small" @click="editing = null">Cancel</button>
              </div>
            </form>
            <template v-else>
              <h1>{{ heading }}</h1>
              <p v-if="single && single.note" class="muted">{{ single.note }}</p>
            </template>
            <p v-if="!groupId" class="muted">Search by name, effect or crew, and filter by color, type, cost, power, life, counter, price or sale / trade.</p>
            <p v-else-if="single" class="muted small">A group of {{ ownerName }}’s cards for sale & trade.</p>
            <div v-if="!missingGroup" class="action-row start">
              <router-link v-if="groupId" :to="basePath" class="small">← All cards</router-link>
              <router-link v-else :to="'/collection/' + owner.profile.username" class="small">See the full collection →</router-link>
              <QrShare :url="shareLink" :title="heading" :filename="shareFile" />
              <template v-if="isMine && single && !editing">
                <button type="button" class="btn ghost small" @click="startEdit">Rename</button>
                <button type="button" class="btn ghost small" @click="removeGroup">Delete group</button>
              </template>
              <VisitTheme :owner-name="ownerName" />
              <PersonActions v-if="owner && !isMine" :uid="owner.uid" :profile="owner.profile" />
            </div>
          </div>
          <div v-if="!missingGroup" class="summary two">
            <div class="summary-tile"><span class="summary-value">{{ totals.listings }}</span><span class="summary-label">cards listed</span></div>
            <div class="summary-tile"><span class="summary-value">{{ totals.copies }}</span><span class="summary-label">copies available</span></div>
          </div>
        </section>

        <p v-if="blockingOwner" class="banner small">You blocked {{ ownerName }}: they don’t see your pages in the app and can’t reach you.</p>

        <nav v-if="groups.length || isMine" class="group-chips" aria-label="Groups">
          <router-link :to="basePath" class="group-chip" :class="{ active: !groupId }">All <span class="muted">{{ allCards.length }}</span></router-link>
          <router-link
            v-for="group in groups" :key="group.id"
            :to="groupPath(group.id)"
            class="group-chip"
            :class="{ active: groupId === group.id }"
          >{{ group.name }} <span class="muted">{{ group.count }}</span></router-link>
          <router-link
            v-if="groups.length && ungroupedCount"
            :to="groupPath(ungrouped)"
            class="group-chip"
            :class="{ active: groupId === ungrouped }"
          >Ungrouped <span class="muted">{{ ungroupedCount }}</span></router-link>
          <form v-if="isMine" class="new-group" @submit.prevent="addGroup">
            <input v-model="newGroup" type="text" :maxlength="nameMax" placeholder="New group, e.g. Binder A" aria-label="New group name" />
            <button type="submit" class="btn ghost small">Add group</button>
          </form>
        </nav>

        <SaleGroupBoard
          v-if="isMine && arranging"
          :cards="allCards"
          :groups="groups"
          :start-group="single ? single.id : ''"
          @open="openCard"
          @close="arranging = false"
        />

        <div v-else-if="missingGroup" class="empty">
          <h2>Group not found</h2>
          <p>{{ isMine ? 'This group was deleted.' : 'This group doesn’t exist anymore.' }}</p>
          <router-link :to="basePath" class="btn ghost">See all the cards</router-link>
        </div>

        <div v-else-if="!totals.listings" class="empty">
          <p v-if="single">No cards in this group yet.</p>
          <p v-else>Nothing for sale or trade right now. Check back soon!</p>
          <p v-if="isMine && single" class="small">Open any of your cards and pick this group in “List this card”.</p>
          <p v-else-if="isMine" class="small">To list a card, open it in <router-link to="/collection">your collection</router-link> (or its <router-link to="/manage">Sets</router-link>) and use “List this card”.</p>
        </div>

        <template v-else>
          <CardFilters
            :filters="filters"
            :cards="cards"
            :sets="setOptions"
            :sorts="sorts"
            show-mode
            v-model:sort="sort"
          />

          <div class="result-row">
            <p class="result-count muted small">{{ visible.length }} of {{ totals.listings }} cards</p>
            <button v-if="isMine && !selecting" type="button" class="btn ghost small" @click="selecting = true">☑ Select to edit</button>
            <button v-if="isMine && !selecting" type="button" class="btn ghost small" @click="startArranging">⇄ Arrange groups</button>
          </div>

          <SaleBulkEdit
            v-if="isMine && selecting"
            v-model:selected="picked"
            :shown-ids="visibleIds"
            @close="stopSelecting"
          />

          <section class="card-grid" :class="{ selecting }">
            <div
              v-for="card in shown" :key="card.id"
              class="pick-card"
              :class="{ picked: selecting && picked.includes(card.id) }"
            >
              <CardTile
                :card="card"
                :qty="card.forSale"
                :price-tag="priceTag(card)"
                :demand="isMine ? marketStore.demandFromOthers(card.id).length : 0"
                :wanted="!isMine && wantedStore.wantedQty(card.id) > 0"
                @open="onTile"
              />
              <label v-if="selecting" class="pick-check small">
                <input type="checkbox" :checked="picked.includes(card.id)" @change="onTile(card)" />
                Select
              </label>
            </div>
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
      :share-link="cardShareLink"
      :set-base="owner ? '/collection/' + owner.profile.username + '/sets' : ''"
      @close="closeCard"
      @shown="onShown"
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
