// Credits at the bottom of the pages. `short`: only the data source (Manage).
export default {
  props: {
    short: Boolean,
  },
  data() {
    return { showCredits: false };
  },
  template: /*html*/`
    <footer class="page-footer">
      Card data and images from <a href="https://ygoprodeck.com/" target="_blank" rel="noopener">YGOPRODeck</a>.
      <template v-if="!short">
        Yu-Gi-Oh! © Kazuki Takahashi / Konami.
        <button v-if="!showCredits" type="button" class="link-button" @click="showCredits = true">Credits</button>
        <span v-else>Hi-res attribute icons by <a href="https://www.deviantart.com/aaiki/art/Hi-Res-Yugioh-Attributes-836887394" target="_blank" rel="noopener">aaiki</a>.</span>
      </template>
    </footer>
  `,
};
