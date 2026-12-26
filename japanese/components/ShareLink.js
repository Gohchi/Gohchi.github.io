// A link to share: QR code to scan, the address, and Copy / Share buttons.
// Same QR library as /onepiece (data/qrcode.js), downloaded the first time a code is shown.
//
//   <ShareLink :url="url" title="ana's game" />

import { loadQrLib } from 'data/qrcode.js';

const SIZE = 240;

export default {
  props: {
    url: { type: String, required: true },
    title: { type: String, default: '' }, // for the phone's share sheet
  },
  data() {
    return {
      status: 'loading', // loading | ready | error
      dataUrl: '',
      copied: false,
      canShare: typeof navigator.share === 'function',
    };
  },
  watch: {
    url: { immediate: true, handler: 'render' },
  },
  unmounted() {
    clearTimeout(this.copiedTimer);
  },
  methods: {
    async render() {
      const { url } = this;
      this.status = 'loading';
      try {
        const QRCode = await loadQrLib();
        if (url !== this.url) return;
        // qrcodejs draws into a DOM node: use a detached one and keep the PNG
        const holder = document.createElement('div');
        new QRCode(holder, {
          text: url,
          width: SIZE,
          height: SIZE,
          colorDark: '#000000',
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
    async copy() {
      try {
        await navigator.clipboard.writeText(this.url);
        this.copied = true;
        clearTimeout(this.copiedTimer);
        this.copiedTimer = setTimeout(() => { this.copied = false; }, 2000);
      } catch {
        prompt('Copy this link:', this.url); // no clipboard access (http, old browser)
      }
    },
    async share() {
      try {
        await navigator.share({ title: this.title, url: this.url });
      } catch {
        // the share sheet was closed
      }
    },
  },
  template: /*html*/`
    <div class="share-link">
      <div class="share-qr">
        <img v-if="status === 'ready'" :src="dataUrl" :alt="'QR code for ' + url" width="240" height="240" />
        <p v-else-if="status === 'loading'">Creating the QR code...</p>
        <div v-else>
          <p>Could not create the QR code. Are you offline?</p>
          <button type="button" class="tutti-button small" @click="render">Try again</button>
        </div>
      </div>
      <code class="share-url">{{ url }}</code>
      <div class="tutti-actions">
        <button type="button" class="tutti-button small" @click="copy"><span role="status">{{ copied ? '✓ Copied!' : '🔗 Copy link' }}</span></button>
        <button v-if="canShare" type="button" class="tutti-button small" @click="share">Share</button>
      </div>
    </div>
  `,
};
