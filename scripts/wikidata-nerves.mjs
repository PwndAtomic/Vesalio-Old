// Wikidata import for NERVES (step 2 of the source strategy). Reads, for every nerve of ours that can be matched by name:
//   anatomical branch of (P3261), has anatomical branch (P3262), part of (P361) and innervates (P3190).
// It also builds the two-way links between nerves and muscles: which muscles a nerve innervates, and which nerve innervates a muscle (same side only).
// Not available in Wikidata, so NOT imported (and never filled in from memory): nerve roots, sensory innervation, course and clinical relevance.
// Runs in GitHub Actions after the muscle import (it reads public/data-wikidata/muscles.json). Writes public/data-wikidata/nerves.json and report-nerves.md.
// Properties checked on wikidata.org: P3261, P3262, P3190 (Wikidata:WikiProject Medicine/Properties), P361 part of and P3982 TA98 Latin term (abbreviated, e.g. "n. medianus").
// Nerve items are found as instance OR subclass of nerve (Q9620): the median nerve, for example, is an instance of "class of anatomical entity" and a subclass of nerve.
// Note: in Wikidata "anatomical branch of" (P3261) names the main stem(s) a nerve is formed from (for the median nerve: its lateral and medial root), not the plexus; "part of" (P361) is where a plexus would show up.
import fs from 'node:fs';
import path from 'node:path';
import { norm } from './wikidata-import.mjs';

const OUT = 'public/data-wikidata';
const UA = 'Vesalio-import/1.0 (https://github.com/PwndAtomic/Vesalio; education only)';
const ENDPOINT = 'https://query.wikidata.org/sparql';
const FIELDS = ['branchOf', 'branches', 'partOf', 'innervates'];
const PROPS = { branchOf: 'P3261', branches: 'P3262', partOf: 'P361', innervates: 'P3190' };
const META = { source: 'Wikidata', license: 'CC0-1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', commercialUse: true, modificationAllowed: true, attributionRequired: false, verified: false };
const NERVE_LIKE = /^\(?\s*(nervus|nervi|ramus|rami|radix|radices|plexus|ganglion|ganglia|truncus|fasciculus nervi)\b/i;
const IS_NERVE = '?item (wdt:P31|wdt:P279)/wdt:P279* wd:Q9620 .'; // instance of nerve, subclass of nerve, or a subclass of any subclass of nerve

const ABBR = { n: 'nervus', nn: 'nervi', r: 'ramus', rr: 'rami' };
const DROP = new Set(['nervus', 'nervi', 'nerve', 'nerves']);
/** Order-free name key for nerves: "Nervus abducens (VI)", "n. abducens" (TA98 form) and "abducens nerve" lose the word nervus/nerve, the Roman numeral in brackets and the n./r. abbreviations; side words and .l/.r are removed by norm(). */
export const nerveKey = (x) => norm(String(x || '').replace(/\s*\(\s*[ivx]+\s*\)\s*/gi, ' ')).split(' ').filter(Boolean).map((w) => ABBR[w] ?? w).filter((w) => !DROP.has(w)).sort().join(' ');

export function collectSided(node, out = []) {
  if (Array.isArray(node)) { for (const n of node) collectSided(n, out); return out; }
  if (node && typeof node === 'object') {
    if (typeof node.id === 'string' && typeof node.latin === 'string') {
      const side = node.side === 'dexter' || node.side === 'sinister' || node.side === 'midline' ? node.side : /\.r$/i.test(node.latin) ? 'dexter' : /\.l$/i.test(node.latin) ? 'sinister' : 'midline';
      out.push({ id: node.id, latin: node.latin, english: typeof node.english === 'string' ? node.english : (typeof node.name === 'string' ? node.name : ''), side });
    }
    for (const v of Object.values(node)) if (v && typeof v === 'object') collectSided(v, out);
  }
  return out;
}
const sameSide = (a, b) => a === 'midline' || b === 'midline' || a === b;

/** Pairs nerve and muscle structures that belong together (same side, or a midline structure), from the two Wikidata item numbers. */
export function buildLinks(nerves, muscles, nerveQ, muscleQ, innervatesOf, innervatedByOf) {
  // nerves: [{id, side}], muscles: [{id, side}]; nerveQ/muscleQ: id -> Q; innervatesOf: nerveQ -> Set(muscleQ); innervatedByOf: muscleQ -> Set(nerveQ)
  const pairs = new Set();
  for (const n of nerves) for (const m of muscles) {
    const nq = nerveQ[n.id], mq = muscleQ[m.id];
    if (!nq || !mq || !sameSide(n.side, m.side)) continue;
    if (innervatesOf.get(nq)?.has(mq) || innervatedByOf.get(mq)?.has(nq)) pairs.add(n.id + '\u0000' + m.id);
  }
  const nerveMuscles = {}, muscleNerves = {};
  for (const p of pairs) { const [n, m] = p.split('\u0000'); (nerveMuscles[n] ??= []).push(m); (muscleNerves[m] ??= []).push(n); }
  return { nerveMuscles, muscleNerves };
}

/** Asks Wikidata. An answer that is cut off (invalid JSON, seen at 128 KB) is asked again; small queries are far less likely to be cut off than one huge one. */
async function sparql(query) {
  for (let n = 1; n <= 4; n++) {
    try {
      const res = await fetch(ENDPOINT + '?format=json&query=' + encodeURIComponent(query), { headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = await res.text();
      let json;
      try { json = JSON.parse(text); } catch { throw new Error('the answer was cut off after ' + text.length + ' characters'); }
      await new Promise((r) => setTimeout(r, 250));
      return json.results.bindings;
    } catch (e) { console.log('query failed (' + e.message + '), try ' + n + ' of 4'); await new Promise((r) => setTimeout(r, 8000 * n)); }
  }
  throw new Error('Wikidata does not answer');
}
const chunks = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n)); return out; };
const q = (prop) => `SELECT ?item ?ila ?ien ?t ?tla ?ten WHERE {
  ${IS_NERVE}
  ?item wdt:${prop} ?t .
  OPTIONAL { ?item rdfs:label ?ila FILTER(lang(?ila) = "la") }
  OPTIONAL { ?item rdfs:label ?ien FILTER(lang(?ien) = "en") }
  OPTIONAL { ?t rdfs:label ?tla FILTER(lang(?tla) = "la") }
  OPTIONAL { ?t rdfs:label ?ten FILTER(lang(?ten) = "en") }
}`;
const qid = (u) => (u && u.value ? u.value.split('/').pop() : '');
const val = (b) => (b && b.value) || '';

async function main() {
  const readJson = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null);
  const nerves = collectSided(readJson('data/nerves.json') ?? []);
  const muscles = collectSided(readJson('data/muscles.json') ?? []);
  const mpack = readJson(path.join(OUT, 'muscles.json'));
  console.log('our nerves: ' + nerves.length + ', our muscles: ' + muscles.length + ', muscle entries from Wikidata: ' + (mpack ? Object.keys(mpack.entries).length : 0));
  if (!nerves.length) throw new Error('no nerves with "id" and "latin" found in data/nerves.json');

  const items = new Map();
  const get = (id, la, en) => { let it = items.get(id); if (!it) items.set(id, (it = { la: '', en: '', ta: [], branchOf: [], branches: [], partOf: [], innervates: [] })); if (la && !it.la) it.la = la; if (en && !it.en) it.en = en; return it; };
  for (const [field, prop] of Object.entries(PROPS)) {
    const rows = await sparql(q(prop));
    console.log(field + ' (' + prop + '): ' + rows.length + ' statements');
    for (const b of rows) get(qid(b.item), val(b.ila), val(b.ien))[field].push({ q: qid(b.t), la: val(b.tla), en: val(b.ten) });
  }
  // TA98 Latin terms (P3982) of the nerve items found above: another name to match on. Asked for the items we have, 100 at a time.
  let taRows = 0, taUsed = 0;
  for (const chunk of chunks([...items.keys()], 100)) {
    const rows = await sparql(`SELECT ?item ?ta WHERE { VALUES ?item { ${chunk.map((x) => 'wd:' + x).join(' ')} } ?item wdt:P3982 ?ta }`);
    taRows += rows.length;
    for (const b of rows) { const it = items.get(qid(b.item)); if (it && val(b.ta)) { it.ta.push(val(b.ta)); taUsed++; } }
  }
  console.log('nerve items with statements: ' + items.size + '; TA98 Latin terms (P3982): ' + taRows + ' rows, ' + taUsed + ' used');

  const index = new Map();
  for (const [id, it] of items) for (const n of [it.la, it.en, ...it.ta]) { const k = nerveKey(n); if (!k) continue; if (!index.has(k)) index.set(k, new Set()); index.get(k).add(id); }
  const SIDED = /\b(left|right|sinister|sinistra|sinistrum|dexter|dextra|dextrum)\b/i;
  const isSided = (it) => SIDED.test(it.la) || SIDED.test(it.en);
  const dedupe = (a) => { const s = new Set(); return a.filter((x) => (s.has(x.q) ? false : s.add(x.q))); };

  const entries = {}, nerveQ = {}, missNerve = new Set(), missOther = new Set(), amb = new Set();
  let ambiguous = 0, none = 0, nerveLike = 0;
  for (const n of nerves) {
    const like = NERVE_LIKE.test(n.latin);
    if (like) nerveLike++;
    const k = nerveKey(n.latin), k2 = nerveKey(n.english);
    const hit = new Set([...(index.get(k) ?? []), ...(k2 ? index.get(k2) ?? [] : [])]);
    if (hit.size === 0) { none++; (like ? missNerve : missOther).add(n.latin); continue; }
    let pick = [...hit];
    if (pick.length > 1) { const generic = pick.filter((i) => !isSided(items.get(i))); if (generic.length === 1) pick = generic; }
    if (pick.length > 1) { ambiguous++; amb.add(n.latin + ' -> ' + pick.join(', ')); continue; }
    const it = items.get(pick[0]);
    nerveQ[n.id] = pick[0];
    entries[n.id] = { wikidata: pick[0], ...Object.fromEntries(FIELDS.map((f) => [f, dedupe(it[f])])), muscles: [], ...META };
  }

  // two-way links with the muscles imported earlier
  const muscleQ = {}, innervatedByOf = new Map(), innervatesOf = new Map();
  if (mpack) for (const [id, e] of Object.entries(mpack.entries)) { muscleQ[id] = e.wikidata; innervatedByOf.set(e.wikidata, new Set((e.innervatedBy ?? []).map((r) => r.q))); }
  for (const [id, it] of items) innervatesOf.set(id, new Set(it.innervates.map((r) => r.q)));
  const { nerveMuscles, muscleNerves } = buildLinks(nerves, muscles, nerveQ, muscleQ, innervatesOf, innervatedByOf);
  for (const [nid, list] of Object.entries(nerveMuscles)) if (entries[nid]) entries[nid].muscles = list.sort();
  for (const m of Object.keys(muscleNerves)) muscleNerves[m].sort();

  fs.mkdirSync(OUT, { recursive: true });
  const doc = { schema: 1, retrieved: new Date().toISOString().slice(0, 10), ...META, note: 'Matched by name only; verified:false means nobody has checked it. No nerve roots, sensory areas, course or clinical notes: Wikidata does not have them.', entries, muscleNerves };
  fs.writeFileSync(path.join(OUT, 'nerves.json'), JSON.stringify(doc));
  const matched = Object.keys(entries).length;
  const matchedLike = nerves.filter((n) => entries[n.id] && NERVE_LIKE.test(n.latin)).length;
  const perField = [...FIELDS, 'muscles'].map((f) => `${f} ${Object.values(entries).filter((e) => e[f].length).length}`).join(', ');
  const report = [
    '# Wikidata import: nerves', '', `Retrieved: ${doc.retrieved}. Source: Wikidata, CC0 1.0. Properties: P3261 anatomical branch of, P3262 has anatomical branch, P361 part of, P3190 innervates; names also from P3982 TA98 Latin term.`, '',
    `- Nerve items in Wikidata with at least one of these statements: ${items.size}`,
    `- Structures in the nerve layer: ${nerves.length} (of which with a nerve-like name: Nervus, Ramus, Radix, Plexus, Ganglion, Truncus: ${nerveLike}; the rest is brain, eye and ear structures). Left and right count separately; the lists below show each name once.`,
    `- Matched to exactly one Wikidata item: ${matched} (nerve-like names: ${matchedLike} of ${nerveLike})`, `- Entries that have a value, per field: ${perField}`, `- Name matches several items (not used): ${ambiguous}`, `- No match: ${none} (nerve-like names: ${missNerve.size}, other: ${missOther.size}; each name once)`,
    `- Nerve-muscle links (same side): ${Object.values(nerveMuscles).reduce((n, a) => n + a.length, 0)}; nerves with at least one muscle: ${Object.keys(nerveMuscles).length}; muscles with at least one nerve: ${Object.keys(muscleNerves).length}`, '',
    '## Ambiguous (first 60)', ...[...amb].slice(0, 60).map((x) => '- ' + x), '', '## No match, nerve-like names (first 120)', ...[...missNerve].slice(0, 120).map((x) => '- ' + x), '', '## No match, other (first 40)', ...[...missOther].slice(0, 40).map((x) => '- ' + x), '',
  ].join('\n');
  fs.writeFileSync(path.join(OUT, 'report-nerves.md'), report);
  console.log(report);
}

if (process.argv[1] && path.basename(process.argv[1]) === 'wikidata-nerves.mjs') main().catch((e) => { console.error(e); process.exit(1); });
