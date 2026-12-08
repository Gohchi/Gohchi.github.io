export default /*html*/`
  <div class="home">
    <MainHeader />

    <main class="page narrow">
      <section class="hero stacked">
        <p class="eyebrow">ワンピースカードゲーム</p>
        <h1>Collections &amp; card sales</h1>
        <p class="muted">Keep track of your One Piece Card Game collection, share it, and sell the cards you don’t need.</p>
      </section>

      <form class="panel" role="search" @submit.prevent="findCard">
        <h2>Find a card</h2>
        <p class="muted small">See who is selling it in the Market.</p>
        <div class="inline-search">
          <input v-model="cardSearch" type="search" placeholder="Name or number, e.g. Zoro or OP01-025" aria-label="Card name or number" autocomplete="off" />
          <button type="submit" class="btn">Search</button>
        </div>
      </form>

      <router-link v-if="matches" to="/market?view=matches" class="panel match-banner">
        <strong>{{ matches }} {{ matches === 1 ? 'card' : 'cards' }} you’re looking for {{ matches === 1 ? 'is' : 'are' }} for sale</strong>
        <span class="small">See who sells {{ matches === 1 ? 'it' : 'them' }} →</span>
      </router-link>

      <form class="panel" @submit.prevent="go('profile')">
        <h2>Find a collector</h2>
        <p class="muted small">Their profile shows their collection, cards for sale & trade, wanted lists and friends.</p>
        <label class="field">
          <span>Username</span>
          <input v-model="search" type="search" placeholder="e.g. mando" autocomplete="off" autocapitalize="none" spellcheck="false" />
        </label>
        <p v-if="searchError" class="error small" role="alert">{{ searchError }}</p>
        <div class="action-row start">
          <button type="submit" class="btn">Open profile</button>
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
              <router-link :to="'/profile/' + username">Public profile</router-link>
              <code>{{ link('profile') }}</code>
              <span class="link-actions">
                <button type="button" class="btn ghost small" @click="copy('profile')">{{ copied === 'profile' ? 'Copied!' : 'Copy link' }}</button>
                <QrShare :url="link('profile')" title="My profile" :filename="'optcg-profile-' + username" />
              </span>
            </li>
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
            <li>
              <router-link :to="'/wanted/' + username">Wanted</router-link>
              <code>{{ link('wanted') }}</code>
              <span class="link-actions">
                <button type="button" class="btn ghost small" @click="copy('wanted')">{{ copied === 'wanted' ? 'Copied!' : 'Copy link' }}</button>
                <QrShare :url="link('wanted')" title="Cards I’m looking for" :filename="'optcg-wanted-' + username" />
              </span>
            </li>
          </ul>
        </section>

        <section class="quick-grid">
          <router-link to="/manage" class="quick">
            <strong>➕ Add cards</strong><span class="muted small">Browse the sets in your collection</span>
          </router-link>
          <router-link v-if="username" :to="'/wanted/' + username" class="quick">
            <strong>Wanted</strong><span class="muted small">{{ wantedCount ? wantedCount + ' cards on your lists' : 'Make a list of cards you want' }}</span>
          </router-link>
          <router-link to="/market" class="quick">
            <strong>Market</strong><span class="muted small">Every card for sale</span>
          </router-link>
          <router-link to="/cart" class="quick">
            <strong>Cart</strong><span class="muted small">{{ cartStore.count ? cartStore.count + ' cards' : 'Empty' }}</span>
          </router-link>
          <router-link to="/orders" class="quick">
            <strong>Orders</strong>
            <span class="muted small">{{ ordersStore.pendingReceived ? ordersStore.pendingReceived + ' new to review' : 'Sales and purchases' }}</span>
          </router-link>
          <router-link v-if="authStore.isAdmin" to="/admin" class="quick">
            <strong>Admin</strong><span class="muted small">Users, usage and card data</span>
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
