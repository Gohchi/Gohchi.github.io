// A link to one project of the site, as a card.
export default {
  props: {
    project: { type: Object, required: true },
  },
  computed: {
    external() {
      return /^https?:\/\//.test(this.project.url);
    },
  },
  template: /*html*/`
    <a
      class="project-card"
      :href="project.url"
      :target="external ? '_blank' : null"
      :rel="external ? 'noopener' : null"
    >
      <span class="project-icon" aria-hidden="true">{{ project.icon }}</span>
      <span class="project-text">
        <span class="project-title">
          {{ project.title }}
          <span v-if="external" class="project-external" title="Opens in a new tab">↗</span>
        </span>
        <span class="project-description">{{ project.description }}</span>
      </span>
    </a>
  `,
};
