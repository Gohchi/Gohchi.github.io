// Where a section's requirements come from.
export default {
  props: {
    sources: { type: Array, default: () => [] },
  },
  template: /*html*/`
    <p v-if="sources.length" class="sources">
      Source<template v-if="sources.length > 1">s</template>:
      <template v-for="(s, i) in sources" :key="s.url">
        <template v-if="i">, </template>
        <a :href="s.url" target="_blank" rel="noopener">{{ s.label }}</a>
      </template>
      <span class="muted"> · community guides, may differ by version</span>
    </p>
  `,
};
