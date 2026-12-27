// Wikidata import (step 1 of the source strategy): origin, insertion, innervation, arterial supply and action of muscles, taken from Wikidata (CC0) and matched to OUR muscles by their Latin or English name.
// Runs in GitHub Actions (workflow "Wikidata import"), because it needs the internet. Writes public/data-wikidata/muscles.json and report.md.
// Wikidata properties used (each one checked on wikidata.org): P3490 muscle origin, P3491 muscle insertion, P3189 innervated by, P3190 innervates, P2286 arterial supply, P3310 muscle action.
// (P2329 is NOT the muscle function: it is "antagonist muscle".)
// Every entry carries its own licence metadata (source, license, commercialUse, ...) and verified:false: nothing here has been checked by an expert.
// Matching is by name only. When a name fits several Wikidata items, the item is used only if exactly one of them has no left/right in its label (the muscle itself, not its sided copies); otherwise it is NOT used (see the report), so a wrong match is never shown.
import fs from 'node:fs';
import path from 'node:path';

const OUT = 'public/data-wikidata';
const UA = 'Vesalio-import/1.0 (https://github.com/PwndAtomic/Vesalio; education only)';
const ENDPOINT = 'https://query.wikidata.org/sparql';
const FIELDS = ['origin', 'insertion', 'innervatedBy', 'arterialSupply', 'action'];
const PROPS = { origin: 'P3490', insertion: 'P3491', innervatedBy: 'P3189', arterialSupply: 'P2286', action: 'P3310' };
const REVERSE = { innervates: 'P3190' }; // nerve -> muscle: turned around into innervatedBy
const META = { source: 'Wikidata', license: 'CC0-1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', commercialUse: true, modificationAllowed: true, attributionRequired: false, verified: false };

export const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\.(l|r)$/i, '').replace(/\b(dexter|dextra|dextrum|sinister|sinistra|sinistrum|left|right|of the|of)\b/g, ' ')
  .replace(/^(musculus|m)\s+/, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Order-free key: "abductor brevis pollicis" and "abductor pollicis brevis muscle" get the same key. */
export const key = (x) => norm(x).replace(/\b(muscle|muscles)\b/g, ' ').split(' ').filter(Boolean).sort().join(' ');
// not a whole muscle: fasciae, bursae, tendons, sheaths, septa, laminae and parts/bellies/heads (these are not matched to a whole-muscle item)
export const NOT_WHOLE = /^(fascia|bursa|vagina|septum|lamina|tendo|retinaculum|aponeurosis|ligamentum|pars|venter|caput|membrana|trochlea|arcus|tela|galea)\b/;

/** All {id, latin, name?} objects anywhere in a data file (the shape of our data files is not assumed). */
export function collect(node, out = []) {
  if (Array.isArray(node)) { for (const n of node) collect(n, out); return out; }
  if (node && typeof node === 'object') {
    if (typeof node.id === 'string' && typeof node.latin === 'string') out.push({ id: node.id, latin: node.latin, english: typeof node.english === 'string' ? node.english : (typeof node.name === 'string' ? node.name : '') });
    for (const v of Object.values(node)) if (v && typeof v === 'object') collect(v, out);
  }
  return out;
}

async function sparql(query) {
  for (let n = 1; n <= 4; n++) {
    try {
      const res = await fetch(ENDPOINT + '?format=json&query=' + encodeURIComponent(query), { headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return (await res.json()).results.bindings;
    } catch (e) { console.log('query failed (' + e.message + '), try ' + n + ' of 4'); await new Promise((r) => setTimeout(r, 8000 * n)); }
  }
  throw new Error('Wikidata does not answer');
}

const q = (prop) => `SELECT ?item ?ila ?ien ?t ?tla ?ten WHERE {
  ?item wdt:${prop} ?t .
  OPTIONAL { ?item rdfs:label ?ila FILTER(lang(?ila) = "la") }
  OPTIONAL { ?item rdfs:label ?ien FILTER(lang(?ien) = "en") }
  OPTIONAL { ?t rdfs:label ?tla FILTER(lang(?tla) = "la") }
  OPTIONAL { ?t rdfs:label ?ten FILTER(lang(?ten) = "en") }
}`;
const qid = (u) => (u && u.value ? u.value.split('/').pop() : '');
const val = (b) => (b && b.value) || '';

async function main() {
  const mine = [];
  for (const f of ['data/muscles.json']) {
    if (!fs.existsSync(f)) { console.log('missing: ' + f); continue; }
    collect(JSON.parse(fs.readFileSync(f, 'utf8')), mine);
  }
  console.log('our muscles: ' + mine.length);
  if (!mine.length) throw new Error('no muscles with "id" and "latin" found in data/muscles.json');

  // per Wikidata item: names and statements
  const items = new Map(); // qid -> { la, en, origin:[], insertion:[], innervatedBy:[], arterialSupply:[], action:[] }
  const get = (id, la, en) => { let it = items.get(id); if (!it) items.set(id, (it = { la: '', en: '', origin: [], insertion: [], innervatedBy: [], arterialSupply: [], action: [] })); if (la && !it.la) it.la = la; if (en && !it.en) it.en = en; return it; };
  const target = (b) => ({ q: qid(b.t), la: val(b.tla), en: val(b.ten) });
  for (const [field, prop] of Object.entries(PROPS)) {
    const rows = await sparql(q(prop));
    console.log(field + ' (' + prop + '): ' + rows.length + ' statements');
    for (const b of rows) get(qid(b.item), val(b.ila), val(b.ien))[field].push(target(b));
  }
  for (const [field, prop] of Object.entries(REVERSE)) {
    const rows = await sparql(q(prop)); // ?item innervates ?t  => ?t is innervated by ?item
    console.log(field + ' (' + prop + '): ' + rows.length + ' statements');
    for (const b of rows) get(qid(b.t), val(b.tla), val(b.ten)).innervatedBy.push({ q: qid(b.item), la: val(b.ila), en: val(b.ien) });
  }

  // name index: order-free name key -> set of items (Latin and English labels)
  const index = new Map();
  for (const [id, it] of items) for (const n of [it.la, it.en]) { const k = key(n); if (!k) continue; if (!index.has(k)) index.set(k, new Set()); index.get(k).add(id); }

  const entries = {};
  let matched = 0, ambiguous = 0, none = 0, notWhole = 0, resolved = 0;
  const amb = new Set(), miss = new Set();
  const SIDED = /\b(left|right|sinister|sinistra|sinistrum|dexter|dextra|dextrum)\b/i;
  const isSided = (it) => SIDED.test(it.la) || SIDED.test(it.en);
  const stmts = (id) => { const it = items.get(id); return FIELDS.reduce((n, f) => n + it[f].length, 0); };
  for (const m of mine) {
    const nl = norm(m.latin);
    if (NOT_WHOLE.test(nl) || NOT_WHOLE.test(norm(m.english))) { notWhole++; continue; }
    const keys = [key(m.latin), key(m.english)].filter(Boolean);
    const hit = new Set();
    for (const k of keys) for (const id of index.get(k) || []) hit.add(id);
    if (hit.size === 0) { none++; miss.add(m.latin); continue; }
    // several items with the same name: Wikidata has the muscle itself plus separate left and right items; use the one whose label has no left/right, only if exactly one does
    let pick = [...hit];
    if (pick.length > 1) { const generic = pick.filter((i) => !isSided(items.get(i))); if (generic.length === 1) { pick = generic; resolved++; } }
    if (pick.length > 1) { ambiguous++; amb.add(m.latin + ' -> ' + pick.map((i) => i + ' "' + (items.get(i).en || items.get(i).la) + '" (' + stmts(i) + ')').join(', ')); continue; }
    const id = pick[0], it = items.get(id);
    const dedupe = (a) => { const s = new Set(); return a.filter((x) => (s.has(x.q) ? false : s.add(x.q))); };
    entries[m.id] = { wikidata: id, ...Object.fromEntries(FIELDS.map((f) => [f, dedupe(it[f])])), ...META };
    matched++;
  }
  fs.mkdirSync(OUT, { recursive: true });
  const doc = { schema: 1, retrieved: new Date().toISOString().slice(0, 10), ...META, note: 'Matched by name only; verified:false means nobody has checked it.', entries };
  fs.writeFileSync(path.join(OUT, 'muscles.json'), JSON.stringify(doc));
  const withData = Object.values(entries).filter((e) => FIELDS.some((f) => e[f].length)).length;
  const perField = FIELDS.map((f) => `${f} ${Object.values(entries).filter((e) => e[f].length).length}`).join(', ');
  const report = [
    '# Wikidata import', '', `Retrieved: ${doc.retrieved}. Source: Wikidata, CC0 1.0. Properties: P3490 origin, P3491 insertion, P3189 innervated by, P3190 innervates, P2286 arterial supply, P3310 muscle action.`, '',
    `- Our muscles: ${mine.length}`, `- Matched to exactly one Wikidata item: ${matched} (of which with at least one statement: ${withData})`, `- Entries that have a value, per field: ${perField}`, `- Of those, name matched several items, exactly one without left/right in its label (used): ${resolved}`, `- Name matches several items and none or more than one is side-free (not used): ${ambiguous}`, `- Not a whole muscle (fascia, bursa, tendon, sheath, part, belly, head; not matched): ${notWhole}`, `- No match: ${none}`, '',
    '## Ambiguous (first 60)', ...[...amb].slice(0, 60).map((x) => '- ' + x), '', '## No match (first 80)', ...[...miss].slice(0, 80).map((x) => '- ' + x), '',
  ].join('\n');
  fs.writeFileSync(path.join(OUT, 'report.md'), report);
  console.log(report);
}

if (process.argv[1] && process.argv[1].endsWith('wikidata-import.mjs')) main().catch((e) => { console.error(e); process.exit(1); });
