// One section of a public profile (#/profile/:username): title, the owner's Public / Private
// switch, and the loading / private / error states. The content goes in the default slot.
export default {
  props: {
    title: { type: String, required: true },
    visibility: { type: String, default: 'public' }, // 'public' | 'private'
    status: { type: String, default: 'ready' }, // 'idle' | 'loading' | 'ready' | 'private' | 'error'
    editable: Boolean, // my own profile: show the switch
    busy: Boolean, // saving the switch
    privateNote: { type: String, default: 'Only you see it.' },
  },
  emits: ['set'],
  template: /*html*/`
    <section class="panel person-section" :class="{ locked: visibility === 'private' }">
      <header class="person-section-head">
        <h2>{{ title }}</h2>
        <div v-if="editable" class="segmented privacy-switch" role="group" :aria-label="title + ': public or private'">
          <button type="button" :class="{ on: visibility === 'public' }" :aria-pressed="visibility === 'public'" :disabled="busy" @click="$emit('set', 'public')">Public</button>
          <button type="button" :class="{ on: visibility === 'private' }" :aria-pressed="visibility === 'private'" :disabled="busy" @click="$emit('set', 'private')">🔒 Private</button>
        </div>
      </header>
      <p v-if="status === 'private'" class="muted person-private">🔒 Private</p>
      <p v-else-if="status === 'loading'" class="muted small"><span class="spinner inline"></span> Loading…</p>
      <p v-else-if="status === 'error'" class="muted small">Couldn’t load it.</p>
      <slot v-else-if="status === 'ready'"></slot>
      <p v-if="editable && visibility === 'private'" class="muted small privacy-note">{{ privateNote }}</p>
    </section>
  `,
};
