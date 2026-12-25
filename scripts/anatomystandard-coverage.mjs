// Compares the names in the app (data/skeleton.json) with the Anatomy Standard pages and terms in the public data repository. Short output, no pictures read.
import fs from 'node:fs';

const URL = 'https://raw.githubusercontent.com/PwndAtomic/osteoatlas-anatomystandard/main/pages.json';
const out = [];
const say = (s = '') => { out.push(s); console.log(s); };

const r = await fetch(URL);
if (!r.ok) { say('pages.json not found in the data repository (' + r.status + '): run its Import workflow first.'); process.exit(0); }
const as = await r.json();
const pages = as.pages ?? [];
const files = ['data/skeleton.json', 'data/muscles.json', 'data/joints.json'].filter((f) => fs.existsSync(f));
say(`Anatomy Standard: ${pages.length} pages, ${pages.reduce((n, p) => n + p.terms.length, 0)} terms. Files read from the app: ${files.join(', ') || 'none'}`);
const dataFiles = fs.existsSync('data') ? fs.readdirSync('data').filter((f) => f.endsWith('.json')) : [];
say('Data files in the app: ' + dataFiles.join(', '));

const norm = (x) => String(x ?? '').toLowerCase().replace(/\b(dexter|dextra|dextrum|sinister|sinistra|sinistrum)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const asNames = new Set();
for (const p of pages) { asNames.add(norm(p.id.split('/').pop().replace(/-/g, ' '))); asNames.add(norm(p.title)); for (const t of p.terms) asNames.add(norm(t.la)); }

for (const f of dataFiles) {
  let j; try { j = JSON.parse(fs.readFileSync('data/' + f, 'utf8')); } catch { continue; }
  const list = Array.isArray(j) ? j : (j.structures ?? []);
  if (!Array.isArray(list) || list.length === 0 || typeof list[0] !== 'object') continue;
  if (f === 'skeleton.json') say('Fields of a structure: ' + Object.keys(list[0]).join(', '));
  const names = new Map();
  for (const s of list) { const n = norm(s.latin ?? s.nameLatin ?? s.name?.latin ?? s.name); if (n && !names.has(n)) names.set(n, s); }
  const hit = [...names.keys()].filter((n) => asNames.has(n));
  const miss = [...names.keys()].filter((n) => !asNames.has(n));
  say('');
  say(`## ${f}: ${names.size} names, ${hit.length} on Anatomy Standard, ${miss.length} not`);
  say('Not on Anatomy Standard (first 120): ' + miss.slice(0, 120).join(', '));
}

const bySection = {};
for (const p of pages) bySection[p.section + '/' + p.group] = (bySection[p.section + '/' + p.group] ?? 0) + 1;
say('');
say('Anatomy Standard sections: ' + Object.entries(bySection).map(([k, v]) => `${k} ${v}`).join('; '));
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## Anatomy Standard coverage\n' + out.join('\n') + '\n');
