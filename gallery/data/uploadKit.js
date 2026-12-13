// Helpers for the admin's Upload tab: thumbnails, the uploads.js file and a small zip
// writer. Nothing is written by the browser: the tab downloads a zip laid out like the
// repo, which you extract at the repo root and commit.
//
//   gallery/images/<name>.png|jpg        the pictures, unchanged
//   gallery/images/thumbs/<name>.jpg     the grid thumbnails (same as make-thumbs.ps1)
//   gallery/data/uploads.js              the full file: current entries + the new ones

export const THUMB_WIDTH = 800;
export const THUMB_QUALITY = 0.78;
export const IMAGE_TYPES = ['image/png', 'image/jpeg'];

export const slugify = text => String(text || '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  .slice(0, 60);

export const extensionOf = file => (file.type === 'image/jpeg' ? 'jpg' : 'png');

// A JPEG thumbnail, THUMB_WIDTH wide (never upscaled), on black like make-thumbs.ps1.
export async function makeThumb(blob) {
  const bitmap = await createImageBitmap(blob);
  const width = Math.min(THUMB_WIDTH, bitmap.width);
  const height = Math.round(bitmap.height * width / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob(
    thumb => (thumb ? resolve(thumb) : reject(new Error('Could not make the thumbnail'))),
    'image/jpeg', THUMB_QUALITY,
  ));
}

// ---------------------------------------------------------------------------
// data/uploads.js: JSON inside a JS module, so it stays easy to generate
// ---------------------------------------------------------------------------

const UPLOADS_HEADER = `// Scenes added with the admin's Upload tab (it downloads a zip with this file).
// Keep it as plain JSON after "export default", or move entries to films.js.
// Scene ids are used in share links and orders: never change or reuse one.
`;

export const uploadsFile = entries =>
  `${UPLOADS_HEADER}\nexport default ${JSON.stringify(entries, null, 2)};\n`;

// ---------------------------------------------------------------------------
// Zip (STORE, no compression: PNG and JPEG are already compressed)
// https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT
// ---------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

const dosDateTime = (date = new Date()) => ({
  time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
  date: ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
});

// files: [{ path, data: Blob | string }] -> zip Blob
export async function buildZip(files) {
  const encoder = new TextEncoder();
  const { time, date } = dosDateTime();
  const parts = [];
  const central = [];
  let offset = 0;

  for (const { path, data } of files) {
    const name = encoder.encode(path);
    const bytes = typeof data === 'string' ? encoder.encode(data) : new Uint8Array(await data.arrayBuffer());
    const crc = crc32(bytes);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034B50, true); // local file header
    local.setUint16(4, 20, true);         // version needed
    local.setUint16(6, 0x0800, true);     // UTF-8 names
    local.setUint16(8, 0, true);          // STORE
    local.setUint16(10, time, true);
    local.setUint16(12, date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, bytes.length, true);
    local.setUint32(22, bytes.length, true);
    local.setUint16(26, name.length, true);
    local.setUint16(28, 0, true);
    parts.push(local, name, bytes);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014B50, true); // central directory header
    entry.setUint16(4, 20, true);         // version made by
    entry.setUint16(6, 20, true);
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(10, 0, true);
    entry.setUint16(12, time, true);
    entry.setUint16(14, date, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, bytes.length, true);
    entry.setUint32(24, bytes.length, true);
    entry.setUint16(28, name.length, true);
    // extra, comment, disk, attributes: 0
    entry.setUint32(42, offset, true);
    central.push(entry, name);

    offset += 30 + name.length + bytes.length;
  }

  const centralSize = central.reduce((sum, part) => sum + part.byteLength, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054B50, true);     // end of central directory
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);

  return new Blob([...parts, ...central, end], { type: 'application/zip' });
}

export function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName });
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
