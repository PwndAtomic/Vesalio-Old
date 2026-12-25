// Downloads the term lists of anatomystandard.com once (build time, needs internet) into data/anatomy-standard.json.
// Anatomy Standard texts: CC BY-NC 4.0 (non-commercial, credit required). The app uses only the terms and the page titles, never images.
// Usage: node scripts/fetch-anatomy-standard.mjs [--if-missing] [--max 300]
import fs from 'node:fs';
import { assignBodyParts, discoverLinks, extractPage } from './lib/anatomystandard.mjs';

const OUT = 'data/anatomy-standard.json';
const ROOT = 'https://www.anatomystandard.com/';
const SOURCE = {
  name: 'Anatomy Standard', url: ROOT, authors: 'Jānis Šavlovskis and Kristaps Raits', license: 'CC BY-NC 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-nc/4.0/',
  attribution: 'Terms and captions: Anatomy Standard (anatomystandard.com), CC BY-NC 4.0. Non-commercial use only.',
};
const args = process.argv.slice(2);
const max = Number(args[args.indexOf('--max') + 1]) || 300;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (args.includes('--if-missing') && fs.existsSync(OUT)) {
  try { if (JSON.parse(fs.readFileSync(OUT, 'utf8')).pages?.length > 0) { console.log('Anatomy Standard: data/anatomy-standard.json is already there (delete it to fetch again).'); process.exit(0); } } catch { /* fetch again */ }
}

async function get(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'user-agent': 'OsteoAtlas-build (personal study tool; one-time download of term lists)' } });
    if (!r.ok || !/html/i.test(r.headers.get('content-type') ?? '')) return null;
    return await r.text();
  } finally { clearTimeout(timer); }
}

const queue = [ROOT], seen = new Set(queue), pages = [];
let fetched = 0, failed = 0;
try {
  while (queue.length > 0 && fetched < max) {
    const url = queue.shift();
    let html = null;
    try { html = await get(url); } catch { failed++; }
    fetched++;
    if (!html) { await sleep(150); continue; }
    for (const l of discoverLinks(html, url)) if (!seen.has(l)) { seen.add(l); queue.push(l); }
    const page = extractPage(html, url);
    if (page.sections.length > 0) pages.push(assignBodyParts(page));
    if (fetched % 20 === 0) console.log(`Anatomy Standard: ${fetched} pages read, ${pages.length} with terms...`);
    await sleep(250); // be polite to the server
  }
} catch (e) {
  console.log('Anatomy Standard: stopped early: ' + String(e));
}
if (pages.length === 0) {
  console.log(`Anatomy Standard: no term lists found (${fetched} pages read, ${failed} failed). data/anatomy-standard.json was not changed; the app works without it.`);
  process.exit(0);
}
const terms = pages.reduce((a, p) => a + p.sections.reduce((b, s) => b + s.terms.length, 0), 0);
fs.writeFileSync(OUT, JSON.stringify({ source: { ...SOURCE, fetchedAt: new Date().toISOString().slice(0, 10) }, pages }, null, 1) + '\n');
console.log(`Anatomy Standard: ${pages.length} pages, ${terms} terms written to ${OUT} (${fetched} pages read).`);
