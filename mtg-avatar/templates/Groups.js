export default /*html*/`
  <div class="groups-page">
    <MainHeader />

    <main class="page">
      <section class="hero">
        <div>
          <p class="eyebrow">
            <template v-if="groupId"><router-link to="/groups" class="eyebrow-link">Groups</router-link> · {{ current && current.system ? 'Not in a group' : 'Group' }}</template>
            <template v-else>My collection · Groups</template>
          </p>
          <form v-if="current && editing !== null" class="group-rename" @submit.prevent="saveRename">
            <input ref="rename" v-model="editing" type="text" :maxlength="nameMax" aria-label="Group name" required @keydown.esc="editing = null" />
            <button type="submit" class="btn small">Save</button>
            <button type="button" class="btn ghost small" @click="editing = null">Cancel</button>
          </form>
          <h1 v-else>{{ groupId ? (current ? current.name : (groupId === noGroup ? 'No group' : 'Group')) : 'Groups' }}</h1>
          <p v-if="!groupId" class="muted">Decks, Jumpstart packs, binders… Every copy is in one group, or in “No group”.</p>
          <p v-else-if="current && current.system" class="muted small">Every copy that isn’t in another group.</p>
          <div class="action-row start">
            <router-link v-if="groupId" to="/groups" class="small">← All groups</router-link>
            <template v-if="isOwner && current && !current.system && editing === null">
              <button type="button" class="btn ghost small" @click="startRename">Rename</button>
              <button v-if="!confirmDelete" type="button" class="btn ghost small" @click="confirmDelete = true">Delete</button>
              <template v-else>
                <button type="button" class="btn small danger" @click="removeGroup">Delete group (cards stay)</button>
                <button type="button" class="btn ghost small" @click="confirmDelete = false">Cancel</button>
              </template>
            </template>
            <button v-if="isOwner && current && !current.system && current.unique && !picking && editing === null" type="button" class="btn ghost small" @click="startPicking">🖼 Choose preview cards</button>
            <button v-if="isOwner && !arranging" type="button" class="btn small" @click="arranging = true; picking = null">⇄ Arrange groups</button>
          </div>
        </div>
        <div v-if="current" class="summary">
          <div class="summary-tile"><span class="summary-value">{{ current.unique }}</span><span class="summary-label">unique cards</span></div>
          <div class="summary-tile"><span class="summary-value">{{ current.copies }}</span><span class="summary-label">copies</span></div>
          <div class="summary-tile"><span class="summary-value">{{ current.value }}</span><span class="summary-label">est. value (USD)</span></div>
        </div>
        <div v-else-if="!groupId" class="summary">
          <div class="summary-tile"><span class="summary-value">{{ groups.filter(g => !g.system).length }}</span><span class="summary-label">groups</span></div>
        </div>
      </section>

      <p v-if="notice" class="banner ok small" role="status">{{ notice }}</p>

      <div v-if="loading" class="empty">
        <div class="spinner"></div>
        <p>Loading the groups…</p>
      </div>

      <GroupBoard
        v-else-if="isOwner && arranging"
        :start-group="groupId"
        @open="selected = $event"
        @close="arranging = false"
      />

      <template v-else-if="!groupId">
        <form v-if="isOwner" class="group-new" @submit.prevent="addGroup">
          <input v-model="newName" type="text" :maxlength="nameMax" placeholder="New group, e.g. Aang deck" aria-label="New group name" />
          <button type="submit" class="btn ghost small" :disabled="!newName.trim()">+ Add group</button>
        </form>

        <div v-if="!groups.length" class="empty">
          <p>No groups yet.</p>
          <p v-if="isOwner" class="small">Create one above, or add a Jumpstart pack from <router-link to="/browse">All cards</router-link>.</p>
        </div>

        <section v-else class="group-grid" aria-label="Groups">
          <router-link
            v-for="group in groups" :key="group.id"
            :to="path(group.id)"
            class="group-tile"
            :class="{ system: group.system }"
          >
            <span class="group-cover" :data-count="group.cover.length" aria-hidden="true">
              <img
                v-for="(card, index) in group.cover" :key="card.id"
                :src="card.image" alt="" :class="'cover-' + index"
                loading="lazy" decoding="async" width="488" height="680"
              />
              <span v-if="!group.cover.length" class="group-cover-empty">Empty</span>
            </span>
            <span class="group-tile-name">{{ group.name }}</span>
            <span class="group-tile-meta muted small">
              {{ group.copies }} {{ group.copies === 1 ? 'copy' : 'copies' }} · {{ group.unique }} {{ group.unique === 1 ? 'card' : 'cards' }}<template v-if="group.copies"> · {{ group.value }}</template>
            </span>
          </router-link>
        </section>
      </template>

      <div v-else-if="missing" class="empty">
        <h2>Group not found</h2>
        <p>It was deleted, or the link is wrong.</p>
        <router-link to="/groups" class="btn ghost">See every group</router-link>
      </div>

      <div v-else-if="!cards.length" class="empty">
        <p>No cards in this group yet.</p>
        <button v-if="isOwner" type="button" class="btn" @click="arranging = true">⇄ Move cards here</button>
      </div>

      <template v-else>
        <section v-if="picking" class="cover-picker" aria-label="Choose the preview cards">
          <span class="group-cover" :data-count="picking.length" aria-hidden="true">
            <img
              v-for="(id, index) in picking" :key="id"
              :src="cardsStore.byId[id].image" alt="" :class="'cover-' + index"
              width="488" height="680"
            />
            <span v-if="!picking.length" class="group-cover-empty">No cards picked</span>
          </span>
          <div class="cover-picker-text">
            <h2>Preview cards <span class="muted small">{{ picking.length }} / {{ coverMax }}</span></h2>
            <p class="muted small">Click cards below to pick them, in order: the first one goes in front. Click again (or ✕) to take one out. Empty slots are filled automatically.</p>
            <ol v-if="picking.length" class="cover-picked small">
              <li v-for="id in picking" :key="id">
                <span>{{ cardsStore.byId[id].name }}</span>
                <button type="button" class="cover-unpick" :aria-label="'Take out ' + cardsStore.byId[id].name" @click="togglePick(cardsStore.byId[id])">✕</button>
              </li>
            </ol>
            <div class="action-row start">
              <button type="button" class="btn small" @click="savePicking">Save preview</button>
              <button v-if="current.chosen" type="button" class="btn ghost small" @click="autoCover">Pick automatically</button>
              <button type="button" class="btn ghost small" @click="picking = null">Cancel</button>
            </div>
          </div>
        </section>

        <CardFilters :filters="filters" :sets="cardsStore.sets" v-model:sort="sort" />
        <p class="result-count muted small">{{ visible.length }} of {{ cards.length }} cards</p>
        <section class="card-grid" :class="{ 'picking-cover': picking }">
          <div
            v-for="card in shown" :key="card.id"
            class="cover-pick"
            :class="{ on: pickedIndex(card) >= 0 }"
          >
            <CardTile
              :card="card"
              :counts="counts[card.id]"
              @open="onTile"
            />
            <span v-if="pickedIndex(card) >= 0" class="cover-pick-mark" aria-hidden="true">{{ pickedIndex(card) + 1 }}</span>
          </div>
        </section>
        <div v-if="shown.length < visible.length" class="more">
          <button type="button" class="btn" @click="limit += 60">Show more ({{ visible.length - shown.length }} left)</button>
        </div>
        <p v-if="!visible.length" class="empty">No cards in this group match these filters.</p>
      </template>
    </main>

    <CardModal :card="selected" :editable="isOwner" @close="selected = null" />
    <PageFooter />
  </div>
`;
