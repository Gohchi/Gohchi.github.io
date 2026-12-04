import ProgressBar from 'components/ProgressBar.js';
import { progressStore } from 'store';

// Classes with several tiers (each one unlocks the next). With a sprite sheet, each tier
// shows its icon; without one, the tier number.
export default {
  components: { ProgressBar },
  props: {
    gameId: { type: String, required: true },
    section: { type: Object, required: true },
  },
  data: () => ({ progressStore, selected: null, group: 'all', hideComplete: false }),
  computed: {
    stats() {
      return this.progressStore.sectionStats(this.gameId, this.section);
    },
    groups() {
      return [...new Set(this.section.items.map(item => item.group).filter(Boolean))];
    },
    visible() {
      return this.section.items.filter(item =>
        (this.group === 'all' || item.group === this.group)
        && (!this.hideComplete || this.unlocked(item) < item.tiers.length));
    },
    selectedInfo() {
      if (!this.selected) return null;
      const item = this.section.items.find(i => i.id === this.selected.id);
      return item && { item, name: item.tiers[this.selected.index], index: this.selected.index, unlocked: this.unlocked(item) > this.selected.index };
    },
  },
  methods: {
    unlocked(item) {
      return this.progressStore.value(this.gameId, this.section.id, item.id) || 0;
    },
    tap(item, index) {
      this.progressStore.setTier(this.gameId, this.section.id, item.id, index);
      this.selected = { id: item.id, index };
    },
    iconStyle(item, index) {
      const sprite = this.section.sprite;
      if (!sprite || !item.sprite) return null;
      return {
        backgroundImage: `url(${sprite.image})`,
        backgroundSize: `${sprite.size}px`,
        backgroundPosition: `${-sprite.cell * (item.sprite.col + index)}px ${item.sprite.y}px`,
      };
    },
  },
  template: /*html*/`
    <section class="section">
      <div class="section-head">
        <ProgressBar :done="stats.done" :total="stats.total" />
        <p v-if="section.intro" class="intro">{{ section.intro }}</p>
      </div>

      <div class="toolbar">
        <div v-if="groups.length" class="chips" role="tablist" aria-label="Group">
          <button
            v-for="g in ['all', ...groups]"
            :key="g"
            type="button"
            role="tab"
            class="chip-button"
            :class="{ active: group === g }"
            :aria-selected="group === g"
            @click="group = g"
          >{{ g === 'all' ? 'All' : g }}</button>
        </div>
        <label class="toggle"><input v-model="hideComplete" type="checkbox"> Hide complete</label>
      </div>

      <p class="tier-selected" aria-live="polite">
        <template v-if="selectedInfo">
          <strong>{{ selectedInfo.item.name }}</strong> · tier {{ selectedInfo.index + 1 }}: {{ selectedInfo.name }}
          <span :class="selectedInfo.unlocked ? 'ok' : 'muted'">{{ selectedInfo.unlocked ? '✓ unlocked' : 'locked' }}</span>
        </template>
        <span v-else class="muted">Tap a tier to mark it.</span>
      </p>

      <ul class="tier-list">
        <li v-for="item in visible" :key="item.id" class="tier-row" :class="{ complete: unlocked(item) >= item.tiers.length }">
          <span class="tier-name">{{ item.name }} <small class="muted">{{ unlocked(item) }}/{{ item.tiers.length }}</small></span>
          <div class="tiers">
            <button
              v-for="(tier, index) in item.tiers"
              :key="index"
              type="button"
              class="tier"
              :class="{ unlocked: index < unlocked(item), 'has-icon': !!iconStyle(item, index), selected: selected?.id === item.id && selected?.index === index }"
              :style="iconStyle(item, index)"
              :title="tier"
              :aria-label="item.name + ' tier ' + (index + 1) + ': ' + tier + (index < unlocked(item) ? ', unlocked' : ', locked')"
              :aria-pressed="index < unlocked(item)"
              @click="tap(item, index)"
            ><span v-if="!iconStyle(item, index)">{{ index + 1 }}</span></button>
          </div>
        </li>
      </ul>
    </section>
  `,
};
