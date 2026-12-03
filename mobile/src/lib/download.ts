// Download a file into the app, then open the system Share sheet
// (Save image / Save to Files / open in PowerPoint, etc.).
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

function safeName(name: string, url: string) {
  const ext = (url.split('?')[0].match(/\.([a-z0-9]{2,5})$/i) || [])[1] || 'bin';
  const base = (name || 'designstager').replace(/[^a-z0-9 _-]+/gi, '').trim().slice(0, 60) || 'designstager';
  return `${base}.${ext.toLowerCase()}`;
}

export async function downloadAndShare(url: string, name: string, onProgress?: (p: number) => void) {
  const target = new File(Paths.cache, safeName(name, url));
  const file = await File.downloadFileAsync(url, target, {
    idempotent: true,
    onProgress: onProgress
      ? (d: any) => {
          const total = d.totalBytesExpectedToWrite || d.totalBytes || 0;
          const done = d.totalBytesWritten || d.bytesWritten || 0;
          if (total) onProgress(done / total);
        }
      : undefined,
  });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { dialogTitle: name, mimeType: shareMime(file.uri) });
  }
  return file.uri;
}

// Phones can't show some files as pictures (SVG, EPS, AI…). Shared as "image/svg+xml" they arrive empty in
// WhatsApp and similar apps, so these go out as plain files (documents) with their real name instead.
const AS_FILE = /\.(svg|svgz|eps|ai|psd|zip)$/i;
function shareMime(name: string, mime?: string) {
  if (AS_FILE.test(name) || /svg|postscript|illustrator|photoshop|zip/i.test(mime || '')) return 'application/octet-stream';
  return mime;
}

/** Save a file the web page created (base64) and open the Share sheet. */
export async function saveBase64AndShare(base64: string, name: string, mime?: string) {
  let clean = (name || 'designstager').replace(/[\\/:*?"<>|]+/g, '').slice(0, 80) || 'designstager';
  // make sure the file keeps its type in its name (otherwise the receiving app can't open it)
  if (!/\.[a-z0-9]{2,5}$/i.test(clean)) {
    const ext = /svg/i.test(mime || '') ? 'svg' : /png/.test(mime || '') ? 'png' : /jpe?g/.test(mime || '') ? 'jpg' : /pdf/.test(mime || '') ? 'pdf' : '';
    if (ext) clean += '.' + ext;
  }
  const file = new File(Paths.cache, clean);
  await file.write(base64, { encoding: 'base64' });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { dialogTitle: clean, mimeType: shareMime(clean, mime) });
  }
  return file.uri;
}
