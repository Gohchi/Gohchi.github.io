import SaleForm from 'components/SaleForm.js';
import OfferList from 'components/OfferList.js';
import WantedBox from 'components/WantedBox.js';
import { authStore, saleStore, marketStore } from 'store';
import { getSourceCards } from 'data/ygo-api.js';
import {
  fromApi, formatPrice, qtyLevel, frameClass, isMonster, isXyz, isLink, cardBack, largeImageUrl,
} from 'data/cards.js';
import { conditionLabel, sortedGroups, modeLabel } from 'data/sale.js';

const LINK_ARROWS = {
  'Top-Left': '↖', Top: '↑', 'Top-Right': '↗', Left: '←', Right: '→', 'Bottom-Left': '↙', Bottom: '↓', 'Bottom-Right': '↘',
};

// Big image + the card drawn the Yu-Gi-Oh! way (frame color, attribute, stars, ATK/DEF).
// The collection doc only keeps a few fields, so the full card (text, ATK…) is looked up
// in its set (cached).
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
    frame() {
      return frameClass(this.details.frameType);
    },
    monster() {
      return isMonster(this.details);
    },
    xyz() {
      return isXyz(this.details);
    },
    link() {
      return isLink(this.details);
    },
    // attribute sprite: dark, light… (spell / trap for those cards)
    attributeKey() {
      const d = this.details;
      if (d.attribute) return String(d.attribute).toLowerCase();
      if (/spell/i.test(d.frameType)) return 'spell';
      if (/trap/i.test(d.frameType)) return 'trap';
      return '';
    },
    stars() {
      const level = Number(this.details.level) || 0;
      return this.monster && !this.link ? Math.min(13, level) : 0;
    },
    // "[Dragon / Effect]"
    typeLine() {
      const d = this.details;
      if (!this.monster || !d.race) return '';
      const kind = String(d.type || '').replace(/\s*Monster$/i, '').trim().replace(/\s+/g, ' / ');
      return `[${[d.race, kind].filter(Boolean).join(' / ')}]`;
    },
    // "Quick-Play Spell Card"
    spellTrapLine() {
      const d = this.details;
      if (this.monster || !d.frameType) return '';
      const kind = /trap/i.test(d.frameType) ? 'Trap' : /spell/i.test(d.frameType) ? 'Spell' : 'Skill';
      return `${d.race && d.race !== 'Normal' ? d.race + ' ' : ''}${kind} Card`;
    },
    arrows() {
      return (this.details.linkmarkers || []).map(name => LINK_ARROWS[name] || '').join(' ');
    },
    normalLore() {
      return this.details.frameType === 'normal';
    },
    largeImage() {
      return this.details.imageLarge || largeImageUrl(this.details.id);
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
          const match = list.find(item => item.id === card.id);
          if (match && this.card?.id === card.id) {
            this.full = fromApi(match, { id: card.setId, name: card.setName });
          }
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
    cardBack,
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
        <a class="modal-image-link" :href="largeImage" target="_blank" rel="noopener" title="Open the image">
          <img class="modal-image" :src="largeImage" :alt="details.name" @error="cardBack" />
        </a>
        <div class="modal-body">
          <p class="eyebrow">{{ details.setId }} · {{ details.setName }}</p>

          <div class="ygo-card" :class="'card-type--' + frame">
            <div class="ygo-box ygo-title card-background-by-type">
              <h2>{{ details.name }}</h2>
              <span v-if="attributeKey" class="attribute-icon" :class="'attribute--' + attributeKey" :title="details.attribute || attributeKey"></span>
            </div>
            <div class="ygo-box ygo-line">
              <span v-if="stars" class="stars" :title="(xyz ? 'Rank ' : 'Level ') + details.level">
                <span v-for="n in stars" :key="n" class="star" :class="xyz ? 'star--rank' : 'star--level'"></span>
                <span class="star-value">{{ details.level }}</span>
              </span>
              <span v-else-if="link" class="link-arrows" title="Link Arrows">{{ arrows }}</span>
              <span v-if="spellTrapLine" class="spell-trap-line">[{{ spellTrapLine }}]</span>
              <span v-if="details.scale != null" class="pendulum-scale" title="Pendulum Scale">◆ {{ details.scale }}</span>
              <span v-if="monster && details.atk != null" class="atk-def">
                ATK/{{ details.atk }}
                <template v-if="link"> LINK-{{ details.linkval }}</template>
                <template v-else-if="details.def != null"> DEF/{{ details.def }}</template>
              </span>
            </div>
            <div class="ygo-box ygo-text">
              <p v-if="typeLine" class="type-line">{{ typeLine }}</p>
              <p v-if="details.text" class="card-text" :class="{ lore: normalLore }">{{ details.text }}</p>
              <p v-else-if="loadingDetails" class="muted small">Loading card text…</p>
            </div>
          </div>

          <p class="modal-tags">
            <span class="tag">{{ details.code }}</span>
            <span class="tag rarity" :data-rarity="details.rarityCode">{{ details.rarity || details.rarityCode }}</span>
            <span v-if="details.archetype" class="tag">{{ details.archetype }}</span>
            <span v-if="details.price != null" class="tag">Market {{ formatPrice(details.price) }}</span>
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

          <div class="modal-qty">
            <template v-if="editable">
              <button type="button" class="qty-btn" :disabled="!qty" @click="$emit('change', details, qty - 1)" aria-label="Remove one">−</button>
              <span class="qty-value big" :data-qty="qtyLevel(qty)">{{ qty }}</span>
              <button type="button" class="qty-btn add" @click="$emit('change', details, qty + 1)" aria-label="Add one">+</button>
              <span class="muted small">in collection</span>
            </template>
            <span v-else-if="qty" class="owned-pill" :data-qty="qtyLevel(qty)">Owned ×{{ qty }}</span>
          </div>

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
