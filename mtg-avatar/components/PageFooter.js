import { cardsStore } from 'store';

// Data credits + the Wizards of the Coast Fan Content Policy notice.
export default {
  data() {
    return { cardsStore };
  },
  computed: {
    synced() {
      return this.cardsStore.updatedAt ? new Date(this.cardsStore.updatedAt).toLocaleDateString() : '';
    },
  },
  template: /*html*/`
    <footer class="page-footer">
      <p>
        Card data, images and prices from <a href="https://scryfall.com/" target="_blank" rel="noopener">Scryfall</a><template v-if="synced"> (updated {{ synced }})</template>.
      </p>
      <p>
        Unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards.
        Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.
        Avatar: The Last Airbender © Viacom International Inc.
      </p>
    </footer>
  `,
};
