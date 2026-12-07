export default /*html*/`
  <div class="orders">
    <MainHeader subtitle="Cart & orders" />

    <main class="page narrow">
      <ShopTabs />
      <section class="hero stacked">
        <p class="eyebrow">Orders</p>
        <h1>Orders</h1>
        <p class="muted">Payment and delivery happen in person. Here you keep track of what was asked and what was delivered.</p>
        <p v-if="authStore.uid" class="notify-setting small">
          <span class="live-dot" :class="{ off: ordersStore.status === 'error' }" aria-hidden="true"></span>
          {{ ordersStore.status === 'error' ? 'Not updating: press Refresh.' : 'Updates live while the app is open.' }}
          <button v-if="notifyStore.permission === 'default'" type="button" class="btn ghost small" @click="notifyStore.askPermission()">🔔 Notify me in the background</button>
          <span v-else-if="notifyStore.permission === 'granted'" class="muted">🔔 Background notifications on.</span>
          <span v-else-if="notifyStore.permission === 'denied'" class="muted">Notifications are blocked for this site in your browser settings.</span>
        </p>
      </section>

      <div v-if="authStore.status === 'checking'" class="empty"><div class="spinner"></div></div>

      <div v-else-if="!authStore.uid" class="empty">
        <h2>Sign in to see your orders</h2>
        <button type="button" class="btn" :disabled="authStore.status !== ''" @click="authStore.signIn()">Sign in with Google</button>
      </div>

      <template v-else>
        <div class="tabs" role="tablist">
          <button type="button" role="tab" :aria-selected="tab === 'received'" :class="{ on: tab === 'received' }" @click="tab = 'received'">
            Received <span v-if="ordersStore.pendingReceived" class="nav-badge alert">{{ ordersStore.pendingReceived }}</span>
          </button>
          <button type="button" role="tab" :aria-selected="tab === 'placed'" :class="{ on: tab === 'placed' }" @click="tab = 'placed'">
            My purchases
          </button>
          <button type="button" class="btn ghost small refresh" :disabled="ordersStore.status === 'loading'" @click="ordersStore.load()">
            {{ ordersStore.status === 'loading' ? 'Loading…' : 'Refresh' }}
          </button>
        </div>

        <p v-if="ordersStore.error" class="banner error" role="alert">{{ ordersStore.error }}</p>
        <p v-if="error" class="banner error" role="alert">{{ error }}</p>

        <div v-if="ordersStore.status === 'loading' && !list.length" class="empty"><div class="spinner"></div></div>

        <div v-else-if="!list.length" class="empty">
          <p v-if="tab === 'received'">No open orders. When someone confirms a cart with your cards, it shows up here.</p>
          <p v-else>You have no open orders.</p>
        </div>

        <section class="order-list">
          <OrderCard
            v-for="order in list" :key="order.id"
            :order="order"
            :role="tab === 'received' ? 'seller' : 'buyer'"
            :busy="busy === order.id"
            :is-new="tab === 'received' && !!ordersStore.fresh[order.id]"
            @action="act(order, $event)"
          />
        </section>

        <p v-if="hiddenCount" class="more">
          <button type="button" class="btn ghost small" @click="showClosed = !showClosed">
            {{ showClosed ? 'Hide' : 'Show' }} {{ hiddenCount }} closed {{ hiddenCount === 1 ? 'order' : 'orders' }}
          </button>
        </p>
      </template>
    </main>
  </div>
`;
