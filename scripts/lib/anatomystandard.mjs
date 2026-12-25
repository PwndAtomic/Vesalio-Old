// Reads pages of anatomystandard.com (Anatomy Standard, CC BY-NC 4.0): the lists of terms ("Latin - English") next to each illustration.
// Used at build time only (scripts/fetch-anatomy-standard.mjs); the app itself never contacts a server.
import { classifyBodyPart } from './zanatomy.mjs';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ccedil: 'ç' };

export function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, g) => {
    if (g[0] === '#') { const n = g[1].toLowerCase() === 'x' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10); return Number.isFinite(n) ? String.fromCodePoint(n) : m; }
    return ENTITIES[g.toLowerCase()] ?? m;
  });
}

/** HTML -> plain text lines (block tags and <br> become line breaks, scripts and styles are dropped). */
export function htmlToLines(html) {
  const text = decodeEntities(html
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\s*(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/figcaption|\/ul|\/ol|\/section|p|div|li|h[1-6]|tr|figcaption)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ''));
  return text.split('\n').map((l) => l.replace(/\s+/g, ' ').replace(/\*/g, '').trim()).filter(Boolean);
}

const ENGLISH_WORDS = /\b(the|of|and|is|are|with|that|which|from|for|this|these|between|also)\b/i;

/** "Margo supraorbitalis (aditus orbitalis) – Supraorbital margin" -> { latin, english } or null. */
export function parseTermLine(line) {
  const m = /^([A-Z][A-Za-zÀ-ž0-9()\/.,'’ \-]{2,110}?)\s+[–—]\s+(\S.{1,170})$/.exec(line);
  if (!m) return null;
  const latin = m[1].trim(), english = m[2].trim();
  const words = latin.replace(/[()]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length > 9 || ENGLISH_WORDS.test(latin)) return null;
  const lower = words.filter((w) => /^[a-zæœ.\-\/,0-9]+$/.test(w)).length;
  if (lower < Math.ceil(words.length / 2)) return null; // Latin terms are mostly lower case after the first word
  if (/[.!?]$/.test(english) && english.split(' ').length > 14) return null; // a sentence, not a name
  return { latin, english: english.replace(/\.$/, '') };
}

/** Sections of one page: each is a caption (the text before a list of terms) and its terms. */
export function extractPage(html, url) {
  const lines = htmlToLines(html);
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const title = decodeEntities((h1?.[1] ?? titleTag?.[1] ?? url).replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
  const sections = [];
  let caption = '', cur = null;
  for (const line of lines) {
    const term = parseTermLine(line);
    if (term) {
      if (!cur) { cur = { caption, terms: [] }; sections.push(cur); }
      cur.terms.push(term);
    } else {
      cur = null;
      if (/^the list of terms/i.test(line)) continue;
      if (line.length >= 8 && line.length <= 220) caption = line;
    }
  }
  return { url, title, sections: sections.filter((s) => s.terms.length > 0) };
}

/** Internal page links of a page (same host, html pages only, no #anchors, no docs). */
export function discoverLinks(html, baseUrl) {
  const base = new URL(baseUrl), out = new Set();
  for (const m of html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"'#]+)(?:#[^"']*)?["']/gi)) {
    let u;
    try { u = new URL(decodeEntities(m[1]), base); } catch { continue; }
    if (u.host !== base.host || !/^https?:$/.test(u.protocol)) continue;
    if (/\/docs\/|\/applications|privacy|cookie|terms|support|\.(png|jpe?g|webp|gif|svg|mp4|webm|pdf|zip|css|js)$/i.test(u.pathname)) continue;
    if (!(u.pathname.endsWith('.html') || u.pathname.endsWith('/'))) continue;
    u.search = ''; u.hash = '';
    out.add(u.toString());
  }
  return [...out];
}

/** Body part of a page: by its terms (English names, page title and captions), the majority wins. */
export function assignBodyParts(page, planes = null) {
  const tally = {};
  for (const s of page.sections) {
    const counts = {};
    for (const t of s.terms) {
      const p = classifyBodyPart({ name: t.english, chain: [s.caption, page.title, page.url.replace(/[-_/.]+/g, ' ')], planes });
      if (p) counts[p] = (counts[p] ?? 0) + 1;
    }
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    s.bodyPart = best ? best[0] : null;
    if (s.bodyPart) tally[s.bodyPart] = (tally[s.bodyPart] ?? 0) + s.terms.length;
  }
  const best = Object.entries(tally).sort((a, b) => b[1] - a[1])[0];
  page.bodyPart = best ? best[0] : null;
  for (const s of page.sections) if (!s.bodyPart) s.bodyPart = page.bodyPart;
  return page;
}
