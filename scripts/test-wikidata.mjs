// Tests for the Wikidata addition in the info panel (src/renderer/wikidata.ts) and for the shipped data file. Run with: npm test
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
await test('all five fields are read, shown in a fixed order, and older files without the new fields still work', () => {
  const full = W.validatePack(pack({ a: entry({ action: [ref('Q5', '', 'extension of the elbow joint')], arterialSupply: [ref('Q4', '', 'deep brachial artery')], innervatedBy: [ref('Q3', '', 'radial nerve')], insertion: [ref('Q2', 'Olecranon')] }) })).entries.a;
  assert.deepEqual(W.visibleFields(full).map((x) => x.field), ['origin', 'insertion', 'innervatedBy', 'arterialSupply', 'action']);
  assert.deepEqual(W.WD_FIELDS, ['origin', 'insertion', 'innervatedBy', 'arterialSupply', 'action']);
  const old = W.validatePack({ license: 'CC0-1.0', entries: { x: { wikidata: 'Q1', license: 'CC0-1.0', origin: [ref('Q9', '', 'a')], insertion: [], innervatedBy: [] } } }).entries.x;
  assert.deepEqual(old.action, []); assert.deepEqual(W.visibleFields(old).map((x) => x.field), ['origin']);
  for (const f of W.WD_FIELDS) { assert.ok(W.WD_TEXT.nl[f], 'nl ' + f); assert.ok(W.WD_TEXT.en[f], 'en ' + f); }
  assert.equal(W.WD_TEXT.nl.action, 'Functie'); assert.equal(W.WD_TEXT.nl.arterialSupply, 'Arteriële bloedvoorziening');
});
await test('setting: on by default, off when stored as 0, storage errors do not break it', () => {
  const mem = (v) => ({ getItem: () => v }); assert.equal(W.readEnabled(mem(null)), true); assert.equal(W.readEnabled(mem('1')), true); assert.equal(W.readEnabled(mem('0')), false);
  assert.equal(W.readEnabled({ getItem() { throw new Error('blocked'); } }), true);
  let saved = ''; W.writeEnabled(false, { setItem: (_k, v) => { saved = v; } }); assert.equal(saved, '0'); W.writeEnabled(true, { setItem: (_k, v) => { saved = v; } }); assert.equal(saved, '1');
  assert.doesNotThrow(() => W.writeEnabled(true, { setItem() { throw new Error('full'); } }));
});
await test('loading: the local file is read once, a missing file gives null', async () => {
  let calls = 0; const urls = [];
  globalThis.fetch = async (u) => { calls++; urls.push(String(u)); return { ok: true, json: async () => pack({ a: entry() }) }; };
  W.resetWikidataCache(); const [a, b] = await Promise.all([W.loadWikidata(), W.loadWikidata()]); await W.loadWikidata();
  assert.equal(calls, 1); assert.equal(a, b); assert.deepEqual(urls, ['data-wikidata/muscles.json']); assert.ok(a.entries.a);
  globalThis.fetch = async () => ({ ok: false }); W.resetWikidataCache(); assert.equal(await W.loadWikidata(), null);
  globalThis.fetch = async () => { throw new Error('offline'); }; W.resetWikidataCache(); assert.equal(await W.loadWikidata(), null);
});

// ---- the shipped file (skipped when the import has not run yet)
const file = 'public/data-wikidata/muscles.json';
if (fs.existsSync(file)) {
  const raw = JSON.parse(fs.readFileSync(file, 'utf8')); const p = W.validatePack(raw);
  await test('shipped file: valid CC0 pack, not marked verified, every entry has something to show', () => {
    assert.ok(p, 'file is not a valid pack'); assert.equal(raw.verified, false);
    const ids = Object.keys(p.entries); assert.ok(ids.length > 100, 'only ' + ids.length + ' entries');
    assert.equal(ids.length, Object.keys(raw.entries).length, 'entries were dropped by validation');
    for (const id of ids) { assert.ok(W.visibleFields(p.entries[id]).length > 0, id + ' has no field'); assert.equal(raw.entries[id].verified, false, id + ' marked verified'); }
  });
  if (fs.existsSync('data/muscles.json')) {
    await test('shipped file: every entry belongs to a structure in data/muscles.json', () => {
      const known = new Set(); const walk = (n) => { if (Array.isArray(n)) n.forEach(walk); else if (n && typeof n === 'object') { if (typeof n.id === 'string') known.add(n.id); Object.values(n).forEach((v) => { if (v && typeof v === 'object') walk(v); }); } };
      walk(JSON.parse(fs.readFileSync('data/muscles.json', 'utf8')));
      const missing = Object.keys(p.entries).filter((id) => !known.has(id)); assert.equal(missing.length, 0, 'unknown ids: ' + missing.slice(0, 5).join(', '));
      const per = Object.fromEntries(W.WD_FIELDS.map((f) => [f, 0])); for (const e of Object.values(p.entries)) for (const f of W.WD_FIELDS) if (e[f].length) per[f]++;
      console.log('     fields filled (of ' + Object.keys(p.entries).length + ' entries): ' + W.WD_FIELDS.map((f) => f + ' ' + per[f]).join(', '));
    });
  }
}
fs.rmSync(out, { recursive: true, force: true });
console.log(passed + ' wikidata tests passed');
