import { progressStore } from 'store';

// Progress lives in this browser only: save it to a file / bring it back.
export default {
  data: () => ({ message: '' }),
  methods: {
    download() {
      const blob = new Blob([progressStore.exportJson()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = Object.assign(document.createElement('a'), {
        href: url,
        download: `gametracker-${new Date().toISOString().slice(0, 10)}.json`,
      });
      link.click();
      URL.revokeObjectURL(url);
      this.message = 'Backup downloaded.';
    },
    async restore(event) {
      const file = event.target.files[0];
      event.target.value = '';
      if (!file) return;
      if (!confirm('Replace your current progress with this backup?')) return;
      try {
        progressStore.importJson(await file.text());
        this.message = 'Backup restored.';
      } catch (error) {
        console.error(error);
        this.message = 'That file is not a Game Tracker backup.';
      }
    },
  },
  template: /*html*/`
    <section class="backup">
      <div>
        <h2>Your progress</h2>
        <p class="muted">Saved in this browser. Download a backup to move it to another device.</p>
      </div>
      <div class="backup-actions">
        <button type="button" class="button" @click="download">Download backup</button>
        <label class="button button-ghost">
          Restore…
          <input type="file" accept="application/json,.json" class="visually-hidden" @change="restore">
        </label>
      </div>
      <p v-if="message" class="muted" role="status">{{ message }}</p>
    </section>
  `,
};
