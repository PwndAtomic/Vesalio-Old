// Looks at how the Anatomy Standard website is built (pages, pictures, the markup toggle), so a private-study import can be made.
// It only reads a few pages and prints what it found to the run summary. License of the site: CC BY-NC 4.0 (credit, link, non-commercial).
import fs from 'node:fs';

const BASE = 'https://www.anatomystandard.com';
const out = [];
const say = (s = '') => { out.push(s); console.log(s); };
const UA = { 'user-agent': 'OsteoAtlas-private-study/1.0 (non-commercial; reads a few pages)' };
const get = async (url) => { const r = await fetch(url, { headers: UA, redirect: 'follow' }); return { status: r.status, type: r.headers.get('content-type') ?? '', len: r.headers.get('content-length') ?? '', text: await r.text(), url: r.url }; };
const clip = (s, n) => (s.length > n ? s.slice(0, n) + '...' : s);

try {
  const robots = await get(BASE + '/robots.txt');
  say('## robots.txt (' + robots.status + ')');
  say('```'); say(clip(robots.text, 600)); say('```');
} catch (e) { say('robots.txt failed: ' + e); }

const links = new Set();
for (const path of ['/', '/ossa-et-juncturae/']) {
  try {
    const r = await get(BASE + path);
    say(`## ${path}: status ${r.status}, ${r.text.length} characters`);
    for (const m of r.text.matchAll(/href=["']([^"'#]+)["']/g)) {
      let h = m[1];
      if (h.startsWith('//') || /^(mailto|tel|javascript):/i.test(h)) continue;
      if (h.startsWith('http')) { if (!h.includes('anatomystandard.com')) continue; h = new URL(h).pathname; }
      else if (!h.startsWith('/')) h = new URL(h, BASE + path).pathname;
      links.add(h);
    }
  } catch (e) { say(`${path} failed: ${e}`); }
}
const pages = [...links].filter((l) => l.endsWith('.html'));
say(`Internal links found on the first pages: ${links.size}, of which .html pages: ${pages.length}`);
say('```'); say(pages.slice(0, 60).join('\n')); say('```');

const page = '/ossa-et-juncturae/extremitas-superior/clavicula.html';
try {
  const r = await get(BASE + page);
  const html = r.text;
  say(`## ${page}: status ${r.status}, ${html.length} characters`);
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  say(`<img> tags: ${imgs.length}`);
  say('```'); say(imgs.slice(0, 14).map((t) => clip(t, 420)).join('\n')); say('```');
  const sources = [...html.matchAll(/<source\b[^>]*>/gi)].map((m) => m[0]);
  say(`<source> tags: ${sources.length}`); say('```'); say(sources.slice(0, 6).map((t) => clip(t, 300)).join('\n')); say('```');
  const scripts = [...html.matchAll(/<script\b[^>]*src=["']([^"']+)["']/gi)].map((m) => m[1]);
  say('Script files: ' + scripts.join(', '));
  const i = html.search(/<img\b/i);
  if (i >= 0) { say('Markup around the first picture:'); say('```'); say(clip(html.slice(Math.max(0, i - 500), i + 900), 1400)); say('```'); }
  const t = html.search(/markup|toggle|terminolog/i);
  if (t >= 0) { say('First mention of markup/toggle/terminology:'); say('```'); say(clip(html.slice(Math.max(0, t - 300), t + 500), 800)); say('```'); }
  const first = imgs.map((x) => (x.match(/src=["']([^"']+)["']/i) ?? [])[1]).find((x) => x && !x.startsWith('data:'));
  if (first) {
    const u = new URL(first, BASE + page).href;
    const head = await fetch(u, { method: 'HEAD', headers: UA });
    say(`First picture: ${u} -> status ${head.status}, ${head.headers.get('content-type')}, ${head.headers.get('content-length')} bytes`);
  }
} catch (e) { say(`${page} failed: ${e}`); }

if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## Anatomy Standard: site structure\n' + out.join('\n') + '\n');
