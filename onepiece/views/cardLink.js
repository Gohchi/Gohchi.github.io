// Mixin for the public pages: the card dialog follows the URL (#/sale/mando/OP01-001), so it
// can be shared. Opening a card adds it to the URL (browser Back closes it); a related card
// opened inside the dialog replaces it. The page gives `cardPool` (the cards it knows); a card
// that isn't there (unlisted since, or a related card) is looked up in the full catalog.

import { loadAllCards } from 'data/related.js';
import { cardPath, appLink } from 'data/cardLink.js';

export default {
  props: {
    cardId: String, // the open card, from the URL
  },
  data() {
    return {
      rootId: null, // the card the page opened (the dialog's base card)
      shownId: null, // the card the dialog shows (can be a related card)
      catalogCard: null, // fallback when rootId isn't in cardPool
      pushed: false, // the open card was pushed by openCard: closing goes back in history
    };
  },
  computed: {
    // the current URL without the card
    cardBase() {
      const path = this.$route.path;
      return this.cardId ? path.slice(0, path.lastIndexOf('/')) || '/' : path;
    },
    selected() {
      if (!this.rootId || this.pageStatus !== 'ready') return null;
      return this.cardPool.find(card => card.id === this.rootId)
        || (this.catalogCard?.id === this.rootId ? this.catalogCard : null);
    },
    // not on the page: look it up in the catalog
    missingCardId() {
      if (!this.rootId || this.pageStatus !== 'ready') return null;
      return this.cardPool.some(card => card.id === this.rootId) ? null : this.rootId;
    },
    cardShareLink() {
      return this.shownId ? appLink(cardPath(this.cardBase, this.shownId)) : '';
    },
  },
  watch: {
    cardId: {
      immediate: true,
      handler(id) {
        if (!id) {
          this.pushed = false;
          this.rootId = null;
          this.shownId = null;
          return;
        }
        if (id === this.shownId) return; // changed from inside the dialog (related card / ← Back)
        this.rootId = id;
        this.shownId = id;
      },
    },
    async missingCardId(id) {
      if (!id || this.catalogCard?.id === id) return;
      try {
        const { cards } = await loadAllCards();
        if (id === this.missingCardId) this.catalogCard = cards.find(card => card.id === id) || null;
      } catch {
        // offline: the dialog stays closed
      }
    },
  },
  methods: {
    openCard(card) {
      if (!card) return;
      if (card.id === this.cardId) {
        this.rootId = card.id;
        return;
      }
      this.pushed = true;
      this.$router.push(cardPath(this.cardBase, card.id));
    },
    closeCard() {
      const base = this.cardBase;
      this.rootId = null;
      this.shownId = null;
      if (!this.cardId) return;
      const pushed = this.pushed;
      this.pushed = false;
      if (pushed && window.history.state?.back === base) this.$router.back();
      else this.$router.replace(base);
    },
    // the dialog moved to a related card (or back): keep the URL in step
    onShown(card) {
      if (!card || !this.rootId) return;
      this.shownId = card.id;
      if (card.id !== this.cardId) this.$router.replace(cardPath(this.cardBase, card.id));
    },
  },
};
