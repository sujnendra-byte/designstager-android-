// "Upload PDF, Word or text" for AI Document — same file types and the same text rules as the website.
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import JSZip from 'jszip';

export type Picked = { name: string; text?: string; pdfBase64?: string };
const MAX = 20 * 1024 * 1024;

function decode(s: string) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&');
}

/** Word: every paragraph's text, one blank line between paragraphs (as on the website). */
async function docxText(b64: string) {
  const zip = await JSZip.loadAsync(b64, { base64: true });
  const x = zip.file('word/document.xml');
  if (!x) throw new Error('This Word file has no text.');
  const xml = await x.async('string');
  const out: string[] = [];
  const paras = xml.match(/<w:p[\s>][\s\S]*?<\/w:p>|<w:p\/>/g) || [];
  for (const p of paras) {
    let t = '';
    const runs = p.match(/<w:t(?:\s[^>]*)?>[\s\S]*?<\/w:t>|<w:tab\/>|<w:br\/>/g) || [];
    for (const r of runs) {
      if (r === '<w:tab/>') t += '\t';
      else if (r === '<w:br/>') t += '\n';
      else t += decode(r.replace(/^<w:t[^>]*>/, '').replace(/<\/w:t>$/, ''));
    }
    out.push(t);
  }
  return out.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Opens the phone's file picker. PDFs come back as base64 for the PDF reader page. */
export async function pickDocumentFile(): Promise<Picked | null> {
  const r = await DocumentPicker.getDocumentAsync({
    // only PDF, Word and text files can be picked (some phones label .md / .txt as "octet-stream")
    type: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/*', 'application/octet-stream'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (r.canceled || !r.assets?.length) return null;
  const a = r.assets[0];
  const name = a.name || 'file';
  if (a.size && a.size > MAX) throw new Error('This file is too big (20 MB at most).');
  const f = new File(a.uri);
  if (/\.(txt|md)$/i.test(name)) return { name, text: (await f.text()).trim() };
  if (/\.docx$/i.test(name)) return { name, text: await docxText(await f.base64()) };
  if (/\.pdf$/i.test(name)) return { name, pdfBase64: await f.base64() };
  throw new Error('Please upload a .pdf, .docx or .txt file.');
}
