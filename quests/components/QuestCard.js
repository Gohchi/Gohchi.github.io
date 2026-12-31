import { progress, questTitle } from 'data/quests.js';
import { typeOf } from 'data/types.js';

const PREVIEW = 4;

// Summary of a quest, links to it. The slot holds extra actions (history: reactivate).
export default {
  props: { quest: { type: Object, required: true } },
  computed: {
    title() {
      return questTitle(this.quest);
    },
    type() {
      return typeOf(this.quest.type);
    },
    progress() {
      return progress(this.quest);
    },
    missing() {
      return this.progress.total - this.progress.done;
    },
    isDone() {
      return this.quest.status === 'done';
    },
    preview() {
      const items = this.isDone ? this.quest.items : this.quest.items.filter(item => !item.done);
      const rest = items.length - PREVIEW;
      return items.slice(0, PREVIEW).map(item => item.text).join(' · ') + (rest > 0 ? ` · +${rest}` : '');
    },
    footer() {
      const { completedAt, completedBy, createdBy } = this.quest;
      if (this.quest.regular) {
        if (!this.missing) return 'Todo al día';
        return this.missing === 1 ? 'Falta 1' : `Faltan ${this.missing}`;
      }
      if (!this.isDone) return createdBy && `De ${createdBy}`;
      const date = completedAt ? new Date(completedAt).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
      return [date, completedBy && `por ${completedBy}`].filter(Boolean).join(' ');
    },
  },
  template: /*html*/`
    <article class="card quest-card">
      <router-link :to="{ name: 'quest', params: { id: quest.id } }">
        <span class="quest-icon" aria-hidden="true">{{ type.icon }}</span>
        <div class="quest-body">
          <h3>{{ title }}</h3>
          <p v-if="preview" class="quest-preview">{{ preview }}</p>
          <p class="muted small">{{ footer }}</p>
        </div>
        <span v-if="progress.total && !quest.regular" class="quest-count">{{ progress.done }}/{{ progress.total }}</span>
      </router-link>
      <div v-if="progress.total && !isDone && !quest.regular" class="bar" aria-hidden="true"><div :style="{ width: progress.percent + '%' }"></div></div>
      <slot />
    </article>
  `,
};
