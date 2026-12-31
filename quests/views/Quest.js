import AppHeader from 'components/AppHeader.js';
import ItemRow from 'components/ItemRow.js';
import ModalShell from 'components/ModalShell.js';
import QuestForm from 'components/QuestForm.js';
import SuggestInput from 'components/SuggestInput.js';
import { questsStore } from 'store';
import { progress, questTitle } from 'data/quests.js';
import { typeOf } from 'data/types.js';

import template from 'templates/Quest.js';

export default {
  components: { AppHeader, ItemRow, ModalShell, QuestForm, SuggestInput },
  props: { id: { type: String, required: true } },
  data: () => ({ questsStore, editing: false }),
  computed: {
    quest() {
      return this.questsStore.find(this.id);
    },
    title() {
      return this.quest ? questTitle(this.quest) : 'Quest';
    },
    type() {
      return typeOf(this.quest.type);
    },
    progress() {
      return progress(this.quest);
    },
    isDone() {
      return this.quest.status === 'done';
    },
    // pending first. The done ones of a regular quest have their own list.
    items() {
      if (this.quest.regular) return this.quest.items.filter(item => !item.done);
      return [...this.quest.items].sort((a, b) => a.done - b.done);
    },
    gotItems() {
      return this.quest.regular ? this.quest.items.filter(item => item.done) : [];
    },
    // a ticked item can be suggested again: adding it unticks it
    pendingTexts() {
      return this.quest.items.filter(item => !item.done).map(item => item.text);
    },
    back() {
      if (!this.quest || this.quest.regular) return '/';
      return this.isDone ? '/historial' : '/activas';
    },
  },
  methods: {
    saveInfo(form) {
      this.questsStore.saveInfo(this.quest, form);
      this.editing = false;
    },
    remove() {
      if (!window.confirm(`¿Eliminar "${this.title}"? No se puede deshacer.`)) return;
      const { quest, back } = this;
      this.$router.replace(back);
      this.questsStore.remove(quest);
    },
  },
  template,
};
