import QtyStepper from 'components/QtyStepper.js';

// The big view of one scene: image, quantity, metadata and a full-screen lightbox.
export default {
  components: { QtyStepper },
  props: {
    scene: { type: Object, required: true },
    prevId: { type: String, default: '' },
    nextId: { type: String, default: '' },
  },
  data: () => ({ lightbox: false }),
  mounted() {
    window.addEventListener('keydown', this.onKey);
  },
  unmounted() {
    window.removeEventListener('keydown', this.onKey);
    document.body.style.overflow = '';
  },
  watch: {
    lightbox(open) {
      document.body.style.overflow = open ? 'hidden' : '';
    },
    'scene.id'() {
      this.lightbox = false;
    },
  },
  methods: {
    onKey(event) {
      if (event.target?.matches?.('input, textarea, select')) return;
      if (event.key === 'Escape') {
        if (this.lightbox) this.lightbox = false;
        else this.$router.push({ name: 'home' });
      } else if (event.key === 'ArrowLeft' && this.prevId) {
        this.$router.replace({ name: 'scene', params: { id: this.prevId } });
      } else if (event.key === 'ArrowRight' && this.nextId) {
        this.$router.replace({ name: 'scene', params: { id: this.nextId } });
      }
    },
  },
  template: /*html*/`
    <div class="relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900">
      <!-- the thumbnail (already cached from the grid) shows while the full PNG loads -->
      <button type="button" class="block w-full cursor-zoom-in bg-cover bg-center"
        :style="{ backgroundImage: 'url(' + scene.thumb + ')' }"
        @click="lightbox = true"
      >
        <span class="sr-only">View full screen</span>
        <img :key="scene.id" :src="scene.image" :alt="scene.title"
          class="w-full aspect-video object-cover" />
      </button>

      <div class="absolute top-3 left-3 flex gap-2">
        <router-link :to="{ name: 'home' }"
          class="bg-black/70 backdrop-blur border border-white/10 rounded-full h-9 px-3 flex items-center text-sm hover:bg-zinc-700 transition"
        >&larr; Back</router-link>
      </div>

      <div class="absolute top-3 right-3 flex gap-2">
        <router-link v-if="prevId" :to="{ name: 'scene', params: { id: prevId } }" replace
          class="bg-black/70 backdrop-blur border border-white/10 rounded-full h-9 w-9 flex items-center justify-center hover:bg-zinc-700 transition"
          title="Previous (←)"
        >&lsaquo;</router-link>
        <router-link v-if="nextId" :to="{ name: 'scene', params: { id: nextId } }" replace
          class="bg-black/70 backdrop-blur border border-white/10 rounded-full h-9 w-9 flex items-center justify-center hover:bg-zinc-700 transition"
          title="Next (→)"
        >&rsaquo;</router-link>
        <button type="button"
          class="bg-black/70 backdrop-blur border border-white/10 rounded-full h-9 w-9 flex items-center justify-center hover:bg-zinc-700 transition cursor-pointer"
          title="Full screen"
          @click="lightbox = true"
        >⛶</button>
      </div>

      <div class="p-5 md:p-8">
        <div class="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div class="min-w-0">
            <h2 class="text-2xl md:text-4xl font-semibold tracking-tight">{{ scene.title }}</h2>
            <div class="flex flex-wrap gap-x-4 gap-y-1 text-zinc-400 text-sm mt-2">
              <router-link :to="{ name: 'home', query: { show: scene.show } }" class="hover:text-white underline-offset-4 hover:underline">{{ scene.show }}</router-link>
              <span>{{ scene.year }}</span>
              <span>{{ scene.director }}</span>
            </div>
          </div>
          <QtyStepper :id="scene.id" />
        </div>

        <div class="flex flex-wrap gap-2 mt-5">
          <router-link v-for="mood in scene.mood" :key="'m-' + mood"
            :to="{ name: 'home', query: { mood } }"
            class="text-xs px-3 py-1 rounded-full bg-white/5 border border-white/10 hover:bg-white/15 transition"
          >{{ mood }}</router-link>
          <router-link v-for="tag in scene.visualTags" :key="'t-' + tag"
            :to="{ name: 'home', query: { tag } }"
            class="text-xs px-3 py-1 rounded-full bg-white/10 border border-white/10 hover:bg-white/20 transition"
          >#{{ tag }}</router-link>
        </div>
      </div>

      <Teleport to="body">
        <Transition
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="opacity-0"
          leave-active-class="transition duration-150 ease-in"
          leave-to-class="opacity-0"
        >
          <div v-if="lightbox"
            class="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-2 md:p-8 cursor-zoom-out"
            role="dialog" aria-modal="true" :aria-label="scene.title"
            @click="lightbox = false"
          >
            <img :src="scene.image" :alt="scene.title" class="max-w-full max-h-full object-contain" />
            <button type="button"
              class="absolute top-4 right-4 bg-black/70 border border-white/20 rounded-full h-10 w-10 text-xl text-white cursor-pointer"
              @click.stop="lightbox = false"
            ><span class="sr-only">Close</span>&times;</button>
          </div>
        </Transition>
      </Teleport>
    </div>
  `,
};
