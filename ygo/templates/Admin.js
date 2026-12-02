export default /*html*/`
  <div class="admin">
    <MainHeader subtitle="Admin" />

    <main class="page">
      <div v-if="authStore.status === 'checking'" class="empty">
        <div class="spinner"></div>
      </div>

      <div v-else-if="!allowed" class="empty">
        <h2>404</h2>
        <p>That route doesn’t exist.</p>
        <router-link to="/">Back home</router-link>
      </div>

      <template v-else>
        <section class="hero">
          <div>
            <p class="eyebrow">Admin</p>
            <h1>How the app is used</h1>
            <p class="muted">Only you can see this page.</p>
          </div>
        </section>

        <div class="tabs" role="tablist" aria-label="Admin sections">
          <button
            v-for="option in tabs" :key="option.key"
            type="button" role="tab"
            :aria-selected="tab === option.key"
            :class="{ on: tab === option.key }"
            @click="tab = option.key"
          >{{ option.label }}</button>
          <button v-if="tab === 'usage'" type="button" class="btn ghost small refresh" :disabled="statsStatus === 'loading'" @click="loadStats">
            {{ statsStatus === 'loading' ? 'Loading…' : 'Refresh' }}
          </button>
          <button v-else type="button" class="btn ghost small refresh" :disabled="dbStatus === 'loading'" @click="checkDb">
            {{ dbStatus === 'loading' ? 'Checking…' : 'Check now' }}
          </button>
        </div>

        <!-- ================= Users & usage ================= -->
        <template v-if="tab === 'usage'">
          <div v-if="statsStatus === 'loading' && !stats" class="empty">
            <div class="spinner"></div>
            <p>Reading every profile, collection, list and order…</p>
          </div>
          <div v-else-if="statsStatus === 'error'" class="empty" role="alert">
            <p>{{ statsError }}</p>
            <button type="button" class="btn" @click="loadStats">Try again</button>
          </div>

          <template v-else-if="stats">
            <p v-if="stats.errors.orders || stats.errors.carts" class="banner error small" role="alert">
              Orders and carts are missing: {{ stats.errors.orders || stats.errors.carts }}
            </p>

            <h2 class="section-title">Users</h2>
            <div class="summary admin-summary">
              <div class="summary-tile"><span class="summary-value">{{ stats.totals.users }}</span><span class="summary-label">users with data</span></div>
              <div class="summary-tile"><span class="summary-value">{{ stats.totals.withProfile }}</span><span class="summary-label">with a username</span></div>
              <div class="summary-tile"><span class="summary-value">{{ stats.totals.withoutProfile }}</span><span class="summary-label">no username yet</span></div>
              <div class="summary-tile"><span class="summary-value">{{ stats.totals.active7 }}</span><span class="summary-label">active in 7 days</span></div>
              <div class="summary-tile"><span class="summary-value">{{ stats.totals.active30 }}</span><span class="summary-label">active in 30 days</span></div>
            </div>
            <p class="muted small">
              People who signed in but never saved anything don’t show up here:
              see them in <a :href="firebaseUsersUrl" target="_blank" rel="noopener">Firebase → Authentication</a>.
              Loaded {{ ago(stats.loadedAt) }}.
            </p>

            <h2 class="section-title">Cards and market</h2>
            <div class="summary admin-summary">
              <div class="summary-tile">
                <span class="summary-value">{{ stats.totals.collection.copies }}</span>
                <span class="summary-label">cards in collections · {{ stats.totals.collection.unique }} different · {{ stats.totals.collectors }} collectors</span>
              </div>
              <div class="summary-tile">
                <span class="summary-value">{{ stats.totals.sale.copies }}</span>
                <span class="summary-label">copies for sale · {{ stats.totals.sale.listings }} listings · {{ stats.totals.sellers }} sellers · {{ formatPrice(stats.totals.sale.value) }}</span>
              </div>
              <div class="summary-tile">
                <span class="summary-value">{{ stats.totals.wanted.cards }}</span>
                <span class="summary-label">cards wanted · {{ stats.totals.wanted.lists }} lists · {{ stats.totals.wanted.people }} people</span>
              </div>
              <div class="summary-tile">
                <span class="summary-value">{{ stats.totals.matches }}</span>
                <span class="summary-label">wanted cards someone sells</span>
              </div>
              <div v-if="!stats.errors.carts" class="summary-tile">
                <span class="summary-value">{{ stats.totals.carts.open }}</span>
                <span class="summary-label">open carts · {{ stats.totals.carts.copies }} copies · {{ formatPrice(stats.totals.carts.value) }}</span>
              </div>
            </div>

            <template v-if="!stats.errors.orders">
              <h2 class="section-title">Orders <span class="muted small">({{ stats.totals.orders.count }} · {{ stats.totals.orders.byKind.buy }} purchases · {{ stats.totals.orders.byKind.trade }} trades · {{ stats.totals.orders.byKind.mixed }} pay + trade)</span></h2>
              <div class="summary admin-summary">
                <div v-for="status in orderStatuses" :key="status.key" class="summary-tile" :data-status="status.key">
                  <span class="summary-value">{{ status.count }}</span>
                  <span class="summary-label">{{ status.label }} · {{ status.copies }} copies · {{ formatPrice(status.total) }}</span>
                </div>
              </div>
            </template>

            <div class="section-head">
              <h2 class="section-title">People <span class="muted small">({{ users.length }})</span></h2>
              <input v-model="userSearch" type="search" class="table-search" placeholder="Find a user…" aria-label="Find a user" />
            </div>
            <StatTable :columns="userColumns" :rows="users" row-key="uid" sort-by="lastActive" caption="Users" empty="No users match.">
              <template #cell="{ row, column }">
                <template v-if="column.key === 'name'">
                  <router-link v-if="row.username" :to="'/collection/' + row.username" class="user-cell">
                    <strong>{{ userName(row) }}</strong>
                    <span v-if="row.displayName" class="muted small">@{{ row.username }}</span>
                  </router-link>
                  <span v-else class="user-cell">
                    <strong class="muted">{{ userName(row) }}</strong>
                    <code class="small">{{ row.uid }}</code>
                  </span>
                </template>
                <template v-else-if="column.key === 'collection'">
                  {{ row.collection.copies || '' }}<span v-if="row.collection.copies" class="muted small"> ({{ row.collection.unique }})</span>
                </template>
                <template v-else-if="column.key === 'sale'">
                  <router-link v-if="row.sale.copies && row.username" :to="'/sale/' + row.username">{{ row.sale.copies }}</router-link>
                  <span v-else>{{ row.sale.copies || '' }}</span>
                </template>
                <template v-else-if="column.key === 'wanted'">
                  <router-link v-if="row.wanted.cards && row.username" :to="'/wanted/' + row.username">{{ row.wanted.cards }}</router-link>
                  <span v-else>{{ row.wanted.cards || '' }}</span>
                </template>
                <template v-else-if="column.key === 'cart'">{{ row.cart.copies || '' }}</template>
                <template v-else-if="column.key === 'lastActive'">
                  <span :title="row.lastActive ? row.lastActive.toLocaleString('en') : ''">{{ ago(row.lastActive) }}</span>
                </template>
                <template v-else>{{ row[column.key] || '' }}</template>
              </template>
            </StatTable>

            <template v-for="top in tops" :key="top.key">
              <template v-if="top.cards.length">
                <h2 class="section-title">{{ top.title }}</h2>
                <section class="card-grid small-grid">
                  <CardTile
                    v-for="entry in top.cards" :key="entry.card.id"
                    :card="entry.card"
                    :caption="entry.count + ' ' + (entry.count === 1 ? top.one : top.unit)"
                    @open="$router.push({ path: '/market', query: { q: entry.card.code } })"
                  />
                </section>
              </template>
            </template>

            <template v-if="stats.recentOrders.length">
              <h2 class="section-title">Recent orders</h2>
              <div class="stat-table-wrap">
                <table class="stat-table">
                  <thead>
                    <tr><th scope="col">Date</th><th scope="col">Buyer</th><th scope="col">Seller</th><th scope="col">Status</th><th scope="col" class="num">Copies</th><th scope="col" class="num">Total</th></tr>
                  </thead>
                  <tbody>
                    <tr v-for="order in stats.recentOrders" :key="order.id">
                      <td :title="order.createdAt ? order.createdAt.toLocaleString('en') : ''">{{ ago(order.createdAt) }}</td>
                      <td>{{ order.buyerName || '@' + order.buyerUsername }}</td>
                      <td>{{ order.sellerName || '@' + order.sellerUsername }}</td>
                      <td><span class="status-pill" :class="order.status">{{ statusLabel(order.status) }}</span></td>
                      <td class="num">{{ order.copies }}</td>
                      <td class="num">{{ formatPrice(order.total) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </template>
          </template>
        </template>

        <!-- ================= Card data ================= -->
        <template v-else>
          <section class="panel">
            <h2>Card data copy</h2>
            <p class="muted small">
              The app reads the cards from its own copy (<code>ygo/data/db/</code>) and falls back to
              the <a href="https://ygoprodeck.com/api-guide/" target="_blank" rel="noopener">YGOPRODeck API</a> for anything missing (YGOPRODeck asks apps to keep a local copy).
              The copy is refreshed by the GitHub Action “YGO card data sync”.
            </p>

            <p v-if="dbStatus === 'loading' && !db" class="muted">Checking…</p>
            <p v-else-if="dbStatus === 'error'" class="error" role="alert">{{ dbError }}</p>
            <p v-else-if="dbStatus === 'ready' && !db" class="banner">
              No copy yet: the app is using the YGOPRODeck API directly. Run the sync once to create it.
            </p>

            <dl v-if="db" class="stats admin-dates">
              <dt>Data updated</dt><dd>{{ when(db.updatedAt) }}</dd>
              <dt>Last checked</dt><dd>{{ when(db.checkedAt) }}</dd>
            </dl>

            <div class="action-row start">
              <button type="button" class="btn" :disabled="!!waiting" @click="runSync">Run sync on GitHub ↗</button>
              <button v-if="waiting" type="button" class="btn ghost" @click="stopWaiting">Stop waiting</button>
            </div>

            <p v-if="waiting" class="banner small" role="status">
              <span class="spinner inline"></span>
              On GitHub, click <strong>Run workflow</strong>. This page checks every 20 seconds and shows the new data
              once it’s published (usually 2–4 minutes: the sync, then the GitHub Pages deploy).
            </p>
            <p v-else-if="result === 'updated'" class="banner ok" role="status">Data updated: this is the newest copy.</p>
            <p v-else-if="result === 'checked'" class="banner ok" role="status">Checked: YGOPRODeck had no changes since the last sync.</p>
            <p v-else-if="result === 'timeout'" class="banner error" role="status">
              No new data after 15 minutes. Check the run on <a :href="workflowUrl" target="_blank" rel="noopener">GitHub</a>.
            </p>
          </section>

          <template v-if="db">
            <div class="summary admin-summary">
              <div class="summary-tile"><span class="summary-value">{{ db.totals.sources }}</span><span class="summary-label">sets</span></div>
              <div class="summary-tile"><span class="summary-value">{{ db.totals.cards }}</span><span class="summary-label">cards (all printings)</span></div>
              <div class="summary-tile"><span class="summary-value">{{ db.changes.added }}</span><span class="summary-label">cards added in the last sync</span></div>
              <div class="summary-tile"><span class="summary-value">{{ db.changes.priceChanges }}</span><span class="summary-label">price changes in the last sync</span></div>
            </div>

            <section class="panel">
              <h2>Last sync</h2>
              <ul class="change-list">
                <li v-if="newestSources.length"><strong>New:</strong> {{ newestSources.join(', ') }}</li>
                <li v-if="db.changes.removedSources && db.changes.removedSources.length"><strong>No longer listed:</strong> {{ db.changes.removedSources.join(', ') }}</li>
                <li>{{ db.changes.added }} cards added, {{ db.changes.removed }} removed, {{ db.changes.edited || 0 }} edited, {{ db.changes.priceChanges }} price changes</li>
                <li v-if="db.changes.failed.length" class="error"><strong>Failed (kept the previous copy):</strong> {{ db.changes.failed.join(', ') }}</li>
              </ul>
            </section>

            <h2 class="section-title">Sets</h2>
            <StatTable :columns="sourceColumns" :rows="sources" row-key="id" caption="Sets">
              <template #cell="{ row, column, value }">
                <template v-if="column.key === 'id'">
                  <router-link :to="'/manage/' + row.id">{{ value }}</router-link>
                  <span v-if="newestSources.includes(row.id)" class="nav-badge">new</span>
                </template>
                <template v-else>{{ value }}</template>
              </template>
            </StatTable>
          </template>
        </template>
      </template>
    </main>
  </div>
`;
