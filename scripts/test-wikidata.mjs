// Tests for the Wikidata blocks in the info panel (src/renderer/wikidata.ts) and for the shipped data files. Run with: npm test
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'osteo-wd-'));
await build({ entryPoints: { wikidata: 'src/renderer/wikidata.ts' }, bundle: true, format: 'esm', platform: 'node', outdir: out, outExtension: { '.js': '.mjs' }, logLevel: 'silent' });
const W = await import(pathToFileURL(path.join(out, 'wikidata.mjs')).href);

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };
const ref = (q, la = '', en = '') => ({ q, la, en });
const entry = (o = {}) => ({ wikidata: 'Q526403', license: 'CC0-1.0', origin: [ref('Q1', '', 'lateral epicondyle')], insertion: [], innervatedBy: [], arterialSupply: [], action: [], ...o });
const pack = (entries, o = {}) => ({ license: 'CC0-1.0', retrieved: '2026-12-27', entries, ...o });
const nentry = (o = {}) => ({ wikidata: 'Q1364876', license: 'CC0-1.0', branchOf: [], partOf: [], branches: [ref('Q9', '', 'anterior interosseous nerve')], innervates: [], muscles: [], ...o });
const npack = (entries, muscleNerves = {}, o = {}) => ({ license: 'CC0-1.0', retrieved: '2026-12-27', entries, muscleNerves, ...o });

await test('badge says exactly what the source is', () => {
  assert.equal(W.WD_BADGE.nl, 'Wikidata · CC0 · Niet anatomisch geverifieerd');
  assert.equal(W.WD_BADGE.en, 'Wikidata · CC0 · Not anatomically verified');
});
await test('pack: only CC0 data is accepted, bad entries are dropped', () => {
  assert.equal(W.validatePack(null), null); assert.equal(W.validatePack('x'), null); assert.equal(W.validatePack({ entries: {} }), null);
  assert.equal(W.validatePack(pack({}, { license: 'CC-BY-SA-4.0' })), null);
  const p = W.validatePack(pack({ ok: entry(), badq: entry({ wikidata: 'javascript:1' }), nc: entry({ license: 'CC-BY-NC-4.0' }), junk: 5, 'q-x': entry({ origin: [ref('Q9x'), ref('Q7', 'Origo x')] }) }));
  assert.deepEqual(Object.keys(p.entries).sort(), ['ok', 'q-x']); assert.deepEqual(p.entries['q-x'].origin, [ref('Q7', 'Origo x')]);
});
await test('names: Latin first, then English, then the item number', () => {
  assert.equal(W.refLabel(ref('Q1', 'Olecranon', 'olecranon')), 'Olecranon'); assert.equal(W.refLang(ref('Q1', 'Olecranon', 'olecranon')), 'la');
  assert.equal(W.refLabel(ref('Q1', '', 'olecranon')), 'olecranon'); assert.equal(W.refLang(ref('Q1', '', 'olecranon')), 'en'); assert.equal(W.refLabel(ref('Q1')), 'Q1');
});
await test('links go only to wikidata.org items', () => {
  assert.equal(W.wikidataUrl('Q526403'), 'https://www.wikidata.org/wiki/Q526403');
  for (const bad of ['', 'q1', 'Q0', 'Q1/../x', 'javascript:alert(1)', 'https://evil.example/Q1', 'Q12 ']) assert.equal(W.wikidataUrl(bad), null, bad);
});
await test('empty fields are hidden and duplicates are merged', () => {
  const e = W.validatePack(pack({ a: entry({ origin: [ref('Q1', 'A'), ref('Q1', 'A'), ref('Q2', 'B')], insertion: [], innervatedBy: [ref('Q3', '', 'nerve')] }) })).entries.a;
  const v = W.visibleFields(e); assert.deepEqual(v.map((x) => x.field), ['origin', 'innervatedBy']); assert.equal(v[0].refs.length, 2);
  assert.deepEqual(W.visibleFields(W.validatePack(pack({ b: entry({ origin: [] }) })).entries.b), []);
});
await test('all five muscle fields are read, shown in a fixed order, and older files without the new fields still work', () => {
  const full = W.validatePack(pack({ a: entry({ action: [ref('Q5', '', 'extension of the elbow joint')], arterialSupply: [ref('Q4', '', 'deep brachial artery')], innervatedBy: [ref('Q3', '', 'radial nerve')], insertion: [ref('Q2', 'Olecranon')] }) })).entries.a;
  assert.deepEqual(W.visibleFields(full).map((x) => x.field), ['origin', 'insertion', 'innervatedBy', 'arterialSupply', 'action']);
  assert.deepEqual(W.WD_FIELDS, ['origin', 'insertion', 'innervatedBy', 'arterialSupply', 'action']);
  const old = W.validatePack({ license: 'CC0-1.0', entries: { x: { wikidata: 'Q1', license: 'CC0-1.0', origin: [ref('Q9', '', 'a')], insertion: [], innervatedBy: [] } } }).entries.x;
  assert.deepEqual(old.action, []); assert.deepEqual(W.visibleFields(old).map((x) => x.field), ['origin']);
  for (const f of W.WD_FIELDS) { assert.ok(W.WD_TEXT.nl[f], 'nl ' + f); assert.ok(W.WD_TEXT.en[f], 'en ' + f); }
  assert.equal(W.WD_TEXT.nl.action, 'Functie'); assert.equal(W.WD_TEXT.nl.arterialSupply, 'Arteriële bloedvoorziening');
});
await test('nerve pack: CC0 only, bad entries dropped, links only to nerves that were kept', () => {
  assert.equal(W.validateNervePack(null), null); assert.equal(W.validateNervePack(npack({}, {}, { license: 'CC-BY-SA-4.0' })), null);
  const p = W.validateNervePack(npack({ 'n.med': nentry({ muscles: ['m.pt', 7, ''] }), 'n.bad': nentry({ wikidata: 'x' }), 'n.nc': nentry({ license: 'CC-BY-NC-4.0' }) }, { 'm.pt': ['n.med', 'n.bad', 'n.nc'], 'm.zero': ['n.bad'], 'm.x': 'no' }));
  assert.deepEqual(Object.keys(p.entries), ['n.med']); assert.deepEqual(p.entries['n.med'].muscles, ['m.pt']); assert.deepEqual(p.muscleNerves, { 'm.pt': ['n.med'] });
  assert.deepEqual(W.validateNervePack({ license: 'CC0-1.0', entries: {} }).muscleNerves, {});
});
await test('nerve fields: fixed order, empty ones hidden, texts in both languages', () => {
  const e = W.validateNervePack(npack({ n: nentry({ partOf: [ref('Q8', '', 'brachial plexus')], innervates: [ref('Q5', '', 'pronator teres muscle'), ref('Q5', '', 'pronator teres muscle')] }) })).entries.n;
  const v = W.visibleNerveFields(e); assert.deepEqual(v.map((x) => x.field), ['partOf', 'branches', 'innervates']); assert.equal(v[2].refs.length, 1);
  for (const f of W.NERVE_FIELDS) { assert.ok(W.NERVE_TEXT.nl[f], 'nl ' + f); assert.ok(W.NERVE_TEXT.en[f], 'en ' + f); }
  for (const k of ['title', 'musclesIn', 'nerveIn', 'markMuscles', 'markNerve', 'clear']) { assert.ok(W.NERVE_TEXT.nl[k] && W.NERVE_TEXT.en[k], k); }
});
await test('setting: on by default, off when stored as 0, storage errors do not break it', () => {
  const mem = (v) => ({ getItem: () => v }); assert.equal(W.readEnabled(mem(null)), true); assert.equal(W.readEnabled(mem('1')), true); assert.equal(W.readEnabled(mem('0')), false);
  assert.equal(W.readEnabled({ getItem() { throw new Error('blocked'); } }), true);
  let saved = ''; W.writeEnabled(false, { setItem: (_k, v) => { saved = v; } }); assert.equal(saved, '0'); W.writeEnabled(true, { setItem: (_k, v) => { saved = v; } }); assert.equal(saved, '1');
  assert.doesNotThrow(() => W.writeEnabled(true, { setItem() { throw new Error('full'); } }));
});
await test('loading: each local file is read once, a missing file gives null', async () => {
  const urls = [];
  globalThis.fetch = async (u) => { urls.push(String(u)); return { ok: true, json: async () => (String(u).includes('nerves') ? npack({ n: nentry() }) : pack({ a: entry() })) }; };
  W.resetWikidataCache();
  const [a, b, c, d] = await Promise.all([W.loadWikidata(), W.loadWikidata(), W.loadNerves(), W.loadNerves()]); await W.loadWikidata(); await W.loadNerves();
  assert.deepEqual(urls.sort(), ['data-wikidata/muscles.json', 'data-wikidata/nerves.json']); assert.equal(a, b); assert.equal(c, d); assert.ok(a.entries.a); assert.ok(c.entries.n);
  globalThis.fetch = async () => ({ ok: false }); W.resetWikidataCache(); assert.equal(await W.loadWikidata(), null); assert.equal(await W.loadNerves(), null);
  globalThis.fetch = async () => { throw new Error('offline'); }; W.resetWikidataCache(); assert.equal(await W.loadWikidata(), null); assert.equal(await W.loadNerves(), null);
});

// ---- the shipped files (skipped when the import has not run yet)
const file = 'public/data-wikidata/muscles.json';
const known = new Set(); const walk = (n) => { if (Array.isArray(n)) n.forEach(walk); else if (n && typeof n === 'object') { if (typeof n.id === 'string') known.add(n.id); Object.values(n).forEach((v) => { if (v && typeof v === 'object') walk(v); }); } };
const knownIds = (f) => { known.clear(); walk(JSON.parse(fs.readFileSync(f, 'utf8'))); return new Set(known); };
if (fs.existsSync(file)) {
  const raw = JSON.parse(fs.readFileSync(file, 'utf8')); const p = W.validatePack(raw);
  await test('shipped muscle file: valid CC0 pack, not marked verified, every entry has something to show', () => {
    assert.ok(p, 'file is not a valid pack'); assert.equal(raw.verified, false);
    const ids = Object.keys(p.entries); assert.ok(ids.length > 100, 'only ' + ids.length + ' entries');
    assert.equal(ids.length, Object.keys(raw.entries).length, 'entries were dropped by validation');
    for (const id of ids) { assert.ok(W.visibleFields(p.entries[id]).length > 0, id + ' has no field'); assert.equal(raw.entries[id].verified, false, id + ' marked verified'); }
  });
  if (fs.existsSync('data/muscles.json')) {
    await test('shipped muscle file: every entry belongs to a structure in data/muscles.json', () => {
      const ids = knownIds('data/muscles.json');
      const missing = Object.keys(p.entries).filter((id) => !ids.has(id)); assert.equal(missing.length, 0, 'unknown ids: ' + missing.slice(0, 5).join(', '));
      const per = Object.fromEntries(W.WD_FIELDS.map((f) => [f, 0])); for (const e of Object.values(p.entries)) for (const f of W.WD_FIELDS) if (e[f].length) per[f]++;
      console.log('     fields filled (of ' + Object.keys(p.entries).length + ' entries): ' + W.WD_FIELDS.map((f) => f + ' ' + per[f]).join(', '));
    });
  }
}
const nfile = 'public/data-wikidata/nerves.json';
if (fs.existsSync(nfile)) {
  const raw = JSON.parse(fs.readFileSync(nfile, 'utf8')); const p = W.validateNervePack(raw);
  await test('shipped nerve file: valid CC0 pack, not marked verified, nothing dropped', () => {
    assert.ok(p, 'file is not a valid pack'); assert.equal(raw.verified, false);
    const ids = Object.keys(p.entries); assert.ok(ids.length > 50, 'only ' + ids.length + ' entries');
    assert.equal(ids.length, Object.keys(raw.entries).length, 'entries were dropped by validation');
    for (const id of ids) assert.equal(raw.entries[id].verified, false, id + ' marked verified');
  });
  if (fs.existsSync('data/nerves.json') && fs.existsSync('data/muscles.json')) {
    await test('shipped nerve file: nerve ids belong to data/nerves.json, muscle ids to data/muscles.json, links go both ways', () => {
      const nerveIds = knownIds('data/nerves.json'), muscleIds = knownIds('data/muscles.json');
      const badN = Object.keys(p.entries).filter((id) => !nerveIds.has(id)); assert.equal(badN.length, 0, 'unknown nerve ids: ' + badN.slice(0, 5).join(', '));
      const badM = Object.keys(p.muscleNerves).filter((id) => !muscleIds.has(id)); assert.equal(badM.length, 0, 'unknown muscle ids: ' + badM.slice(0, 5).join(', '));
      for (const [n, e] of Object.entries(p.entries)) for (const m of e.muscles) { assert.ok(muscleIds.has(m), n + ' lists unknown muscle ' + m); assert.ok((p.muscleNerves[m] ?? []).includes(n), m + ' does not list nerve ' + n + ' back'); }
      for (const [m, list] of Object.entries(p.muscleNerves)) for (const n of list) assert.ok(p.entries[n].muscles.includes(m), n + ' does not list muscle ' + m + ' back');
      console.log('     nerves: ' + Object.keys(p.entries).length + ' entries, ' + Object.values(p.entries).filter((e) => e.muscles.length).length + ' with muscles; muscles with a nerve: ' + Object.keys(p.muscleNerves).length);
    });
  }
}
fs.rmSync(out, { recursive: true, force: true });
console.log(passed + ' wikidata tests passed');
