import { loadQrLib } from 'data/qrcode.js';

const SIZE = 240;

// "QR code" button that opens a dialog with the QR of `url`, ready to scan,
// download as PNG, print (e.g. to put on the table at a card event) or copy the link.
export default {
  props: {
    url: { type: String, required: true },
    title: { type: String, default: 'QR code' }, // shown above the code
    filename: { type: String, default: 'qr-code' },
  },
  data() {
    return { open: false, status: 'idle', dataUrl: '', copied: false }; // status: 'idle' | 'loading' | 'ready' | 'error'
  },
  watch: {
    url() {
      this.dataUrl = '';
      if (this.open) this.render();
    },
  },
  unmounted() {
    document.removeEventListener('keydown', this.onKey, true);
  },
  methods: {
    async show() {
      this.open = true;
      this.copied = false;
      // capture: Escape closes this dialog only, not a card dialog under it
      document.addEventListener('keydown', this.onKey, true);
      if (!this.dataUrl) await this.render();
    },
    close() {
      this.open = false;
      document.removeEventListener('keydown', this.onKey, true);
      this.$refs.button?.focus();
    },
    onKey(event) {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      this.close();
    },
    async render() {
      this.status = 'loading';
      try {
        const QRCode = await loadQrLib();
        // qrcodejs draws into a DOM node: use a detached one and keep the PNG
        const holder = document.createElement('div');
        new QRCode(holder, {
          text: this.url,
          width: SIZE,
          height: SIZE,
          colorDark: '#0b1d3a',
          colorLight: '#ffffff',
          correctLevel: QRCode.CorrectLevel.M,
        });
        const canvas = holder.querySelector('canvas');
        this.dataUrl = canvas ? canvas.toDataURL('image/png') : holder.querySelector('img')?.src || '';
        this.status = this.dataUrl ? 'ready' : 'error';
      } catch (error) {
        console.warn('[qr] could not create the code', error);
        this.status = 'error';
      }
    },
    async copyLink() {
      try {
        await navigator.clipboard.writeText(this.url);
        this.copied = true;
        clearTimeout(this.copiedTimer);
        this.copiedTimer = setTimeout(() => { this.copied = false; }, 2000);
      } catch {
        prompt('Copy this link:', this.url); // no clipboard access (http, old browser)
      }
    },
    download() {
      const link = document.createElement('a');
      link.href = this.dataUrl;
      link.download = `${this.filename}.png`;
      link.click();
    },
  },
  template: /*html*/`
    <button ref="button" type="button" class="btn ghost small" @click="show" :aria-label="'QR code: ' + title">QR code</button>

    <Teleport to="body">
    <div v-if="open" class="modal-backdrop" @click.self="close">
      <div class="qr-dialog" role="dialog" aria-modal="true" :aria-label="title">
        <button type="button" class="modal-close" @click="close" aria-label="Close">✕</button>
        <h2>{{ title }}</h2>
        <div class="qr-frame">
          <div v-if="status === 'loading'" class="spinner"></div>
          <img v-else-if="status === 'ready'" :src="dataUrl" :alt="'QR code for ' + url" width="240" height="240" />
          <p v-else-if="status === 'error'" class="error small">Could not create the QR code. Are you offline?</p>
        </div>
        <code class="qr-url">{{ url }}</code>
        <div class="action-row">
          <button type="button" class="btn small" :disabled="status !== 'ready'" @click="download">Download PNG</button>
          <button type="button" class="btn ghost small" @click="copyLink">{{ copied ? '✓ Copied!' : '🔗 Copy link' }}</button>
          <button v-if="status === 'error'" type="button" class="btn ghost small" @click="render">Try again</button>
        </div>
      </div>
    </div>
    </Teleport>
  `,
};
