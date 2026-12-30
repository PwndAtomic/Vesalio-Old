// Test of the rules for loading and measuring (src/renderer/extras/perfCore.ts): the TypeScript file is turned into JavaScript with the TypeScript compiler of the project, like scripts/test-data-saver.mjs does.
// Run with: node scripts/test-perf.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const src = fs.readFileSync(new URL('../src/renderer/extras/perfCore.ts', import.meta.url), 'utf8');
const out = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'perf-')), 'perfCore.mjs');
fs.writeFileSync(file, out);
const { budgetFor, pressureOf, preloadVerdict, isBackgroundPreload, percentile, frameStats, retryDelay, retriable, nextLower, trimHistory, inactiveSetPath, validModelHead, addressOf } = await import(pathToFileURL(file).href);

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };
const dev = (o = {}) => ({ memGB: 8, cores: 8, coarse: false, saveData: false, cellular: false, slow: false, ...o });

await test('the triangle budget follows the kind of device', () => {
  assert.equal(budgetFor(dev()).triangles, 9000000);
  assert.equal(budgetFor(dev({ coarse: true })).triangles, 2500000);
  assert.equal(budgetFor(dev({ memGB: 4 })).triangles, 4000000);
  assert.equal(budgetFor(dev({ memGB: 2 })).triangles, 1200000);
  assert.equal(budgetFor(dev({ memGB: 2, coarse: true })).triangles, 1200000);
  assert.equal(budgetFor(dev({ cores: 2 })).triangles, Math.round(9000000 * 0.7));
  assert.equal(budgetFor(dev({ memGB: 0, cores: 0 })).triangles, 9000000); // unknown values change nothing
});
await test('memory pressure: ok, high and critical, from the triangles and from the heap', () => {
  const b = { triangles: 1000, heapFrac: 0.7 };
  assert.equal(pressureOf({ triangles: 500, heapUsed: 10, heapLimit: 100 }, b), 'ok');
  assert.equal(pressureOf({ triangles: 1001, heapUsed: 0, heapLimit: 0 }, b), 'high');
  assert.equal(pressureOf({ triangles: 500, heapUsed: 75, heapLimit: 100 }, b), 'high');
  assert.equal(pressureOf({ triangles: 1300, heapUsed: 0, heapLimit: 0 }, b), 'critical');
  assert.equal(pressureOf({ triangles: 500, heapUsed: 90, heapLimit: 100 }, b), 'critical');
  assert.equal(pressureOf({ triangles: 500, heapUsed: 99, heapLimit: 0 }, b), 'ok'); // no heap limit known: the heap is not judged
});
await test('background loading is allowed only on a good connection with room to spare', () => {
  const b = { triangles: 1000, heapFrac: 0.7 };
  assert.equal(preloadVerdict(dev(), 'ok', 100, b).ok, true);
  assert.match(preloadVerdict(dev({ saveData: true }), 'ok', 0, b).why, /data saver/);
  assert.match(preloadVerdict(dev({ cellular: true }), 'ok', 0, b).why, /metered/);
  assert.match(preloadVerdict(dev({ slow: true }), 'ok', 0, b).why, /slow/);
  assert.match(preloadVerdict(dev(), 'high', 0, b).why, /high/);
  assert.match(preloadVerdict(dev(), 'ok', 800, b).why, /budget/);
  assert.equal(preloadVerdict(dev(), 'ok', 799, b).ok, true);
});
await test('a call from the background loader is recognised by its stack; others are not', () => {
  assert.equal(isBackgroundPreload('Error\n    at ViewerEngine.ensureLayer (a.js:1:1)\n    at ViewerEngine.preloadAll (a.js:2:2)'), true);
  assert.equal(isBackgroundPreload('Error\n    at ViewerEngine.ensureLayer (a.js:1:1)\n    at onClick (b.js:3:3)'), false);
  assert.equal(isBackgroundPreload('at preloadAllLayers (x.js)'), false);
  assert.equal(isBackgroundPreload(''), false);
});
await test('percentiles and frame statistics', () => {
  assert.equal(percentile([], 50), 0);
  assert.equal(percentile([5], 95), 5);
  assert.equal(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 50), 5);
  assert.equal(percentile([10, 1, 9, 2, 8, 3, 7, 4, 6, 5], 95), 10);
  assert.deepEqual(frameStats([16, 17, 16, 40]), { n: 4, p50: 16, p95: 40 });
});
await test('retry: waits get longer and stop growing; a missing file is not retried', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(retryDelay), [1500, 4000, 9000, 9000, 9000]);
  assert.equal(retryDelay(-1), 1500);
  assert.equal(retriable('Error: cannot load models/a.glb: TypeError: Failed to fetch'), true);
  assert.equal(retriable('Error: cannot load x: HTTP 404'), false);
  assert.equal(retriable('model file not found'), false);
  assert.equal(retriable(''), true);
});
await test('quality ladder: one step down, nothing below the last level or for an unknown level', () => {
  const l = ['high', 'balanced', 'low', 'eco'];
  assert.equal(nextLower(l, 'high'), 'balanced'); assert.equal(nextLower(l, 'low'), 'eco');
  assert.equal(nextLower(l, 'eco'), ''); assert.equal(nextLower(l, 'medium'), '');
});
await test('history keeps the newest entries', () => {
  assert.deepEqual(trimHistory([1, 2, 3], 5), [1, 2, 3]);
  assert.deepEqual(trimHistory([1, 2, 3, 4, 5], 3), [3, 4, 5]);
});
await test('the files of the other anatomy model are recognised', () => {
  assert.equal(inactiveSetPath('/app/models/bodyparts3d-set/skeleton.glb', 'z-anatomy'), true);
  assert.equal(inactiveSetPath('/app/models/z-anatomy/skeleton.glb', 'z-anatomy'), false);
  assert.equal(inactiveSetPath('/app/models/z-anatomy/skeleton.glb', 'bodyparts3d'), true);
  assert.equal(inactiveSetPath('/app/models/manifest.json', 'bodyparts3d'), false);
});
await test('a glTF file starts with glTF; a web page does not', () => {
  assert.equal(validModelHead([0x67, 0x6c, 0x54, 0x46, 2, 0, 0, 0]), true);
  assert.equal(validModelHead([60, 33, 68, 79]), false);
  assert.equal(validModelHead([0x67, 0x6c]), false);
});
await test('addresses are compared without query and fragment', () => {
  assert.equal(addressOf('models/a.glb?v=3#x', 'https://h.test/app/'), 'https://h.test/app/models/a.glb');
  assert.equal(addressOf('https://cdn.test/models/a.glb', 'https://h.test/app/'), 'https://cdn.test/models/a.glb');
});
console.log(passed + ' performance rule tests passed');
