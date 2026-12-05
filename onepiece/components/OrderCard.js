import { statusLabel, nextActions, ACTION_LABELS, STATUSES, orderKind } from 'data/orders.js';
import { KIND_LABELS } from 'data/cart.js';
import { formatPrice, imageUrl } from 'data/cards.js';

// One order or trade offer. role: 'seller' (received) or 'buyer' (my purchases / offers).
export default {
  props: {
    order: { type: Object, required: true },
    role: { type: String, required: true },
    busy: Boolean,
    isNew: Boolean, // arrived while the app was open
  },
  emits: ['action'],
  computed: {
    other() {
      const o = this.order;
      const party = this.role === 'seller'
        ? { name: o.buyerName, username: o.buyerUsername, label: 'Buyer' }
        : { name: o.sellerName, username: o.sellerUsername, label: 'Seller' };
      party.display = party.name || (party.username ? '@' + party.username : 'Unknown');
      return party;
    },
    actions() {
      return nextActions(this.order, this.role).map(status => ({ status, label: ACTION_LABELS[status] }));
    },
    date() {
      const date = this.order.createdAt;
      return date ? date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'just now';
    },
    hint() {
      return STATUSES[this.order.status]?.hint || '';
    },
    kind() {
      return orderKind(this.order);
    },
    kindLabel() {
      return KIND_LABELS[this.kind];
    },
    giveTitle() {
      return this.role === 'seller' ? 'They offer in exchange' : 'You offer in exchange';
    },
    itemsTitle() {
      if (this.kind === 'buy') return '';
      return this.role === 'seller' ? 'Your cards' : 'Their cards';
    },
  },
  methods: {
    formatPrice,
    imageUrl,
    statusLabel,
    confirmAction(status) {
      if (status === 'cancelled' && !confirm('Cancel this order?')) return;
      if (status === 'completed' && this.role === 'seller'
        && !confirm('Mark as delivered? The sold copies will be removed from your sale list.')) return;
      this.$emit('action', status);
    },
  },
  template: /*html*/`
    <article class="order-card" :class="['status-' + order.status, { 'is-new': isNew }]">
      <header class="order-head">
        <div>
          <p class="order-party">
            <span class="muted small">{{ other.label }}</span>
            <strong>{{ other.display }}</strong>
            <router-link v-if="other.username && role === 'buyer'" :to="'/sale/' + other.username" class="small">{{ other.name ? '@' + other.username : 'see their cards' }}</router-link>
            <span v-else-if="other.username && other.name" class="muted small">@{{ other.username }}</span>
            <router-link v-if="other.username" :to="'/chats/' + other.username" class="small">💬 Message</router-link>
          </p>
          <p class="muted small">{{ date }}</p>
        </div>
        <div class="order-pills">
          <span v-if="isNew" class="new-pill">New</span>
          <span v-if="kind !== 'buy'" class="kind-pill" :data-kind="kind">{{ kindLabel }}</span>
          <span class="status-pill" :class="order.status" :title="hint">{{ statusLabel(order.status) }}</span>
        </div>
      </header>

      <p v-if="itemsTitle" class="order-section-title small">{{ itemsTitle }}</p>
      <ul class="order-items">
        <li v-for="item in order.items" :key="item.id">
          <img :src="imageUrl(item.id)" alt="" loading="lazy" width="36" height="50" />
          <span class="order-item-name">{{ item.name }} <span class="muted small">{{ item.id }}</span></span>
          <span class="order-item-qty">×{{ item.q }}</span>
          <span class="order-item-price">
            <template v-if="item.mode === 'trade'">trade</template>
            <template v-else>{{ item.price != null ? formatPrice(item.price * item.q) : 'to agree' }}</template>
          </span>
        </li>
      </ul>

      <template v-if="kind !== 'buy'">
        <p class="order-section-title small">{{ giveTitle }}</p>
        <ul class="order-items give-list">
          <li v-for="item in order.give" :key="item.id">
            <img :src="imageUrl(item.id)" alt="" loading="lazy" width="36" height="50" />
            <span class="order-item-name">{{ item.name }} <span class="muted small">{{ item.id }}</span></span>
            <span class="order-item-qty">×{{ item.q }}</span>
            <span class="order-item-price"></span>
          </li>
          <li v-if="order.cash > 0" class="order-cash">
            <span class="order-item-name">+ cash</span>
            <span class="order-item-price">{{ formatPrice(order.cash) }}</span>
          </li>
        </ul>
      </template>

      <footer class="order-foot">
        <span v-if="kind !== 'buy'" class="order-total">
          {{ order.give.reduce((n, item) => n + item.q, 0) }} cards<template v-if="order.cash > 0"> + <strong>{{ formatPrice(order.cash) }}</strong></template>
          for {{ order.copies }} {{ order.copies === 1 ? 'card' : 'cards' }}
        </span>
        <span v-else class="order-total">
          Total <strong>{{ formatPrice(order.total) }}</strong>
          <span v-if="order.unpriced" class="muted small">+ {{ order.unpriced }} to agree</span>
        </span>
        <div v-if="actions.length" class="order-actions">
          <button
            v-for="action in actions" :key="action.status"
            type="button"
            class="btn small"
            :class="{ ghost: action.status === 'cancelled' }"
            :disabled="busy"
            @click="confirmAction(action.status)"
          >{{ action.label }}</button>
        </div>
      </footer>
    </article>
  `,
};
