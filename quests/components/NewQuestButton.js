import ModalShell from 'components/ModalShell.js';
import QuestForm from 'components/QuestForm.js';
import { questsStore } from 'store';

// Floating button + dialog to create a quest. Ends in the section where the new quest is.
export default {
  components: { ModalShell, QuestForm },
  props: { regular: Boolean }, // what the form starts with
  data: () => ({ creating: false }),
  methods: {
    create(form) {
      questsStore.create(form);
      this.creating = false;
      if (form.regular !== this.regular) this.$router.push(form.regular ? '/' : '/activas');
    },
  },
  template: /*html*/`
    <button type="button" class="button fab" @click="creating = true"><span aria-hidden="true">+</span> Nueva quest</button>
    <ModalShell :open="creating" label="Nueva quest" @close="creating = false">
      <QuestForm :start-regular="regular" @save="create" />
    </ModalShell>
  `,
};
