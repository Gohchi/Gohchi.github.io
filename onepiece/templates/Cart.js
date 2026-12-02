export default /*html*/`
  <div class="cart">
    <MainHeader subtitle="Cart" />

    <main class="page narrow">
      <section class="hero stacked">
        <p class="eyebrow">Cart</p>
        <h1>My cart</h1>
        <p class="muted">Confirming sends an order to each seller. You arrange the payment and the delivery with them in person.</p>
      </section>

      <div v-if="authStore.status === 'checking'" class="empty"><div class="spinner"></div></div>

      <div v-else-if="!authStore.uid" class="empty">
        <h2>Sign in to use the cart</h2>
        <button type="button" class="btn" :disabled="authStore.status !== ''" @click="authStore.signIn()">Sign in with Google</button>
      </div>

      <template v-else>
        <p v-if="placed.length" class="banner ok" role="status">
          Order sent to {{ placed.join(', ') }}. Follow it in <router-link to="/orders">Orders</router-link>.
        </p>
        <p v-if="error" class="banner error" role="alert">{{ error }}</p>

        <div v-if="!groups.length && cartStore.status !== 'loading'" class="empty">
          <p>Your cart is empty.</p>
          <router-link to="/" class="btn ghost">Find a seller</router-link>
        </div>

        <section v-for="group in groups" :key="group.uid" class="panel cart-group">
          <header class="cart-head">
            <div>
              <span class="muted small">Seller</span>
              <h2><router-link :to="'/sale/' + group.seller.username">{{ group.name }}</router-link></h2>
            </div>
            <button type="button" class="btn ghost small" @click="cartStore.removeSeller(group.uid)">Remove all</button>
          </header>

          <ul v-if="problems[group.uid]" class="banner small problems" role="alert">
            <li v-for="message in problems[group.uid]" :key="message">{{ message }}</li>
            <li><strong>Check the cart and confirm again.</strong></li>
          </ul>

          <ul class="cart-items">
            <li v-for="item in group.items" :key="item.id" class="cart-item">
              <img :src="imageUrl(item.id)" :alt="item.name" loading="lazy" width="54" height="75" />
              <div class="cart-item-info">
                <strong>{{ item.name }}</strong>
                <span class="muted small">{{ item.id }} · {{ item.rarity }}</span>
                <span class="small">{{ item.price != null ? formatPrice(item.price) + ' each' : 'Price to agree' }}</span>
              </div>
              <div class="qty-controls">
                <button type="button" class="qty-btn" @click="setQty(group, item, item.q - 1)" :aria-label="'Remove one ' + item.name">−</button>
                <span class="qty-value">{{ item.q }}</span>
                <button type="button" class="qty-btn add" @click="setQty(group, item, item.q + 1)" :aria-label="'Add one ' + item.name">+</button>
              </div>
            </li>
          </ul>

          <footer class="cart-foot">
            <span>
              Subtotal <strong>{{ formatPrice(group.totals.total) }}</strong>
              <span v-if="group.totals.unpriced" class="muted small">+ {{ group.totals.unpriced }} to agree</span>
            </span>
            <button type="button" class="btn" :disabled="!!busy" @click="confirm([group.uid], group.uid)">
              {{ busy === group.uid ? 'Sending…' : 'Confirm order' }}
            </button>
          </footer>
        </section>

        <section v-if="groups.length > 1" class="panel cart-total">
          <span>
            {{ grand.copies }} cards from {{ groups.length }} sellers · <strong>{{ formatPrice(grand.total) }}</strong>
            <span v-if="grand.unpriced" class="muted small">+ {{ grand.unpriced }} to agree</span>
          </span>
          <button type="button" class="btn" :disabled="!!busy" @click="confirm(undefined, 'all')">
            {{ busy === 'all' ? 'Sending…' : 'Confirm all orders' }}
          </button>
        </section>
      </template>
    </main>
  </div>
`;
