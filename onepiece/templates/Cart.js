export default /*html*/`
  <div class="cart">
    <MainHeader subtitle="Cart & orders" />

    <main class="page narrow">
      <ShopTabs />
      <section class="hero stacked">
        <p class="eyebrow">Cart</p>
        <h1>My cart</h1>
        <p class="muted">Confirming sends an order or a trade offer to each seller. They accept or decline it, and you arrange the payment, the exchange and the delivery in person.</p>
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
        <ul v-for="gone in goneProblems" :key="gone.uid" class="banner small problems" role="alert">
          <li><strong>{{ gone.name }}</strong>: nothing was sent.</li>
          <li v-for="message in gone.messages" :key="message">{{ message }}</li>
        </ul>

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
                <span class="small" :class="{ 'trade-label': item.mode === 'trade' }">{{ itemLabel(item) }}</span>
              </div>
              <div class="qty-controls">
                <button type="button" class="qty-btn" @click="setQty(group, item, item.q - 1)" :aria-label="'Remove one ' + item.name">−</button>
                <span class="qty-value">{{ item.q }}</span>
                <button type="button" class="qty-btn add" @click="setQty(group, item, item.q + 1)" :aria-label="'Add one ' + item.name">+</button>
              </div>
            </li>
          </ul>

          <div class="trade-box">
            <div class="trade-box-head">
              <div>
                <strong>Offer cards in exchange</strong>
                <span class="muted small">Optional. Pick cards from your collection, with or without cash.</span>
              </div>
              <button type="button" class="btn ghost small" :aria-expanded="picking === group.uid" @click="togglePicker(group)">
                {{ picking === group.uid ? 'Done' : group.give.length ? 'Add more cards' : 'Pick from my collection' }}
              </button>
            </div>

            <ul v-if="group.give.length" class="cart-items give-list">
              <li v-for="item in group.give" :key="item.id" class="cart-item">
                <img :src="imageUrl(item.id)" :alt="item.name" loading="lazy" width="54" height="75" />
                <div class="cart-item-info">
                  <strong>{{ item.name }}</strong>
                  <span class="muted small">{{ item.id }} · {{ item.rarity }}</span>
                  <span class="small">From your collection</span>
                </div>
                <div class="qty-controls">
                  <button type="button" class="qty-btn" @click="setGive(group, item, item.q - 1)" :aria-label="'Offer one less ' + item.name">−</button>
                  <span class="qty-value">{{ item.q }}</span>
                  <button type="button" class="qty-btn add" @click="setGive(group, item, item.q + 1)" :aria-label="'Offer one more ' + item.name">+</button>
                </div>
              </li>
            </ul>

            <TradePicker v-if="picking === group.uid" :seller-uid="group.uid" :seller-name="group.name" />

            <label v-if="group.trading" class="cash-field">
              <span>Cash offered</span>
              <input
                type="number"
                min="0"
                step="0.01"
                inputmode="decimal"
                :value="group.seller.cash ?? ''"
                :placeholder="String(group.totals.total)"
                @change="setCash(group, $event)"
              />
              <span class="muted small">Empty = {{ formatPrice(group.totals.total) }} (the priced cards). 0 = cards only.</span>
            </label>
          </div>

          <footer class="cart-foot">
            <span v-if="group.trading">
              <span class="kind-pill" :data-kind="group.kind">{{ kindLabels[group.kind] }}</span>
              {{ group.give.reduce((n, item) => n + item.q, 0) }} of your cards<template v-if="group.cash > 0"> + <strong>{{ formatPrice(group.cash) }}</strong></template>
            </span>
            <span v-else>
              Subtotal <strong>{{ formatPrice(group.totals.total) }}</strong>
              <span v-if="group.totals.unpriced" class="muted small">+ {{ group.totals.unpriced }} to agree</span>
            </span>
            <button type="button" class="btn" :disabled="!!busy || !!group.problem" @click="confirm([group.uid], group.uid)">
              {{ confirmLabel(group) }}
            </button>
          </footer>
          <p v-if="group.problem" class="muted small cart-problem" role="status">{{ group.problem }}</p>
        </section>

        <section v-if="groups.length > 1" class="panel cart-total">
          <span>
            {{ grand.copies }} cards from {{ groups.length }} sellers · <strong>{{ formatPrice(grand.total) }}</strong>
            <span v-if="grand.unpriced" class="muted small">+ {{ grand.unpriced }} to agree</span>
            <span v-if="grand.give" class="muted small">· you offer {{ grand.give }} cards</span>
          </span>
          <button type="button" class="btn" :disabled="!!busy || blocked" @click="confirm(undefined, 'all')">
            {{ busy === 'all' ? 'Sending…' : 'Send all' }}
          </button>
        </section>
      </template>
    </main>
  </div>
`;
