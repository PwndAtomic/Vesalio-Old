// Tests for the bone/joint/ligament/muscle links (src/renderer/skeletonLinks.ts) and for the shipped file public/data-wikidata/skeleton.json. Run with: npm test
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'osteo-sl-'));
await build({ entryPoints: { links: 'src/renderer/skeletonLinks.ts' }, bundle: true, format: 'esm', platform: 'node', outdir: out, outExtension: { '.js': '.mjs' }, logLevel: 'silent' });
const L = await import(pathToFileURL(path.join(out, 'links.mjs')).href);

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };
const raw = (o = {}) => ({ license: 'CC0-1.0', retrieved: '2026-12-27', ligamentBones: { 'l.acl': ['b.fem', 'b.tib'] }, boneLigaments: { 'b.fem': ['l.acl'], 'b.tib': ['l.acl'] }, ligamentJoints: { 'l.acl': ['j.knee'] }, jointLigaments: { 'j.knee': ['l.acl', 'l.pcl'] },
  muscleBones: { 'm.rf': [{ id: 'b.pel', role: 'origin' }, { id: 'b.tib', role: 'insertion' }] }, boneMuscles: { 'b.pel': [{ id: 'm.rf', role: 'origin' }], 'b.tib': [{ id: 'm.rf', role: 'insertion' }] }, muscleJoints: { 'm.rf': ['j.knee'] }, jointMuscles: { 'j.knee': ['m.rf'] }, ...o });
const layers = { 'b.fem': 'skeleton', 'b.tib': 'skeleton', 'b.pel': 'skeleton', 'l.acl': 'ligaments', 'l.pcl': 'ligaments', 'j.knee': 'joints', 'm.rf': 'muscles' };
const members = { 'j.knee': ['b.fem', 'b.tib', 'l.acl', 'l.ghost'] };
const local = { has: (id) => id in layers, layerOf: (id) => layers[id], membersOf: (id) => members[id] ?? [], jointsOf: (id) => Object.entries(members).filter(([, m]) => m.includes(id)).map(([j]) => j) };
const pack = L.validateSkeletonPack(raw());
const byKey = (g) => Object.fromEntries(g.map((x) => [x.key, x]));

await test('pack: only CC0, lists are cleaned, unknown roles are dropped', () => {
  assert.equal(L.validateSkeletonPack(null), null); assert.equal(L.validateSkeletonPack('x'), null); assert.equal(L.validateSkeletonPack(raw({ license: 'CC-BY-SA-4.0' })), null);
  const p = L.validateSkeletonPack(raw({ boneLigaments: { 'b.fem': ['l.acl', 7, ''], 'b.x': 'no' }, boneMuscles: { 'b.pel': [{ id: 'm.rf', role: 'weird' }, { id: 5 }, null] } }));
  assert.deepEqual(p.boneLigaments, { 'b.fem': ['l.acl'] }); assert.deepEqual(p.boneMuscles, { 'b.pel': [{ id: 'm.rf', role: undefined }] });
  assert.deepEqual(L.validateSkeletonPack({ license: 'CC0-1.0' }).muscleBones, {});
});
await test('bone: muscles with their role, ligaments, and the joints it belongs to (from the model)', () => {
  const g = byKey(L.linkGroups('skeleton', 'b.tib', pack, local));
  assert.deepEqual(g.muscles.items, [{ id: 'm.rf', role: 'insertion' }]); assert.equal(g.muscles.source, 'wikidata');
  assert.deepEqual(g.ligaments.items.map((i) => i.id), ['l.acl']); assert.deepEqual(g.joints.items.map((i) => i.id), ['j.knee']); assert.equal(g.joints.source, 'model');
});
await test('joint: bones from the model, ligaments from both (source both), muscles from Wikidata, unknown structures left out', () => {
  const g = byKey(L.linkGroups('joints', 'j.knee', pack, local));
  assert.deepEqual(g.bones.items.map((i) => i.id), ['b.fem', 'b.tib']); assert.equal(g.bones.source, 'model');
  assert.deepEqual(g.ligaments.items.map((i) => i.id).sort(), ['l.acl', 'l.pcl']); assert.equal(g.ligaments.source, 'both');
  assert.deepEqual(g.muscles.items.map((i) => i.id), ['m.rf']); assert.equal(g.muscles.source, 'wikidata');
});
await test('muscle: bones with role and the joint it acts on; ligament: bones and joints (model and Wikidata)', () => {
  const m = byKey(L.linkGroups('muscles', 'm.rf', pack, local));
  assert.deepEqual(m.bones.items, [{ id: 'b.pel', role: 'origin' }, { id: 'b.tib', role: 'insertion' }]); assert.deepEqual(m.joints.items.map((i) => i.id), ['j.knee']);
  const l = byKey(L.linkGroups('ligaments', 'l.acl', pack, local));
  assert.deepEqual(l.bones.items.map((i) => i.id), ['b.fem', 'b.tib']); assert.deepEqual(l.joints.items.map((i) => i.id), ['j.knee']); assert.equal(l.joints.source, 'both');
});
await test('Wikidata off or missing: only the model links remain; other layers and empty results give nothing', () => {
  const g = L.linkGroups('joints', 'j.knee', null, local);
  assert.deepEqual(g.map((x) => x.key), ['bones', 'ligaments']); assert.deepEqual(g[1].items.map((i) => i.id), ['l.acl']); assert.equal(g[1].source, 'model');
  assert.deepEqual(L.linkGroups('muscles', 'm.rf', null, local), []); assert.deepEqual(L.linkGroups('nerves', 'n.x', pack, local), []); assert.deepEqual(L.linkGroups('skeleton', 'b.fem', L.validateSkeletonPack(raw({ boneMuscles: {} })), local).map((x) => x.key), ['ligaments', 'joints']);
});
await test('texts exist in both languages', () => {
  for (const k of Object.keys(L.LINK_TEXT.nl)) assert.ok(L.LINK_TEXT.nl[k] && L.LINK_TEXT.en[k], k);
  assert.deepEqual(Object.keys(L.LINK_TEXT.nl), Object.keys(L.LINK_TEXT.en));
});
await test('loading: the local file is read once, a missing file gives null', async () => {
  const urls = []; globalThis.fetch = async (u) => { urls.push(String(u)); return { ok: true, json: async () => raw() }; };
  L.resetSkeletonCache(); const [a, b] = await Promise.all([L.loadSkeleton(), L.loadSkeleton()]); await L.loadSkeleton();
  assert.deepEqual(urls, ['data-wikidata/skeleton.json']); assert.equal(a, b); assert.ok(a.boneLigaments['b.fem']);
  globalThis.fetch = async () => ({ ok: false }); L.resetSkeletonCache(); assert.equal(await L.loadSkeleton(), null);
  globalThis.fetch = async () => { throw new Error('offline'); }; L.resetSkeletonCache(); assert.equal(await L.loadSkeleton(), null);
});

// ---- the shipped file (skipped when the import has not run yet)
const file = 'public/data-wikidata/skeleton.json';
const ids = (f) => { const s = new Set(); const walk = (n) => { if (Array.isArray(n)) n.forEach(walk); else if (n && typeof n === 'object') { if (typeof n.id === 'string') s.add(n.id); Object.values(n).forEach((v) => { if (v && typeof v === 'object') walk(v); }); } }; walk(JSON.parse(fs.readFileSync(f, 'utf8'))); return s; };
if (fs.existsSync(file)) {
  const rawFile = JSON.parse(fs.readFileSync(file, 'utf8')); const p = L.validateSkeletonPack(rawFile);
  await test('shipped skeleton file: valid CC0 pack, not marked verified', () => {
    assert.ok(p, 'not a valid pack'); assert.equal(rawFile.verified, false);
    assert.ok(Object.keys(p.boneMuscles).length > 20 && Object.keys(p.boneLigaments).length > 20, 'very few links');
    for (const k of ['ligamentBones', 'boneLigaments', 'ligamentJoints', 'jointLigaments', 'muscleJoints', 'jointMuscles', 'muscleBones', 'boneMuscles']) assert.equal(Object.keys(p[k]).length, Object.keys(rawFile[k]).length, k + ': entries were dropped by validation');
  });
  const need = ['data/skeleton.json', 'data/ligaments.json', 'data/joints.json', 'data/muscles.json'];
  if (need.every((f) => fs.existsSync(f))) {
    await test('shipped skeleton file: every id exists in our data, links go both ways, left stays with left', () => {
      const bones = ids(need[0]), ligs = ids(need[1]), joints = ids(need[2]), muscles = ids(need[3]); const all = new Set([...bones, ...ligs, ...joints, ...muscles]);
      const unknown = new Set();
      for (const k of ['ligamentBones', 'boneLigaments', 'ligamentJoints', 'jointLigaments', 'muscleJoints', 'jointMuscles']) for (const [a, list] of Object.entries(p[k])) for (const x of [a, ...list]) if (!all.has(x)) unknown.add(x);
      for (const k of ['muscleBones', 'boneMuscles']) for (const [a, list] of Object.entries(p[k])) for (const x of [a, ...list.map((i) => i.id)]) if (!all.has(x)) unknown.add(x);
      assert.equal(unknown.size, 0, 'unknown ids: ' + [...unknown].slice(0, 5).join(', '));
      const back = (fwd, rev) => { for (const [a, list] of Object.entries(p[fwd])) for (const b of list) assert.ok((p[rev][b] ?? []).includes(a), rev + ' misses ' + a + ' for ' + b); };
      back('ligamentBones', 'boneLigaments'); back('boneLigaments', 'ligamentBones'); back('ligamentJoints', 'jointLigaments'); back('jointLigaments', 'ligamentJoints'); back('muscleJoints', 'jointMuscles'); back('jointMuscles', 'muscleJoints');
      for (const [m, list] of Object.entries(p.muscleBones)) for (const { id } of list) assert.ok((p.boneMuscles[id] ?? []).some((i) => i.id === m), 'boneMuscles misses ' + m + ' for ' + id);
      const sideOf = (id) => (/\.dexter$|\.r$/i.test(id) ? 'r' : /\.sinister$|\.l$/i.test(id) ? 'l' : '');
      let crossed = 0; for (const [a, list] of Object.entries(p.ligamentBones)) for (const b of list) if (sideOf(a) && sideOf(b) && sideOf(a) !== sideOf(b)) crossed++;
      assert.equal(crossed, 0, crossed + ' ligament-bone links cross from left to right');
      const n = (o) => Object.keys(o).length;
      console.log(`     bones with a muscle ${n(p.boneMuscles)}, with a ligament ${n(p.boneLigaments)}; joints with a muscle ${n(p.jointMuscles)}, with a ligament ${n(p.jointLigaments)}`);
    });
  }
}
fs.rmSync(out, { recursive: true, force: true });
console.log(passed + ' skeleton-link tests passed');
