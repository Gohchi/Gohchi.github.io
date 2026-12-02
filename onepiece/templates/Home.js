export default /*html*/`
  <div class="home">
    <MainHeader />

    <main class="page narrow">
      <section class="hero stacked">
        <p class="eyebrow">ワンピースカードゲーム</p>
        <h1>Collections &amp; card sales</h1>
        <p class="muted">Keep track of your One Piece Card Game collection, share it, and sell the cards you don’t need.</p>
      </section>

      <form class="panel" @submit.prevent="go('sale')">
        <h2>Find a collector</h2>
        <label class="field">
          <span>Username</span>
          <input v-model="search" type="search" placeholder="e.g. mando" autocomplete="off" autocapitalize="none" spellcheck="false" />
        </label>
        <p v-if="searchError" class="error small" role="alert">{{ searchError }}</p>
        <div class="action-row start">
          <button type="submit" class="btn">Cards for sale</button>
          <button type="button" class="btn ghost" @click="go('collection')">Collection</button>
        </div>
      </form>

      <div v-if="authStore.status === 'checking'" class="empty"><div class="spinner"></div></div>

      <section v-else-if="!authStore.uid" class="panel">
        <h2>Your own pages</h2>
        <p>Sign in with Google to manage your collection, list cards for sale and buy from others.</p>
        <button type="button" class="btn" :disabled="authStore.status !== ''" @click="authStore.signIn()">Sign in with Google</button>
      </section>

      <template v-else>
        <section v-if="profileStore.status === 'ready' && !username" class="panel">
          <h2>Choose a username</h2>
          <p>Your public pages need a username, e.g. <code>/sale/mando</code>.</p>
          <router-link to="/profile" class="btn">Set up my profile</router-link>
        </section>

        <section v-else-if="username" class="panel">
          <h2>Your public pages</h2>
          <ul class="link-list">
            <li>
              <router-link :to="'/sale/' + username">Cards for sale</router-link>
              <code>{{ link('sale') }}</code>
              <span class="link-actions">
                <button type="button" class="btn ghost small" @click="copy('sale')">{{ copied === 'sale' ? 'Copied!' : 'Copy link' }}</button>
                <QrShare :url="link('sale')" title="My cards for sale" :filename="'optcg-sale-' + username" />
              </span>
            </li>
            <li>
              <router-link :to="'/collection/' + username">Collection</router-link>
              <code>{{ link('collection') }}</code>
              <span class="link-actions">
                <button type="button" class="btn ghost small" @click="copy('collection')">{{ copied === 'collection' ? 'Copied!' : 'Copy link' }}</button>
                <QrShare :url="link('collection')" title="My collection" :filename="'optcg-collection-' + username" />
              </span>
            </li>
          </ul>
        </section>

        <section class="quick-grid">
          <router-link to="/manage" class="quick">
            <strong>Manage</strong><span class="muted small">Add cards and list them for sale</span>
          </router-link>
          <router-link to="/cart" class="quick">
            <strong>Cart</strong><span class="muted small">{{ cartStore.count ? cartStore.count + ' cards' : 'Empty' }}</span>
          </router-link>
          <router-link to="/orders" class="quick">
            <strong>Orders</strong>
            <span class="muted small">{{ ordersStore.pendingReceived ? ordersStore.pendingReceived + ' new to review' : 'Sales and purchases' }}</span>
          </router-link>
        </section>
      </template>
    </main>

    <footer class="page-footer">
      Card data and images from <a href="https://optcgapi.com/" target="_blank" rel="noopener">OPTCG API</a>.
      One Piece Card Game © Eiichiro Oda / Shueisha, Toei Animation, Bandai.
    </footer>
  </div>
`;
