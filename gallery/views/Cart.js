import SelectionPanel from 'components/SelectionPanel.js';
import CheckoutForm from 'components/CheckoutForm.js';

import template from 'templates/Cart.js';

import { cartStore, toastStore } from 'store';

// #/cart: the selection, a share link and the order form.
export default {
  components: { SelectionPanel, CheckoutForm },
  data: () => ({ cartStore }),
  methods: {
    async share() {
      const url = this.cartStore.shareUrl;
      try {
        if (navigator.share && matchMedia('(pointer: coarse)').matches) {
          await navigator.share({ title: 'My DatSin selection', url });
          return;
        }
        await navigator.clipboard.writeText(url);
        toastStore.show('Link copied', 'Anyone with this link sees your selection.');
      } catch (error) {
        if (error?.name === 'AbortError') return; // closed the share sheet
        console.error('Failed to share the selection', error);
        toastStore.show('Could not copy', 'Copy it manually: ' + url, true);
      }
    },
    clear() {
      if (confirm('Remove every scene from the cart?')) this.cartStore.clear();
    },
    placed({ id, chatted }) {
      toastStore.show('Order sent!', chatted
        ? `Order #${id.slice(0, 6)}. Your message started a chat: find it in "My orders".`
        : `Thanks! I'll contact you soon. Order #${id.slice(0, 6)}.`);
      this.$router.push({ name: 'orders' });
    },
  },
  template,
};
