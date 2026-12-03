export default /*html*/`
  <AppHeader :title="collection?.name" />

  <div v-if="!collection" class="page">
    <div v-if="collectionsStore.status === 'loading'" class="empty"><div class="spinner"></div></div>
    <div v-else class="empty">
      <h2>Collection not found</h2>
      <router-link to="/" class="button">See all collections</router-link>
    </div>
  </div>

  <template v-else>
    <section
      class="hero"
      :style="{ '--accent': collection.color, backgroundImage: collection.image ? 'url(' + collection.image + ')' : null }"
    >
      <div class="hero-content">
        <p v-if="metaLine" class="eyebrow">{{ metaLine }}</p>
        <h1>{{ collection.name }}</h1>
        <p v-if="collection.description" class="hero-description">{{ collection.description }}</p>
        <ProgressBar :have="stats.have" :total="stats.total" />
        <div class="hero-actions">
          <a v-if="collection.url" :href="collection.url" target="_blank" rel="noopener" class="button button-ghost">About this collection ↗</a>
          <button v-if="stats.want" type="button" class="button button-ghost" @click="copyWantList">
            {{ copied ? 'Copied ✓' : 'Copy want list' }}
          </button>
          <button v-if="editable" type="button" class="button button-ghost" @click="editingCollection = true">Edit details</button>
        </div>
      </div>
    </section>

    <main class="page">
      <StatusBanner />

      <div class="toolbar">
        <div class="chips" role="tablist" aria-label="Filter">
          <button
            v-for="f in filters"
            :key="f.key"
            type="button"
            role="tab"
            class="chip-button"
            :class="{ active: filter === f.key }"
            :aria-selected="filter === f.key"
            :title="f.title"
            @click="filter = f.key"
          >{{ f.label }} <span class="count">{{ f.count }}</span></button>
        </div>

        <input v-model="query" type="search" class="search" placeholder="Search title, author, year…" aria-label="Search">

        <label class="sort">
          <span class="muted">Sort</span>
          <select v-model="sort">
            <option v-for="(label, key) in SORTS" :key="key" :value="key">{{ label }}</option>
          </select>
        </label>

        <button v-if="editable" type="button" class="button" @click="add">+ Add book</button>
      </div>

      <ul v-if="visible.length" class="book-grid">
        <li v-for="item in visible" :key="item.id" class="book-card" :class="'status-' + item.status">
          <button type="button" class="book-open" @click="open(item)" :aria-label="item.title + ', ' + STATUSES[item.status].label">
            <BookCover :item="item" :color="collection.color" />
            <span class="book-title">{{ item.title }}</span>
            <span class="book-meta">{{ [item.author, item.year].filter(Boolean).join(' · ') }}</span>
          </button>
          <button
            v-if="editable"
            type="button"
            class="status-badge status-toggle"
            :title="STATUSES[item.status].long + ' · click: ' + STATUSES[nextStatus(item.status)].label"
            :disabled="collectionsStore.saving"
            @click="toggle(item)"
          >{{ STATUSES[item.status].icon }}</button>
          <span v-else-if="item.status !== 'none'" class="status-badge" :title="STATUSES[item.status].long">{{ STATUSES[item.status].icon }}</span>
        </li>
      </ul>

      <div v-else class="empty">
        <p v-if="query">Nothing matches “{{ query }}”.</p>
        <p v-else-if="collection.items.length">No books here with this filter.</p>
        <p v-else>This collection is empty.</p>
        <button v-if="query || filter !== 'all'" type="button" class="button button-ghost" @click="query = ''; filter = 'all'">Show all</button>
      </div>
    </main>

    <BookModal
      :item="current"
      :collection="collection"
      :editable="editable"
      :saving="collectionsStore.saving"
      :position="position"
      :has-prev="navIndex > 0"
      :has-next="navIndex >= 0 && navIndex < navList.length - 1"
      @close="close"
      @prev="step(-1)"
      @next="step(1)"
      @save="saveItem"
      @remove="removeItem"
      @status="setStatus"
    />

    <ModalShell :open="editingCollection" label="Edit collection" @close="editingCollection = false">
      <CollectionForm
        v-if="editingCollection"
        :collection="collection"
        :saving="collectionsStore.saving"
        @save="saveCollection"
        @cancel="editingCollection = false"
        @remove="removeCollection"
      />
    </ModalShell>
  </template>

  <PageFooter />
`;
