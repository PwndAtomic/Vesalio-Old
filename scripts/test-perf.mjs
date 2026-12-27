// Tests for the performance helpers (src/renderer/perf.ts). Run with: npm test
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'osteo-perf-'));
await build({ entryPoints: { perf: 'src/renderer/perf.ts' }, bundle: true, format: 'esm', platform: 'node', outdir: out, outExtension: { '.js': '.mjs' }, logLevel: 'silent' });
const P = await import(pathToFileURL(path.join(out, 'perf.mjs')).href);

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };
const dev = (o = {}) => ({ cores: 12, memoryGb: 16, gpu: 'NVIDIA GeForce RTX 3060', coarse: false, ...o });

test('quality: a strong device keeps high, weak ones go down, software drawing goes to eco', () => {
  assert.equal(P.suggestQuality(dev()), 'high'); assert.equal(P.suggestQuality(dev({ gpu: 'Apple M2' })), 'high'); assert.equal(P.suggestQuality(dev({ gpu: 'Intel(R) Arc(TM) A770' })), 'high');
  assert.equal(P.suggestQuality(dev({ gpu: 'ANGLE (Intel, Intel(R) UHD Graphics 620)' })), 'medium'); assert.equal(P.suggestQuality(dev({ cores: 4 })), 'medium'); assert.equal(P.suggestQuality(dev({ memoryGb: 4 })), 'medium');
  assert.equal(P.suggestQuality(dev({ cores: 2 })), 'low'); assert.equal(P.suggestQuality(dev({ memoryGb: 2 })), 'low'); assert.equal(P.suggestQuality(dev({ coarse: true, memoryGb: 4 })), 'low'); assert.equal(P.suggestQuality(dev({ coarse: true })), 'medium');
  assert.equal(P.suggestQuality(dev({ gpu: 'Google SwiftShader' })), 'eco'); assert.equal(P.suggestQuality(dev({ gpu: 'llvmpipe (LLVM 15)' })), 'eco'); assert.equal(P.suggestQuality(dev({ gpu: 'Microsoft Basic Render Driver' })), 'eco');
});
const layer = (id, visible, load = 'loaded') => ({ info: { id }, group: { traverse() {} }, state: { visible, load } });
test('memory: only layers that are off, loaded and idle long enough are released, never the skeleton or a visible layer', () => {
  const seen = new Map(), released = new Set(), min = 60_000, idle = 5 * min;
  const layers = [layer('skeleton', false), layer('muscles', true), layer('nerves', false), layer('vessels', false, 'idle'), layer('organs', false)];
  assert.deepEqual(P.releasable(layers, 0, seen, released, idle), []);
  assert.deepEqual(P.releasable(layers, 4 * min, seen, released, idle), []);
  assert.deepEqual(P.releasable(layers, 5 * min, seen, released, idle), ['nerves', 'organs']);
  released.add('nerves'); assert.deepEqual(P.releasable(layers, 6 * min, seen, released, idle), ['organs']);
});
test('memory: a layer that is shown again starts counting from zero and may be released again later', () => {
  const seen = new Map(), released = new Set(['nerves']), min = 60_000, n = layer('nerves', false), idle = 5 * min;
  P.releasable([n], 0, seen, released, idle); n.state.visible = true; P.releasable([n], 10 * min, seen, released, idle);
  assert.equal(released.has('nerves'), false); n.state.visible = false;
  assert.deepEqual(P.releasable([n], 12 * min, seen, released, idle), []); assert.deepEqual(P.releasable([n], 15 * min, seen, released, idle), ['nerves']);
});
test('memory guard: geometries of a released layer are disposed once, a missing layer list does nothing', () => {
  const timers = []; globalThis.window = { setInterval: (f) => { timers.push(f); return timers.length; }, clearInterval() {} };
  let disposed = 0; const geo = { dispose: () => { disposed++; } };
  const L = { info: { id: 'nerves' }, state: { visible: false, load: 'loaded' }, group: { traverse: (cb) => { cb({ geometry: geo }); cb({}); cb({ geometry: {} }); } } };
  const engine = { layers: new Map([['nerves', L]]) };
  const realNow = Date.now; let now = 0; Date.now = () => now;
  try { const stop = P.startMemoryGuard(engine, 100, 10); now = 0; timers[0](); now = 150; timers[0](); timers[0](); assert.equal(disposed, 1); stop();
    const stop2 = P.startMemoryGuard({}, 100, 10); assert.doesNotThrow(() => timers[1]()); stop2(); } finally { Date.now = realNow; delete globalThis.window; }
});
fs.rmSync(out, { recursive: true, force: true });
console.log(passed + ' performance tests passed');
