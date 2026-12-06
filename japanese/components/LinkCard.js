// A card that links somewhere: a section of the app (`to`) or an outside page (`href`).
// Sections that are still locked (see isRouteUnlocked in data/progression.js) are shown with a 🔒
// and what they need, and the card leads to Progress instead of being silently redirected there.
//
//   <LinkCard to="/verbs-practice" title="Verb Practice" text="..." />
//   <LinkCard href="https://..." title="Tae Kim" text="..." />

import { isRouteUnlocked, lockedUnits } from 'data/progression.js';

const matches = (to, path) => path === to || path.startsWith(to + '/');

export default {
  props: {
    to: String,
    href: String,
    title: String,
    text: String,
    icon: String,
    level: String,
    heading: { type: String, default: 'h3' },
    snapshot: Object, // optional, from getSnapshot(), to avoid recomputing it per card
  },
  computed: {
    lock() {
      if (!this.to || isRouteUnlocked(this.to, this.snapshot)) return null;
      const unit = lockedUnits(this.snapshot).find(({ to }) => matches(to, this.to));
      return unit?.needs || 'more progress';
    },
    target() {
      return this.lock ? '/progress' : this.to;
    },
  },
  template: /*html*/`
    <router-link
      v-if="to"
      :to="target"
      class="link-card"
      :class="{ locked: lock }"
      :aria-label="lock ? title + ' (locked, unlocks at ' + lock + ')' : undefined"
    >
      <span class="link-card-head">
        <span v-if="icon" class="link-card-icon" aria-hidden="true">{{ icon }}</span>
        <component :is="heading" class="link-card-title">{{ title }}</component>
        <span v-if="level" class="level-pill" :class="'lv-' + level">{{ level }}</span>
        <span v-if="lock" class="link-card-lock" aria-hidden="true">🔒</span>
      </span>
      <p v-if="text">{{ text }}</p>
      <small v-if="lock" class="link-card-needs">Unlocks at {{ lock }} · see Progress</small>
    </router-link>

    <a
      v-else
      :href="href"
      class="link-card external"
      target="_blank"
      rel="noopener noreferrer"
    >
      <span class="link-card-head">
        <span v-if="icon" class="link-card-icon" aria-hidden="true">{{ icon }}</span>
        <component :is="heading" class="link-card-title">{{ title }}</component>
        <span class="link-card-external" aria-hidden="true">↗</span>
      </span>
      <p v-if="text">{{ text }}</p>
    </a>
  `,
}
