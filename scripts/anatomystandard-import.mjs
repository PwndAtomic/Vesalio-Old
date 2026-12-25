// Private-study import of the Anatomy Standard website (CC BY-NC 4.0: credit, link to the licence, no commercial use; their logo stays in the pictures).
// Reads the pages from the sitemaps and the navigation, keeps text blocks, term lists and the pictures (SVG: clean "background" and "markup" with the names, or two views to cross-fade)
// and writes data-as/pages.json + data-as/img/... for the Atlas tab. Polite: one request at a time, a pause between requests, no more than the budget below.
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://www.anatomystandard.com';
const OUT = process.env.AS_OUT ?? 'data-as';
const REF = process.env.AS_REF ?? 'data-as/img/';
const BUDGET = 350 * 1024 * 1024;
const MAX_FILE = 6 * 1024 * 1024;
const UA = { 'user-agent': 'OsteoAtlas-private-study/1.0 (non-commercial, one request at a time)' };
const out = [];
const say = (s = '') => { out.push(s); console.log(s); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (url, bin = false) => {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url, { headers: UA, redirect: 'follow' }); if (!r.ok) return { ok: false, status: r.status }; return { ok: true, body: bin ? Buffer.from(await r.arrayBuffer()) : await r.text() }; } catch { await sleep(800 * (i + 1)); }
  }
  return { ok: false, status: 0 };
};
const ent = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&ndash;/g, '\u2013').replace(/&mdash;/g, '\u2014').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
const text = (h) => ent(h.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

// ---- page list from the sitemaps
const pageSet = new Set();
for (const sm of ['/zoom/sitemap.xml', '/sitemap-images.xml']) {
  const r = await get(BASE + sm);
  if (!r.ok) { say(`${sm}: not read (${r.status})`); continue; }
  let n = 0;
  for (const m of r.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
    let u = m[1];
    if (!u.startsWith('http')) u = BASE + (u.startsWith('/') ? '' : '/') + u;
    let p; try { p = new URL(u).pathname; } catch { continue; }
    if (!p.endsWith('.html') || /^\/(docs|knee-biomechanics)\//.test(p) || /^\/(index|applications)\.html$/.test(p)) continue;
    if (/^\/[A-Z]/.test(p)) continue; // the old folder structure (Columna_Vertebralis, Cranium, ...): its pictures are gone (404)
    pageSet.add(p); n++;
  }
  say(`${sm}: ${n} pages`);
  await sleep(200);
}
for (const nav of ['/navigation-2023.html', '/index.html']) {
  const r = await get(BASE + nav);
  if (!r.ok) { say(`${nav}: not read (${r.status})`); continue; }
  let n = 0, extra = 0;
  for (const m of r.body.matchAll(/href=["']([^"'#?]+)["']/gi)) {
    let h = m[1];
    if (/^(mailto|tel|javascript):/i.test(h) || h.startsWith('//')) continue;
    if (h.startsWith('http')) { try { const u = new URL(h); if (!u.hostname.endsWith('anatomystandard.com')) continue; h = u.pathname; } catch { continue; } }
    else if (!h.startsWith('/')) h = '/' + h;
    if (!h.endsWith('.html') || /^\/(docs|knee-biomechanics)\//.test(h) || /^\/(index|applications|navigation[^/]*)\.html$/.test(h) || /^\/[A-Z]/.test(h)) continue;
    n++; if (!pageSet.has(h)) { pageSet.add(h); extra++; }
  }
  say(`${nav}: ${n} links, ${extra} of them not in the sitemaps`);
  await sleep(200);
}
if (pageSet.size === 0) pageSet.add('/ossa-et-juncturae/extremitas-superior/clavicula.html');
const pagePaths = [...pageSet].sort();
say(`Pages to read: ${pagePaths.length}`);

const pages = [];
let bytes = 0, imgCount = 0, skipped = [], failedPages = [], markupText = 0, markupSvgs = 0;
const seenImg = new Map();
const labelsOf = new Map();
const labelsFromSvg = (svg) => { const o = []; for (const m of svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/gi)) { const t = text(m[1]); if (t.length >= 3 && !/^[\d\s.,]+$/.test(t) && !o.includes(t)) o.push(t); } return o; };
let sample = '';
fs.mkdirSync(path.join(OUT, 'img'), { recursive: true });

async function image(src, pageUrl) {
  let u; try { u = new URL(src, pageUrl); } catch { return null; }
  const rel = u.pathname.replace(/^\//, '');
  if (/^pictograms\//.test(rel)) return null;
  if (seenImg.has(rel)) return seenImg.get(rel);
  const dest = path.join(OUT, 'img', rel);
  const ref = REF + rel;
  if (fs.existsSync(dest)) { if (/_markup\.svg$/i.test(rel)) labelsOf.set(ref, labelsFromSvg(fs.readFileSync(dest, 'utf8'))); seenImg.set(rel, ref); return ref; }
  if (bytes > BUDGET) { skipped.push(rel + ' (budget)'); return null; }
  await sleep(120);
  const r = await get(u.href, true);
  if (!r.ok) { skipped.push(rel + ' (' + r.status + ')'); return null; }
  if (r.body.length > MAX_FILE) { skipped.push(rel + ' (' + Math.round(r.body.length / 1024) + ' KB)'); return null; }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, r.body);
  bytes += r.body.length; imgCount++;
  if (/_markup\.svg$/i.test(rel)) {
    markupSvgs++;
    const svg = r.body.toString('utf8');
    if (/<text\b/i.test(svg)) markupText++;
    labelsOf.set(ref, labelsFromSvg(svg));
    if (!sample) { const k = svg.search(/<text\b/i); sample = rel + '\n' + svg.slice(0, 300) + '\n...\n' + svg.slice(Math.max(0, k - 200), k + 900); }
  }
  seenImg.set(rel, ref);
  return ref;
}

for (const p of pagePaths) {
  await sleep(150);
  const url = BASE + p;
  const r = await get(url);
  if (!r.ok) { failedPages.push(p + ' (' + r.status + ')'); continue; }
  let html = r.body;
  const title = text((html.match(/<title>([\s\S]*?)<\/title>/i) ?? [])[1] ?? p);
  const bodyStart = html.search(/<div id="content"/i);
  html = html.slice(bodyStart >= 0 ? bodyStart : 0).replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<div id="header">[\s\S]*?<\/form>/i, '');

  const figures = [];
  const noFig = html.replace(/<figure\b[\s\S]*?<\/figure>/gi, (fig) => {
    const imgs = [...fig.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
    const pick = (cls) => { const t = imgs.find((x) => new RegExp('class=["\'][^"\']*\\b' + cls + '\\b', 'i').test(x)); return t ? { src: (t.match(/src=["']([^"']+)["']/i) ?? [])[1], alt: (t.match(/alt=["']([^"']*)["']/i) ?? [])[1] ?? '' } : null; };
    const bottom = pick('bottom'), top = pick('top');
    const cap = text((fig.match(/<figcaption[\s\S]*?<\/figcaption>/i) ?? [''])[0]);
    const plain = imgs.filter((x) => !/pictograms\//.test(x)).map((x) => ({ src: (x.match(/src=["']([^"']+)["']/i) ?? [])[1], alt: (x.match(/alt=["']([^"']*)["']/i) ?? [])[1] ?? '' }));
    figures.push({ bottom, top, plain, cap });
    return '';
  });
  const outFigs = [];
  for (const f of figures) {
    if (f.bottom && f.top) {
      const a = await image(f.bottom.src, url), b = await image(f.top.src, url);
      if (a && b) outFigs.push({ kind: /_markup\.svg/i.test(f.top.src) ? 'markup' : 'views', a, b, alt: f.bottom.alt || f.top.alt, cap: f.cap, labels: labelsOf.get(b) ?? [] });
    } else {
      for (const x of f.plain.slice(0, 3)) { const a = await image(x.src, url); if (a) outFigs.push({ kind: 'single', a, b: null, alt: x.alt, cap: f.cap }); }
    }
  }

  const blocks = [], terms = [];
  const seenT = new Set();
  for (const m of noFig.matchAll(/<(h[1-4]|p|li|tr|div class="[^"]*(?:term|caption)[^"]*")\b[^>]*>([\s\S]*?)<\/(?:h[1-4]|p|li|tr|div)>/gi)) {
    const tag = m[1].toLowerCase().slice(0, 2);
    const inner = m[2];
    if (tag === 'tr') {
      const cells = [...inner.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => text(c[1])).filter(Boolean);
      if (cells.length >= 2 && !seenT.has(cells[0])) { seenT.add(cells[0]); terms.push({ la: cells[0], en: cells[cells.length - 1] }); }
      continue;
    }
    const t = text(inner);
    if (!t) continue;
    if (tag[0] === 'h') { blocks.push({ t: tag === 'h1' ? 'h1' : 'h2', x: t }); continue; }
    let gotTerm = false;
    for (const seg of inner.split(/<br\s*\/?>|\r?\n/i)) {
      const line = text(seg).replace(/^The list of terms:\s*/i, '');
      const parts = line.split(/\s[\u2013\u2014-]\s/);
      if (parts.length >= 2 && parts[0].length >= 2 && parts[0].length <= 80 && parts[1].length <= 140 && /<(i|em)\b/i.test(seg) && !seenT.has(parts[0])) {
        seenT.add(parts[0]); terms.push({ la: parts[0], en: parts.slice(1).join(' - ') }); gotTerm = true;
      }
    }
    if (gotTerm && t.length < 400) continue;
    if (t.length > 25) blocks.push({ t: 'p', x: t });
  }
  const segs = p.replace(/^\//, '').replace(/\.html$/, '').split('/');
  const haveT = new Set(terms.map((t) => t.la.toLowerCase()));
  for (const f of outFigs) for (const l of f.labels ?? []) if (!haveT.has(l.toLowerCase())) { haveT.add(l.toLowerCase()); terms.push({ la: l, en: '' }); }
  if (outFigs.length === 0 && terms.length === 0) { failedPages.push(p + ' (no pictures)'); continue; }
  pages.push({ id: segs.join('/'), url, title: title || segs[segs.length - 1], section: segs[0] ?? '', group: segs.length > 2 ? segs[1] : '', blocks: blocks.slice(0, 60), figures: outFigs, terms });
  if (pages.length % 20 === 0) say(`... ${pages.length} pages read, ${imgCount} pictures, ${Math.round(bytes / 1048576)} MB`);
}

fs.writeFileSync(path.join(OUT, 'pages.json'), JSON.stringify({ source: 'Anatomy Standard', site: BASE, license: 'CC BY-NC 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-nc/4.0/', date: new Date().toISOString().slice(0, 10), pages }));
say(`Done: ${pages.length} pages, ${pages.reduce((n, x) => n + x.figures.length, 0)} figures, ${pages.reduce((n, x) => n + x.terms.length, 0)} terms, ${imgCount} pictures, ${(bytes / 1048576).toFixed(1)} MB`);
say(`Markup SVGs: ${markupSvgs}, of which with real <text> elements: ${markupText}`);
say(`Pages not read: ${failedPages.length}${failedPages.length ? ' e.g. ' + failedPages.slice(0, 10).join(', ') : ''}`);
say('First markup SVG (start, and around the first text element):'); say('```'); say(sample.slice(0, 1800)); say('```');
say(`Pictures skipped: ${skipped.length}${skipped.length ? ' e.g. ' + skipped.slice(0, 10).join(', ') : ''}`);
const sec = {}; for (const x of pages) sec[x.section + '/' + x.group] = (sec[x.section + '/' + x.group] ?? 0) + 1;
say('Sections: ' + Object.entries(sec).map(([k, v]) => `${k} ${v}`).join('; '));

// ---- what the app has that Anatomy Standard does not (and the other way round)
try {
  const skPath = fs.existsSync('data/skeleton.json') ? 'data/skeleton.json' : null;
  if (skPath) {
    const sk = JSON.parse(fs.readFileSync(skPath, 'utf8'));
    const list = Array.isArray(sk) ? sk : (sk.structures ?? []);
    const norm = (x) => String(x ?? '').toLowerCase().replace(/\b(dexter|dextra|dextrum|sinister|sinistra|sinistrum)\b/g, '').replace(/[^a-z\u00e0-\u00ff0-9]+/g, ' ').trim();
    const asNames = new Set();
    for (const pg of pages) { asNames.add(norm(pg.id.split('/').pop().replace(/-/g, ' '))); for (const t of pg.terms) asNames.add(norm(t.la)); }
    const appNames = new Map();
    for (const st of list) { const n = norm(st.latin ?? st.name?.latin ?? st.name); if (n && !appNames.has(n)) appNames.set(n, st); }
    const covered = [...appNames.keys()].filter((n) => asNames.has(n));
    const missing = [...appNames.keys()].filter((n) => !asNames.has(n));
    say(`Coverage: the app has ${appNames.size} skeleton names, ${covered.length} of them appear on Anatomy Standard, ${missing.length} do not.`);
    const noPage = pages.filter((pg) => !appNames.has(norm(pg.id.split('/').pop().replace(/-/g, ' ')))).map((pg) => pg.id.split('/').slice(-2).join('/'));
    say(`Anatomy Standard pages whose title is not a name in the app: ${noPage.length}${noPage.length ? ' e.g. ' + noPage.slice(0, 40).join(', ') : ''}`);
    say('Names in the app that Anatomy Standard has no page or term for (first 80): ' + missing.slice(0, 80).join(', '));
  } else say('Coverage: data/skeleton.json not found in this checkout.');
} catch (e) { say('Coverage failed: ' + e); }
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## Anatomy Standard import\n' + out.join('\n') + '\n');
