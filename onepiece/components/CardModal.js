import SaleForm from 'components/SaleForm.js';
import OfferList from 'components/OfferList.js';
import WantedBox from 'components/WantedBox.js';
import { authStore, saleStore, marketStore } from 'store';
import { getSourceCards } from 'data/optcg-api.js';
import { fromApi, colorList, COLOR_HEX, formatPrice, qtyLevel } from 'data/cards.js';
import { conditionLabel, sortedGroups, modeLabel } from 'data/sale.js';

// Big image + details. The collection doc only keeps a few fields, so the full card
// (text, cost, power…) is looked up in its set from the API (cached).
//  - editable: it's my card -> collection −/+ and the sale form
//  - saleItem: the listing shown to visitors (price, condition, copies)
//  - canBuy: someone else's listing -> "Add to cart"
//  - offers: Market mode -> every seller of the card
// Signed-in users also get the "Looking for" box, and sellers see who is looking for it.
export default {
  components: { SaleForm, OfferList, WantedBox },
  props: {
    card: Object, // null = closed
    qty: { type: Number, default: 0 },
    editable: Boolean,
    saleItem: Object,
    canBuy: Boolean,
    cartQty: { type: Number, default: 0 },
    offers: Array,
    inGroups: { type: String, default: '' }, // collection groups: "Zoro deck ×2 · No group ×2"
  },
  emits: ['close', 'change', 'add-to-cart'],
  data() {
    return { authStore, saleStore, marketStore, full: null, loadingDetails: false };
  },
  computed: {
    saleGroups() {
      return sortedGroups(this.saleStore.data);
    },
    // other collectors looking for this card (from the Market)
    demand() {
      return this.card ? this.marketStore.demandFromOthers(this.card.id) : [];
    },
    demandNames() {
      const names = this.demand.slice(0, 5).map(person => person.displayName || '@' + person.username);
      const more = this.demand.length - names.length;
      return names.join(', ') + (more > 0 ? ` and ${more} more` : '');
    },
    details() {
      return { ...this.card, ...(this.full || {}) };
    },
    colors() {
      return colorList(this.details.color).map(name => ({ name, hex: COLOR_HEX[name] }));
    },
    stats() {
      const d = this.details;
      return [
        ['Type', d.type],
        ['Cost', d.cost],
        ['Life', d.life],
        ['Power', d.power],
        ['Counter', d.counter],
        ['Attribute', d.attribute],
        ['Market', d.price != null ? formatPrice(d.price) : null],
      ].filter(([, value]) => value != null && value !== '');
    },
    myListing() {
      return this.card && this.editable ? this.saleStore.item(this.card.id) : null;
    },
    canAddMore() {
      return this.saleItem && this.cartQty < this.saleItem.q;
    },
  },
  watch: {
    card: {
      immediate: true,
      async handler(card) {
        this.full = null;
        if (!card) return;
        document.addEventListener('keydown', this.onKey);
        if (card.text != null || !card.setId) return;
        this.loadingDetails = true;
        try {
          const list = await getSourceCards(card.setId);
          const match = list.find(item => (item.card_image_id || item.card_set_id) === card.id);
          if (match && this.card?.id === card.id) this.full = fromApi(match);
        } catch {
          // offline: show what the doc has
        } finally {
          this.loadingDetails = false;
        }
      },
    },
  },
  unmounted() {
    document.removeEventListener('keydown', this.onKey);
  },
  methods: {
    qtyLevel,
    formatPrice,
    conditionLabel,
    modeLabel,
    close() {
      document.removeEventListener('keydown', this.onKey);
      this.$emit('close');
    },
    onKey(event) {
      if (event.key === 'Escape') this.close();
    },
    list({ newGroup, ...values }) {
      const group = values.group === 'new' ? this.saleStore.addGroup(newGroup) : values.group;
      this.saleStore.list(this.details, { ...values, group });
    },
    unlist() {
      this.saleStore.unlist(this.details.id);
    },
  },
  template: /*html*/`
    <div v-if="card" class="modal-backdrop" @click.self="close">
      <div class="modal" role="dialog" aria-modal="true" :aria-label="details.name">
        <button type="button" class="modal-close" @click="close" aria-label="Close">✕</button>
        <!-- picture + properties; the rest (prices, text, actions) on the right -->
        <aside class="modal-side">
          <img class="modal-image" :src="details.image" :alt="details.name" />
          <dl v-if="stats.length" class="stats">
            <template v-for="[label, value] in stats" :key="label">
              <dt>{{ label }}</dt><dd>{{ value }}</dd>
            </template>
          </dl>
          <p v-if="details.subTypes" class="subtypes">{{ details.subTypes }}</p>
        </aside>
        <div class="modal-body">
          <p class="eyebrow">{{ details.setId }} · {{ details.setName }}</p>
          <h2>{{ details.name }}</h2>
          <p class="modal-tags">
            <span class="tag">{{ details.id }}</span>
            <span class="tag rarity" :data-rarity="details.rarity">{{ details.rarity }}</span>
            <span v-for="color in colors" :key="color.name" class="tag color" :style="{ '--chip': color.hex }">{{ color.name }}</span>
          </p>

          <div v-if="saleItem && !editable" class="sale-box">
            <span class="sale-price">
              <template v-if="saleItem.mode === 'trade'">Trade only</template>
              <template v-else>{{ saleItem.price != null ? formatPrice(saleItem.price) : 'Price to agree' }}</template>
            </span>
            <span v-if="saleItem.mode === 'both'" class="mode-pill">or trade</span>
            <span class="sale-info">{{ conditionLabel(saleItem.cond) }} · {{ saleItem.q }} available</span>
            <p v-if="saleItem.note" class="sale-note">{{ saleItem.note }}</p>
            <div v-if="canBuy" class="buy-row">
              <button v-if="!authStore.uid" type="button" class="btn small" @click="authStore.signIn()">Sign in to {{ saleItem.mode === 'trade' ? 'trade' : 'buy' }}</button>
              <template v-else>
                <button type="button" class="btn small" :disabled="!canAddMore" @click="$emit('add-to-cart', details, 1)">
                  {{ !canAddMore ? 'All copies in your cart' : saleItem.mode === 'trade' ? 'Add to trade offer' : 'Add to cart' }}
                </button>
                <router-link v-if="cartQty" to="/cart" class="small">{{ cartQty }} in your cart →</router-link>
              </template>
            </div>
          </div>

          <section v-if="offers" class="offers-box">
            <p class="offers-title"><strong>{{ offers.length }} {{ offers.length === 1 ? 'seller' : 'sellers' }}</strong></p>
            <OfferList v-if="offers.length" :card="details" :offers="offers" />
            <p v-else class="muted small">Nobody is selling it right now.</p>
          </section>

          <p v-if="demand.length" class="demand-note" :title="demandNames">
            ♥ {{ demand.length }} {{ demand.length === 1 ? 'collector is' : 'collectors are' }} looking for this:
            <span class="muted">{{ demandNames }}</span>
          </p>

          <p v-if="details.text" class="card-text">{{ details.text }}</p>
          <p v-else-if="loadingDetails" class="muted small">Loading card text…</p>

          <div class="modal-qty">
            <template v-if="editable">
              <button type="button" class="qty-btn" :disabled="!qty" @click="$emit('change', details, qty - 1)" aria-label="Remove one">−</button>
              <span class="qty-value big" :data-qty="qtyLevel(qty)">{{ qty }}</span>
              <button type="button" class="qty-btn add" @click="$emit('change', details, qty + 1)" aria-label="Add one">+</button>
              <span class="muted small">in collection</span>
            </template>
            <span v-else-if="qty" class="owned-pill" :data-qty="qtyLevel(qty)">Owned ×{{ qty }}</span>
          </div>
          <p v-if="inGroups && qty" class="muted small modal-groups">In: {{ inGroups }}</p>

          <SaleForm
            v-if="editable"
            :item="myListing"
            :owned="qty"
            :market="details.price"
            :groups="saleGroups"
            :busy="loadingDetails"
            @save="list"
            @remove="unlist"
          />

          <WantedBox :card="details" :busy="loadingDetails" />
        </div>
      </div>
    </div>
  `,
};
