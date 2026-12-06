// "What next?" block at the end of a topic: unread topics to continue with, practice sections of
// this app and outside resources, all for the topic's JLPT level (data/recommendations.js).
//
//   <TopicRecommendations level="N5" :topics="cards" :levelDone="true" nextLevel="N4" @select="id => ..." />
//
// `topics` are the view models built by views/Topics.js (describe()): { id, main, level, category, read }.

import PhraseToRuby from './PhraseToRuby.js';
import LinkCard from './LinkCard.js';

import { recommendations } from 'data/recommendations.js';
import { getSnapshot } from 'data/progression.js';

export default {
  components: {
    PhraseToRuby,
    LinkCard,
  },
  props: {
    level: String,
    topics: { type: Array, default: () => [] },
    levelDone: Boolean, // every topic of `level` has been read
    nextLevel: String,
  },
  emits: ['select'],
  data() {
    return {
      snapshot: getSnapshot(),
    };
  },
  computed: {
    current() {
      return recommendations[this.level] || recommendations.N5;
    },
  },
  template: /*html*/`
    <section class="topic-recommendations" aria-labelledby="recommendations-title">
      <h2 id="recommendations-title">
        What next?
        <span v-if="level" class="level-pill" :class="'lv-' + level">{{ level }}</span>
      </h2>

      <div class="rec-group">
        <h3>📖 Continue learning</h3>
        <p v-if="levelDone" class="rec-done">
          You've read every {{ level }} topic 🎉
          <template v-if="nextLevel">Time to try {{ nextLevel }}.</template>
        </p>
        <ul v-if="topics.length" class="rec-topics">
          <li v-for="item in topics" :key="item.id">
            <button
              type="button"
              class="rec-topic"
              :class="'cat-' + item.category"
              @click="$emit('select', item.id)"
            >
              <span class="rec-topic-title"><PhraseToRuby :text="item.main"></PhraseToRuby></span>
              <span v-if="item.level" class="level-pill" :class="'lv-' + item.level">{{ item.level }}</span>
              <span class="rec-arrow" aria-hidden="true">→</span>
            </button>
          </li>
        </ul>
        <p v-else-if="!levelDone" class="rec-done">You've read everything here. よくできました！</p>
      </div>

      <div class="rec-group">
        <h3>🎯 Practice in the app</h3>
        <div class="link-card-grid">
          <LinkCard
            v-for="item in current.practice" :key="item.to"
            :to="item.to"
            :title="item.title"
            :text="item.text"
            :snapshot="snapshot"
            heading="h4"
          />
        </div>
      </div>

      <div class="rec-group">
        <h3>🌐 Outside resources</h3>
        <div class="link-card-grid">
          <LinkCard
            v-for="item in current.resources" :key="item.href"
            :href="item.href"
            :title="item.title"
            :text="item.text"
            heading="h4"
          />
        </div>
      </div>
    </section>
  `,
}
