import { QTY_LEVELS, qtyLevel } from 'data/cards.js';

// "Image" button: draws the cards piled like the "Stack" view (one layer per copy, up to 5)
// into a PNG with only the cards (no names, badges or titles) on the theme's background,
// ready to share in a chat, copy or download.
//
// optcgapi.com sends no CORS headers, so its pictures can't be copied into a canvas:
// they load through wsrv.nl, a public image proxy that allows it (only the image URLs go there).
const proxied = url => `https://wsrv.nl/?url=${encodeURIComponent(url.replace(/^https?:\/\//, ''))}&w=300`;

const CARD_W = 300;
const CARD_H = 419;
const STEP = 8; // offset of each copy behind
const GAP = 24;
const PAD = 32;
const RADIUS = 12;
const MAX_COLS = 8;
const MAX_WIDTH = 4000;
const LOAD_TIMEOUT = 20000;

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    const timer = setTimeout(() => reject(new Error('timeout')), LOAD_TIMEOUT);
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); reject(new Error('could not load ' + url)); };
    img.src = proxied(url);
  });
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// cards: [{ image, qty }] → PNG blob
async function drawStack(cards, background) {
  const urls = [...new Set(cards.map(card => card.image))];
  const images = new Map(await Promise.all(urls.map(async url => [url, await loadImage(url)])));

  const count = cards.length;
  const cols = Math.min(count, MAX_COLS, Math.max(1, Math.ceil(Math.sqrt(count * 1.3))));
  const rows = Math.ceil(count / cols);
  const extra = (QTY_LEVELS - 1) * STEP; // same room for every cell, so the grid stays aligned
  const cellW = CARD_W + extra;
  const cellH = CARD_H + extra;
  const width = PAD * 2 + cols * cellW + (cols - 1) * GAP;
  const height = PAD * 2 + rows * cellH + (rows - 1) * GAP;
  const scale = Math.min(1, MAX_WIDTH / width);

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  cards.forEach((card, index) => {
    const img = images.get(card.image);
    const x = PAD + (index % cols) * (cellW + GAP);
    const y = PAD + Math.floor(index / cols) * (cellH + GAP);
    const layers = Math.max(1, qtyLevel(card.qty));
    // back to front: the copies behind, shifted and darker, then the card itself
    for (let i = layers - 1; i >= 0; i--) {
      const lx = x + i * STEP;
      const ly = y + i * STEP;
      ctx.save();
      ctx.shadowColor = 'rgb(0 0 0 / 0.35)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
      roundedRect(ctx, lx, ly, CARD_W, CARD_H, RADIUS);
      ctx.fillStyle = '#222';
      ctx.fill();
      ctx.restore();

      ctx.save();
      roundedRect(ctx, lx, ly, CARD_W, CARD_H, RADIUS);
      ctx.clip();
      ctx.drawImage(img, lx, ly, CARD_W, CARD_H);
      if (i > 0) {
        ctx.fillStyle = `rgb(0 0 0 / ${Math.min(0.5, i * 0.1)})`;
        ctx.fillRect(lx, ly, CARD_W, CARD_H);
      }
      ctx.restore();
    }
  });

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('empty image'))), 'image/png');
  });
}

export default {
  props: {
    cards: { type: Array, required: true }, // [{ image, name, qty }]
    title: { type: String, default: 'Cards' },
    filename: { type: String, default: 'optcg-cards' },
  },
  data() {
    return {
      open: false,
      status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
      blob: null,
      url: '',
      message: '',
      canCopy: typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write,
    };
  },
  computed: {
    file() {
      return this.blob ? new File([this.blob], `${this.filename}.png`, { type: 'image/png' }) : null;
    },
    canShare() {
      return !!this.file && !!navigator.canShare?.({ files: [this.file] });
    },
  },
  unmounted() {
    document.removeEventListener('keydown', this.onKey);
    this.reset();
  },
  methods: {
    async show() {
      this.open = true;
      this.message = '';
      document.addEventListener('keydown', this.onKey);
      // drawn on every open: the cards or the theme may have changed (the pictures stay in the HTTP cache)
      await this.render();
    },
    close() {
      this.open = false;
      document.removeEventListener('keydown', this.onKey);
      this.$refs.button?.focus();
    },
    onKey(event) {
      if (event.key === 'Escape') this.close();
    },
    reset() {
      if (this.url) URL.revokeObjectURL(this.url);
      this.blob = null;
      this.url = '';
      this.status = 'idle';
    },
    async render() {
      this.reset();
      this.status = 'loading';
      const run = (this.run = (this.run || 0) + 1); // only the latest drawing counts
      try {
        // the theme's page color, already resolved (light-dark(), palettes…)
        const background = getComputedStyle(document.body).backgroundColor || '#ffffff';
        const blob = await drawStack(this.cards, background);
        if (run !== this.run) return;
        this.blob = blob;
        this.url = URL.createObjectURL(blob);
        this.status = 'ready';
      } catch (error) {
        if (run !== this.run) return;
        console.warn('[stack image] could not create the image', error);
        this.status = 'error';
      }
    },
    async share() {
      try {
        await navigator.share({ files: [this.file], title: this.title });
      } catch (error) {
        if (error.name !== 'AbortError') this.message = 'Could not share it. Try Download.';
      }
    },
    async copy() {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': this.blob })]);
        this.message = 'Copied. Paste it in a chat.';
      } catch {
        this.message = 'Could not copy it. Try Download.';
      }
    },
    download() {
      const link = document.createElement('a');
      link.href = this.url;
      link.download = `${this.filename}.png`;
      link.click();
    },
  },
  template: /*html*/`
    <button ref="button" type="button" class="btn ghost small" @click="show" :aria-label="'Image of the cards: ' + title">Image</button>

    <Teleport to="body">
    <div v-if="open" class="modal-backdrop" @click.self="close">
      <div class="qr-dialog stack-image-dialog" role="dialog" aria-modal="true" :aria-label="title">
        <button type="button" class="modal-close" @click="close" aria-label="Close">✕</button>
        <h2>{{ title }}</h2>
        <div class="stack-image-frame">
          <div v-if="status === 'loading'" class="spinner"></div>
          <img v-else-if="status === 'ready'" :src="url" :alt="'The ' + cards.length + ' cards of ' + title" />
          <p v-else-if="status === 'error'" class="error small">Could not load the card pictures. Are you offline?</p>
        </div>
        <div class="action-row">
          <button v-if="canShare" type="button" class="btn small" :disabled="status !== 'ready'" @click="share">Share</button>
          <button v-if="canCopy" type="button" class="btn small" :class="{ ghost: canShare }" :disabled="status !== 'ready'" @click="copy">Copy</button>
          <button type="button" class="btn ghost small" :disabled="status !== 'ready'" @click="download">Download PNG</button>
          <button v-if="status === 'error'" type="button" class="btn ghost small" @click="render">Try again</button>
        </div>
        <p v-if="message" class="small muted" role="status">{{ message }}</p>
      </div>
    </div>
    </Teleport>
  `,
};
