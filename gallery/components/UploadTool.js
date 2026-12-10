import { scenes, byId, facets } from 'data/scenes.js';
import uploads from 'data/uploads.js';
import {
  slugify, extensionOf, makeThumb, uploadsFile, buildZip, downloadBlob, IMAGE_TYPES,
} from 'data/uploadKit.js';

const list = text => String(text || '').split(',').map(s => slugify(s)).filter(Boolean);
const emptyScene = () => ({ title: '', mood: '', visualTags: '', extraTags: '' });
const baseName = path => path.split('/').pop();
const pad = n => String(n).padStart(2, '0');

// Admin › Upload: prepares new pictures for the gallery. Each scene goes to a pending list;
// "Download zip" gives the pictures, their thumbnails and the full data/uploads.js, laid out
// like the repo. Extract it at the repo root and commit.
export default {
  emits: ['notify'],
  data() {
    return {
      file: null,
      preview: '',
      dragging: false,
      show: '', year: '', director: '', movieTags: '',
      autoFilled: { year: '', director: '', movieTags: '' },
      ...emptyScene(),
      id: '', idEdited: false,
      fileName: '', fileNameEdited: false,
      adding: false,
      zipping: false,
      error: '',
      pending: [], // [{ entry, file, thumb (Blob), preview (object URL) }]
      downloaded: '', // the last zip's name
      facets: facets(scenes),
    };
  },
  mounted() {
    window.addEventListener('beforeunload', this.onLeave);
  },
  unmounted() {
    window.removeEventListener('beforeunload', this.onLeave);
    if (this.preview) URL.revokeObjectURL(this.preview);
    this.pending.forEach(item => URL.revokeObjectURL(item.preview));
  },
  computed: {
    pendingEntries() {
      return this.pending.map(item => item.entry);
    },
    takenIds() {
      return new Set([...Object.keys(byId), ...this.pendingEntries.map(e => e.id)]);
    },
    takenFiles() {
      return new Set([...scenes.map(s => baseName(s.image)), ...this.pendingEntries.map(e => baseName(e.image))]);
    },
    // a known show keeps its ids (leon001, leon002 -> leon003); a new one uses its first word
    suggestedId() {
      const name = this.show.trim().toLowerCase();
      const known = scenes.find(s => s.show.toLowerCase() === name)
        || this.pendingEntries.find(e => e.show.toLowerCase() === name);
      const words = slugify(this.show).split('-').filter(w => !['the', 'a', 'an', 'el', 'la', 'los', 'las'].includes(w));
      const prefix = (known && known.id.replace(/\d+$/, '').replace(/[-_]$/, ''))
        || (words[0] || '').slice(0, 12)
        || 'scene';
      for (let n = 1; ; n++) {
        const id = `${prefix}${String(n).padStart(3, '0')}`;
        if (!this.takenIds.has(id)) return id;
      }
    },
    suggestedFileName() {
      if (!this.file) return '';
      const base = slugify(`${this.show} ${this.title}`) || slugify(this.file.name.replace(/\.[^.]+$/, '')) || 'scene';
      return `${base}.${extensionOf(this.file)}`;
    },
    idError() {
      if (!this.id) return 'Required.';
      if (!/^[a-z0-9_-]+$/.test(this.id)) return 'Lowercase letters, numbers, - and _ only.';
      if (this.takenIds.has(this.id)) return 'Already used by another scene.';
      return '';
    },
    fileNameError() {
      if (!this.fileName) return 'Required.';
      if (!/^[a-z0-9][a-z0-9_-]*\.(png|jpg)$/.test(this.fileName)) return 'Use lowercase letters, numbers and -, ending in .png or .jpg.';
      if (this.file && !this.fileName.endsWith(`.${extensionOf(this.file)}`)) return `This file is a .${extensionOf(this.file)}: keep that extension.`;
      // two images may not share a thumbnail either (x.png and x.jpg -> thumbs/x.jpg)
      const stem = this.fileName.replace(/\.[^.]+$/, '');
      if ([...this.takenFiles].some(name => name.replace(/\.[^.]+$/, '') === stem)) return 'Another image already uses this name.';
      return '';
    },
    canAdd() {
      return this.file && this.show.trim() && this.title.trim() && !this.idError && !this.fileNameError && !this.adding;
    },
    topMoods() {
      return this.facets.mood.slice(0, 40);
    },
    topTags() {
      return this.facets.tag.slice(0, 60);
    },
  },
  watch: {
    suggestedId: { immediate: true, handler(id) { if (!this.idEdited) this.id = id; } },
    suggestedFileName: { immediate: true, handler(name) { if (!this.fileNameEdited) this.fileName = name; } },
    // an existing show: reuse its year, director and genres. Values filled in this way follow
    // the show when it changes; values typed by hand are kept.
    show(name) {
      const known = scenes.find(s => s.show.toLowerCase() === name.trim().toLowerCase());
      const next = {
        year: known?.year ? String(known.year) : '',
        director: known?.director || '',
        movieTags: (known?.movieTags || []).join(', '),
      };
      Object.keys(next).forEach(field => {
        if (!this[field] || this[field] === this.autoFilled[field]) this[field] = next[field];
      });
      this.autoFilled = next;
    },
  },
  methods: {
    onLeave(event) {
      if (!this.pending.length) return;
      event.preventDefault();
      event.returnValue = '';
    },
    setFile(file) {
      this.error = '';
      if (!file) return;
      if (!IMAGE_TYPES.includes(file.type)) {
        this.error = 'Use a PNG or JPG image.';
        return;
      }
      if (this.preview) URL.revokeObjectURL(this.preview);
      this.file = file;
      this.preview = URL.createObjectURL(file);
      this.fileNameEdited = false;
      this.fileName = this.suggestedFileName;
    },
    onDrop(event) {
      this.dragging = false;
      this.setFile(event.dataTransfer?.files?.[0]);
    },
    toggleTag(field, value) {
      const values = list(this[field]);
      this[field] = (values.includes(value) ? values.filter(v => v !== value) : [...values, value]).join(', ');
    },
    hasTag(field, value) {
      return list(this[field]).includes(value);
    },
    async add() {
      if (!this.canAdd) return;
      this.adding = true;
      this.error = '';
      try {
        const thumb = await makeThumb(this.file); // early: a broken image fails here, not in the zip
        const year = Number(this.year);
        const entry = {
          id: this.id,
          title: this.title.trim(),
          show: this.show.trim(),
          year: Number.isInteger(year) && year > 1800 ? year : null,
          director: this.director.trim(),
          mood: list(this.mood),
          visualTags: list(this.visualTags),
          extraTags: list(this.extraTags),
          movieTags: list(this.movieTags),
          image: `./images/${this.fileName}`,
        };
        this.pending.push({ entry, file: this.file, thumb, preview: this.preview });
        this.downloaded = '';
        // ready for the next scene of the same show (the preview now belongs to the pending item)
        Object.assign(this, emptyScene(), { file: null, preview: '', idEdited: false, fileNameEdited: false, fileName: '' });
      } catch (error) {
        console.error('[upload] add failed', error);
        this.error = `Could not read this picture: ${error.message}`;
      } finally {
        this.adding = false;
      }
    },
    remove(index) {
      const [item] = this.pending.splice(index, 1);
      if (item) URL.revokeObjectURL(item.preview);
    },
    // the zip, as files: also used to check it
    zipFiles() {
      const files = [];
      this.pending.forEach(({ entry, file, thumb }) => {
        const name = baseName(entry.image);
        files.push({ path: `gallery/images/${name}`, data: file });
        files.push({ path: `gallery/images/thumbs/${name.replace(/\.[^.]+$/, '.jpg')}`, data: thumb });
      });
      files.push({ path: 'gallery/data/uploads.js', data: uploadsFile([...uploads, ...this.pendingEntries]) });
      return files;
    },
    async download() {
      if (!this.pending.length || this.zipping) return null;
      this.zipping = true;
      this.error = '';
      try {
        const zip = await buildZip(this.zipFiles());
        const now = new Date();
        const name = `datsin-upload-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.zip`;
        downloadBlob(zip, name);
        this.$emit('notify', `${this.pending.length} scene${this.pending.length === 1 ? '' : 's'} in ${name}`);
        this.pending.forEach(item => URL.revokeObjectURL(item.preview));
        this.pending = [];
        this.downloaded = name;
        return zip;
      } catch (error) {
        console.error('[upload] zip failed', error);
        this.error = `Could not make the zip: ${error.message}`;
        return null;
      } finally {
        this.zipping = false;
      }
    },
  },
  template: /*html*/`
    <section class="space-y-6">
      <div class="rounded-3xl border border-zinc-800 bg-zinc-900 p-4 text-sm text-zinc-300 space-y-1">
        <p>Add pictures here, then <strong>Download zip</strong>: it has the pictures, their thumbnails and the updated
          <span class="font-mono">data/uploads.js</span>, in the repo's folders.</p>
        <p class="text-zinc-400">Extract it at the root of an up-to-date copy of the repo (replace <span class="font-mono">uploads.js</span>), then commit.</p>
      </div>

      <p v-if="error" class="rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{{ error }}</p>

      <p v-if="downloaded" class="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-200">
        Downloaded <span class="font-mono">{{ downloaded }}</span>. Extract it at the repo root (replace uploads.js), then commit.
      </p>

      <form class="grid lg:grid-cols-[1fr_1.2fr] gap-6 items-start" @submit.prevent="add">
        <!-- the picture -->
        <label
          class="relative flex flex-col items-center justify-center rounded-3xl border-2 border-dashed aspect-video overflow-hidden cursor-pointer transition"
          :class="dragging ? 'border-emerald-400 bg-emerald-500/5' : 'border-zinc-700 hover:border-zinc-500 bg-zinc-900'"
          @dragover.prevent="dragging = true"
          @dragleave.prevent="dragging = false"
          @drop.prevent="onDrop"
        >
          <input type="file" accept="image/png,image/jpeg" class="sr-only" @change="setFile($event.target.files[0]); $event.target.value = ''" />
          <img v-if="preview" :src="preview" alt="" class="absolute inset-0 w-full h-full object-cover" />
          <span v-if="!preview" class="text-zinc-400 text-sm text-center px-6">
            <span class="block text-3xl mb-2" aria-hidden="true">🖼️</span>
            Drop a PNG or JPG here, or click to choose
          </span>
          <span v-else class="absolute bottom-2 right-2 rounded-full bg-black/70 px-3 py-1 text-xs">Change picture</span>
        </label>

        <!-- the scene -->
        <div class="rounded-3xl border border-zinc-800 bg-zinc-900 p-5 space-y-4">
          <div class="grid sm:grid-cols-2 gap-3">
            <label class="block sm:col-span-2">
              <span class="text-sm text-zinc-300">Show or film <span class="text-red-400">*</span></span>
              <input v-model="show" list="upload-shows" required class="field" placeholder="e.g. Pulp Fiction" />
              <datalist id="upload-shows"><option v-for="name in facets.show" :key="name" :value="name"></option></datalist>
            </label>
            <label class="block sm:col-span-2">
              <span class="text-sm text-zinc-300">Scene title <span class="text-red-400">*</span></span>
              <input v-model="title" required class="field" placeholder="e.g. Dance Contest" />
            </label>
            <label class="block">
              <span class="text-sm text-zinc-300">Year</span>
              <input v-model="year" inputmode="numeric" maxlength="4" class="field" />
            </label>
            <label class="block">
              <span class="text-sm text-zinc-300">Director</span>
              <input v-model="director" class="field" />
            </label>
          </div>

          <label class="block">
            <span class="text-sm text-zinc-300">Mood <span class="text-zinc-500">(comma separated)</span></span>
            <input v-model="mood" class="field" placeholder="tense, isolated" />
          </label>
          <div class="flex flex-wrap gap-1.5 -mt-2">
            <button v-for="value in topMoods" :key="value" type="button"
              class="rounded-full px-2 py-0.5 text-xs cursor-pointer"
              :class="hasTag('mood', value) ? 'bg-white text-black' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'"
              @click="toggleTag('mood', value)"
            >{{ value }}</button>
          </div>

          <label class="block">
            <span class="text-sm text-zinc-300">Visual tags <span class="text-zinc-500">(comma separated)</span></span>
            <input v-model="visualTags" class="field" placeholder="neon, close-up, red" />
          </label>
          <div class="flex flex-wrap gap-1.5 -mt-2 max-h-24 overflow-y-auto">
            <button v-for="value in topTags" :key="value" type="button"
              class="rounded-full px-2 py-0.5 text-xs cursor-pointer"
              :class="hasTag('visualTags', value) ? 'bg-white text-black' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'"
              @click="toggleTag('visualTags', value)"
            >{{ value }}</button>
          </div>

          <div class="grid sm:grid-cols-2 gap-3">
            <label class="block">
              <span class="text-sm text-zinc-300">Extra tags</span>
              <input v-model="extraTags" class="field" placeholder="two-characters" />
            </label>
            <label class="block">
              <span class="text-sm text-zinc-300">Genres</span>
              <input v-model="movieTags" class="field" placeholder="drama, crime" />
            </label>
          </div>

          <details class="rounded-2xl bg-zinc-950 border border-zinc-800 px-3 py-2" :open="!!(idError && id) || !!(file && fileNameError && fileName)">
            <summary class="text-sm text-zinc-400 cursor-pointer">Id and file name</summary>
            <div class="grid sm:grid-cols-2 gap-3 mt-3">
              <label class="block">
                <span class="text-sm text-zinc-300">Scene id</span>
                <input v-model="id" class="field font-mono" @input="idEdited = true" />
                <span v-if="idError" class="text-xs text-red-400">{{ idError }}</span>
                <span v-else class="text-xs text-zinc-500">Used in share links: never change it later.</span>
              </label>
              <label class="block">
                <span class="text-sm text-zinc-300">File name</span>
                <input v-model="fileName" class="field font-mono" @input="fileNameEdited = true" />
                <span v-if="file && fileNameError" class="text-xs text-red-400">{{ fileNameError }}</span>
                <span v-else class="text-xs text-zinc-500">images/{{ fileName || '…' }}</span>
              </label>
            </div>
          </details>

          <button type="submit"
            class="w-full rounded-2xl bg-white text-black px-4 py-3 text-sm font-semibold hover:bg-zinc-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            :disabled="!canAdd"
          >{{ adding ? 'Adding…' : 'Add to zip' }}</button>
        </div>
      </form>

      <!-- waiting for the zip -->
      <div v-if="pending.length" class="rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-5">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h3 class="font-medium">In the zip ({{ pending.length }})</h3>
          <button type="button"
            class="rounded-xl bg-emerald-500 text-black px-4 py-2 text-sm font-semibold hover:bg-emerald-400 cursor-pointer disabled:opacity-50"
            :disabled="zipping"
            @click="download"
          >{{ zipping ? 'Making the zip…' : 'Download zip (' + pending.length + ' scene' + (pending.length === 1 ? '' : 's') + ')' }}</button>
        </div>
        <ul class="space-y-2">
          <li v-for="(item, index) in pending" :key="item.entry.id" class="flex items-center gap-3">
            <img :src="item.preview" alt="" class="w-20 aspect-video object-cover rounded-lg" />
            <div class="flex-1 min-w-0 text-sm">
              <p class="truncate">{{ item.entry.title }} · <span class="text-zinc-400">{{ item.entry.show }}</span></p>
              <p class="text-xs text-zinc-500 font-mono truncate">
                {{ item.entry.id }} · {{ item.entry.image.replace('./', '') }} · thumb {{ Math.round(item.thumb.size / 1024) }} KB
              </p>
            </div>
            <button type="button" class="text-sm text-zinc-400 hover:text-red-400 underline underline-offset-4 cursor-pointer" @click="remove(index)">
              Remove
            </button>
          </li>
        </ul>
        <p class="text-xs text-zinc-500 mt-3">Not saved anywhere until you download: reloading the page loses this list.</p>
      </div>
    </section>
  `,
};
