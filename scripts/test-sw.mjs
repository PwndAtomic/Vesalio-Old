// Test of the website cache (public/sw.js): one changed model must not make the others download again, and models on another host are handled. Runs the service worker in a small fake browser. Run with: npm test
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const code = fs.readFileSync('public/sw.js', 'utf8');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };
const tick = () => new Promise((r) => setTimeout(r, 0));
const SCOPE = 'https://x.test/app/';

class Req { constructor(u, init = {}) { this.url = String(u && u.url ? u.url : u); this.method = 'GET'; this.mode = init.mode || 'cors'; this.headers = { has: () => false }; } }
class Res { constructor(body, status = 200) { this.body = body; this.status = status; this.ok = status >= 200 && status < 300; } clone() { return new Res(this.body, this.status); } async json() { return JSON.parse(this.body); } }

/** One fresh "browser" (service worker instance) on top of storage that survives between instances. */
function browser(store, manifest, build = 'b1') {
  const listeners = {}; const fetched = [];
  const href = (r) => new URL(r.url ?? r).href;
  const caches = {
    async keys() { return [...store.keys()]; },
    async delete(n) { return store.delete(n); },
    async open(n) {
      if (!store.has(n)) store.set(n, new Map());
      const c = store.get(n);
      return {
        async match(r, o = {}) { const u = new URL(href(r)); if (o.ignoreSearch) { for (const [k, v] of c) if (new URL(k).pathname === u.pathname) return v; return undefined; } return c.get(u.href); },
        async put(r, res) { c.set(href(r), res); },
        async keys() { return [...c.keys()].map((k) => new Req(k)); },
        async delete(r) { return c.delete(href(r)); },
      };
    },
  };
  const ctx = {
    self: { location: { href: SCOPE + 'sw.js?b=' + build, origin: 'https://x.test' }, registration: { scope: SCOPE }, skipWaiting() {}, clients: { claim: async () => {} }, addEventListener: (t, f) => { listeners[t] = f; } },
    caches, Request: Req, URL, setTimeout, Promise,
    fetch: async (r) => { const u = href(r); fetched.push(u); if (u.endsWith('manifest.json')) { if (manifest === null) throw new Error('offline'); return new Res(JSON.stringify(manifest)); } if (manifest === null) throw new Error('offline'); return new Res('data:' + u); },
  };
  vm.createContext(ctx); vm.runInContext(code, ctx);
  const ask = async (url) => { let p; let answered = false; listeners.fetch({ request: new Req(url), respondWith: (x) => { answered = true; p = x; } }); if (!answered) return undefined; const res = await p; await tick(); return res; };
  return {
    fetched,
    async activate() { let p; listeners.activate({ waitUntil: (x) => { p = x; } }); await p; },
    get: (file) => ask(SCOPE + file),
    getUrl: ask,
    modelFetches: () => fetched.filter((u) => u.endsWith('.glb')),
  };
}
const mf = (revs) => ({ files: Object.keys(revs), rev: 'all-' + Object.values(revs).join(''), revs });

await test('the first visit downloads each model once, later visits use the cache', async () => {
  const store = new Map(); const b = browser(store, mf({ 'models/a.glb': 'r1', 'models/b.glb': 'r1' }));
  await b.activate(); await b.get('models/a.glb'); await b.get('models/b.glb'); await b.get('models/a.glb'); await b.get('models/b.glb');
  assert.equal(b.modelFetches().length, 2);
});
await test('one model changes: only that model is downloaded again, the others stay in the cache', async () => {
  const store = new Map();
  const v1 = browser(store, mf({ 'models/a.glb': 'r1', 'models/b.glb': 'r1', 'models/c.glb': 'r1' }), 'b1');
  await v1.activate(); for (const f of ['a', 'b', 'c']) await v1.get(`models/${f}.glb`);
  const v2 = browser(store, mf({ 'models/a.glb': 'r1', 'models/b.glb': 'r2', 'models/c.glb': 'r1' }), 'b2');
  await v2.activate();
  for (const f of ['a', 'b', 'c']) { const res = await v2.get(`models/${f}.glb`); assert.ok(res.body.includes(`${f}.glb`)); }
  assert.deepEqual(v2.modelFetches(), [SCOPE + 'models/b.glb']);
});
await test('a model that is removed from the list is removed from the cache; old caches of the earlier design and of older builds are removed', async () => {
  const store = new Map([['vesalio-models-abc123', new Map([['https://x.test/app/models/a.glb', new Res('old')]])], ['vesalio-b0', new Map()], ['other-site', new Map()]]);
  const v1 = browser(store, mf({ 'models/a.glb': 'r1', 'models/gone.glb': 'r1' }), 'b1'); await v1.activate(); await v1.get('models/a.glb'); await v1.get('models/gone.glb');
  const v2 = browser(store, mf({ 'models/a.glb': 'r1' }), 'b2'); await v2.activate();
  assert.deepEqual([...store.keys()].sort(), ['other-site', 'vesalio-models-v2']);
  assert.deepEqual([...store.get('vesalio-models-v2').keys()], [SCOPE + 'models/a.glb?v=r1']);
});
await test('offline without the model list: stored models are still served, models never stored fail', async () => {
  const store = new Map(); const on = browser(store, mf({ 'models/a.glb': 'r1' })); await on.activate(); await on.get('models/a.glb');
  const off = browser(store, null, 'b2'); await off.activate();
  assert.ok((await off.get('models/a.glb')).body.includes('a.glb'));
  await assert.rejects(off.get('models/never.glb'));
});
await test('an older list without per-model fingerprints still works with its single fingerprint', async () => {
  const store = new Map(); const b = browser(store, { files: ['models/a.glb'], rev: 'old1' });
  await b.activate(); await b.get('models/a.glb'); await b.get('models/a.glb');
  assert.equal(b.modelFetches().length, 1); assert.deepEqual([...store.get('vesalio-models-v2').keys()], [SCOPE + 'models/a.glb?v=old1']);
});
await test('models on another host (base in the list): fetched from that host, stored under its address, the copy under the old address is removed', async () => {
  const store = new Map();
  const old = browser(store, mf({ 'models/a.glb': 'r1', 'models/b.glb': 'r1' }), 'b1'); await old.activate(); await old.get('models/a.glb');
  assert.deepEqual([...store.get('vesalio-models-v2').keys()], [SCOPE + 'models/a.glb?v=r1']);
  const b = browser(store, { ...mf({ 'models/a.glb': 'r1', 'models/b.glb': 'r1' }), base: 'https://cdn.test/' }, 'b2'); await b.activate();
  assert.deepEqual([...store.get('vesalio-models-v2').keys()], []);
  await b.getUrl('https://cdn.test/models/a.glb'); const again = await b.getUrl('https://cdn.test/models/a.glb');
  assert.ok(again.body.includes('https://cdn.test/models/a.glb'));
  assert.deepEqual(b.modelFetches(), ['https://cdn.test/models/a.glb']);
  assert.deepEqual([...store.get('vesalio-models-v2').keys()], ['https://cdn.test/models/a.glb?v=r1']);
  const c = browser(store, { ...mf({ 'models/a.glb': 'r1', 'models/b.glb': 'r1' }), base: 'https://cdn.test/' }, 'b3'); await c.activate();
  assert.deepEqual([...store.get('vesalio-models-v2').keys()], ['https://cdn.test/models/a.glb?v=r1']); // an update keeps what is still right
});
await test('other addresses are left alone: a model from an address that is not in the list is not stored, other files from other addresses are not touched', async () => {
  const store = new Map(); const b = browser(store, { ...mf({ 'models/a.glb': 'r1' }), base: 'https://cdn.test/' });
  await b.activate();
  const res = await b.getUrl('https://evil.test/models/a.glb'); assert.ok(res.body.includes('evil.test'));
  assert.deepEqual([...store.get('vesalio-models-v2')?.keys() ?? []], []);
  assert.equal(await b.getUrl('https://stats.test/count.json'), undefined); // not answered by the service worker at all
  assert.equal(await b.getUrl('https://cdn.test/other/file.png'), undefined);
});
console.log(passed + ' website cache tests passed');
