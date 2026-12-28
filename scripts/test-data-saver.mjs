// Test of the data saver (src/renderer/extras/dataSaver.ts): the TypeScript file is turned into JavaScript with the TypeScript compiler of the project and run against a fake page.
// Run with: node scripts/test-data-saver.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const src = fs.readFileSync(new URL('../src/renderer/extras/dataSaver.ts', import.meta.url), 'utf8');
const out = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ds-')), 'dataSaver.mjs');
fs.writeFileSync(file, out);
const { isModelRequest, whenVisible, wrapFetch, startDataSaver } = await import(pathToFileURL(file).href);

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };
const fakeDoc = (hidden) => { const l = new Set(); return { hidden, addEventListener: (t, f) => { if (t === 'visibilitychange') l.add(f); }, removeEventListener: (t, f) => { l.delete(f); }, show() { this.hidden = false; [...l].forEach((f) => f()); }, hide() { this.hidden = true; }, get listeners() { return l.size; } }; };
const tick = () => new Promise((r) => setTimeout(r, 5));

await test('only model files are recognised: glb and bin under /models/, with or without a query', () => {
  for (const u of ['models/z-anatomy/skeleton.glb', 'https://pwndatomic.github.io/Vesalio/models/z-anatomy/muscles.glb?v=ab12', '/Vesalio/models/bodyparts3d-set/x.bin#a', { url: 'https://h/models/a/b.glb' }]) assert.equal(isModelRequest(u), true, String(u.url ?? u));
  for (const u of ['models/manifest.json', 'data/layers.json', 'assets/index-1.js', 'data-bp/x.glb', 'models/a/b.glb.txt', null, undefined]) assert.equal(isModelRequest(u), false, String(u));
});
await test('a visible tab: nothing waits', async () => {
  const doc = fakeDoc(false); const calls = []; const f = wrapFetch(async (i) => { calls.push(i); return 'ok'; }, doc);
  assert.equal(await f('models/a/b.glb'), 'ok'); assert.equal(calls.length, 1);
});
await test('a hidden tab: other requests go through, a model request waits until the tab is visible again', async () => {
  const doc = fakeDoc(true); const calls = []; const f = wrapFetch(async (i) => { calls.push(i); return 'ok'; }, doc);
  assert.equal(await f('data/layers.json'), 'ok');
  let result = null; const p = f('models/a/b.glb').then((r) => { result = r; });
  await tick(); assert.equal(result, null); assert.equal(calls.length, 1); assert.equal(doc.listeners, 1);
  doc.show(); await p; assert.equal(result, 'ok'); assert.equal(calls.length, 2); assert.equal(doc.listeners, 0);
});
await test('cancelled while waiting: it rejects with an AbortError, never starts and leaves no listener behind', async () => {
  const doc = fakeDoc(true); let started = 0; const f = wrapFetch(async () => { started++; return 'ok'; }, doc);
  const ctl = new AbortController(); const p = f('models/a/b.glb', { signal: ctl.signal });
  await tick(); ctl.abort();
  await assert.rejects(p, (e) => e.name === 'AbortError'); assert.equal(started, 0); assert.equal(doc.listeners, 0);
  const done = new AbortController(); done.abort();
  await assert.rejects(f('models/a/c.glb', { signal: done.signal }), (e) => e.name === 'AbortError');
});
await test('the signal of a Request object counts too, and whenVisible resolves at once for a visible tab', async () => {
  const doc = fakeDoc(true); const ctl = new AbortController(); const f = wrapFetch(async () => 'ok', doc);
  const p = f({ url: 'https://h/models/a/b.glb', signal: ctl.signal }); await tick(); ctl.abort();
  await assert.rejects(p, (e) => e.name === 'AbortError');
  await whenVisible(fakeDoc(false));
});
await test('startDataSaver wraps window.fetch once', async () => {
  const doc = fakeDoc(true); const calls = [];
  const win = { document: doc, fetch: async (i) => { calls.push(i); return 'ok'; } };
  startDataSaver(win); const first = win.fetch; startDataSaver(win); assert.equal(win.fetch, first);
  const p = win.fetch('models/a/b.glb'); await tick(); assert.equal(calls.length, 0); doc.show(); await p; assert.equal(calls.length, 1);
});
console.log(passed + ' data saver tests passed');
