// Test of the website cache (public/sw.js): one changed model must not make the others download again, models on another host are handled, and the model list is kept for offline use. Runs the service worker in a small fake browser. Run with: npm test
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const code = fs.readFileSync('public/sw.js', 'utf8');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };
const tick = () => new Promise((r) => setTimeout(r, 0));
const SCOPE = 'https://x.test/app/';

class Req { constructor(u, init = {}) { this.url = String(u && u.url ? u.url : u); this.method = 'GET'; this.mode = init.mode || 'cors'; this.headers = { has: () => false }; } }
class Res {
  constructor(body, status = 200, type = '', head = null) {
    this.body = head ? Object.assign(new String(body), { getReader: () => ({ read: async () => ({ value: new Uint8Array(head) }), cancel() {} }) }) : body; // a response with a head has a body that can be read like a stream
    this.status = status; this.ok = status >= 200 && status < 300; this.type = type; this.head = head;
    this.headers = { get: (k) => (String(k).toLowerCase() === 'content-type' && type ? type : null) };
  }
  clone() { return new Res(String(this.body), this.status, this.type, this.head); }
  async json() { return JSON.parse(String(this.body)); }
}

/** One fresh "browser" (service worker instance) on top of storage that survives between instances. */
function browser(store, manifestIn, build = 'b1', clock = null, hang = false, modelRes = null) {
  const listeners = {}; const fetched = [];
  const manifestNow = () => (typeof manifestIn === 'function' ? manifestIn() : manifestIn);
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
    caches, Request: Req, URL, Promise, clearTimeout,
    setTimeout: (f, ms) => setTimeout(f, ms === 4000 ? 5 : ms), // the wait for a slow model list is made short for the test
    ...(clock ? { Date: class extends Date { constructor(...a) { super(...(a.length ? a : [clock.t])); } static now() { return clock.t; } } } : {}),
    fetch: async (r) => {
      const u = href(r); fetched.push(u); const manifest = manifestNow();
      if (u.endsWith('manifest.json')) { if (hang) return new Promise(() => {}); if (manifest === null) throw new Error('offline'); return new Res(JSON.stringify(manifest)); }
      if (manifest === null) throw new Error('offline');
      if (modelRes && u.endsWith('.glb')) return modelRes(u);
      return new Res('data:' + u);
    },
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
  assert.deepEqual([...store.keys()].sort(), ['other-site', 'vesalio-manifest-v1', 'vesalio-models-v2']); // the list cache is new and stays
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

// ---- the model list is kept for offline use
await test('offline start with the model host: the stored list tells where the models are, so stored models are served from the model host', async () => {
  const store = new Map(); const list = { ...mf({ 'models/a.glb': 'r1' }), base: 'https://cdn.test/' };
  const on = browser(store, list); await on.activate(); await on.getUrl('https://cdn.test/models/a.glb');
  const off = browser(store, null, 'b2'); await off.activate();
  const res = await off.getUrl('https://cdn.test/models/a.glb');
  assert.ok(res.body.includes('cdn.test/models/a.glb'));
  assert.deepEqual(off.modelFetches(), []);
  assert.deepEqual([...store.get('vesalio-models-v2').keys()], ['https://cdn.test/models/a.glb?v=r1']); // going offline removes nothing
});
await test('the model list itself is answered from the stored copy when the network is not there', async () => {
  const store = new Map(); const list = { ...mf({ 'models/a.glb': 'r1' }), base: 'https://cdn.test/' };
  const on = browser(store, list); await on.activate(); const live = await on.get('models/manifest.json'); assert.equal((await live.json()).base, 'https://cdn.test/');
  const off = browser(store, null, 'b2'); await off.activate();
  const kept = await off.get('models/manifest.json');
  assert.equal((await kept.json()).base, 'https://cdn.test/');
});
await test('no list stored and no network: the request fails as before', async () => {
  const off = browser(new Map(), null); await off.activate();
  await assert.rejects(off.get('models/manifest.json'));
});
await test('a list that is slow is replaced by the stored copy', async () => {
  const store = new Map(); const list = mf({ 'models/a.glb': 'r1' });
  const on = browser(store, list); await on.activate(); await on.get('models/manifest.json');
  const slow = browser(store, list, 'b2', null, true);
  const res = await slow.get('models/manifest.json');
  assert.deepEqual((await res.json()).revs, { 'models/a.glb': 'r1' });
});
await test('a list that failed once is not forgotten for ever: after a short while the service worker asks again', async () => {
  const clock = { t: 1_000_000 }; let up = false; const list = mf({ 'models/a.glb': 'r1' });
  const b = browser(new Map(), () => (up ? list : null), 'b1', clock); await b.activate();
  await assert.rejects(b.get('models/a.glb')); // offline and nothing stored
  up = true; clock.t += 60_000;
  await b.get('models/a.glb'); await b.get('models/a.glb');
  assert.equal(b.modelFetches().length, 2); // one failed try, one download; the second request came from the cache under its fingerprint
});
await test('a stored list never cleans the model cache (only a list from the network does)', async () => {
  const store = new Map(); const first = mf({ 'models/a.glb': 'r1', 'models/b.glb': 'r1' });
  const on = browser(store, first); await on.activate(); await on.get('models/a.glb'); await on.get('models/b.glb'); await on.get('models/manifest.json');
  const off = browser(store, null, 'b2'); await off.activate();
  assert.equal(store.get('vesalio-models-v2').size, 2);
  assert.ok(store.has('vesalio-manifest-v1')); // the list cache survives the clean-up of old caches
});
await test('a better list replaces the stored one', async () => {
  const store = new Map();
  const v1 = browser(store, mf({ 'models/a.glb': 'r1' })); await v1.activate(); await v1.get('models/manifest.json');
  const v2 = browser(store, mf({ 'models/a.glb': 'r2' }), 'b2'); await v2.activate(); await v2.get('models/manifest.json');
  const off = browser(store, null, 'b3'); await off.activate();
  assert.deepEqual((await (await off.get('models/manifest.json')).json()).revs, { 'models/a.glb': 'r2' });
});

await test('invalid model lists cannot replace the last usable offline list', async () => {
  const store = new Map();
  const valid = mf({ 'models/a.glb':'a', 'models/b.glb':'b' });
  await browser(store,valid).get('models/manifest.json');
  for (const bad of [{}, { ...valid, revs: {'models/a.glb':'c'} }, { ...valid, files: [] }, null]) {
    const result = await browser(store,bad).get('models/manifest.json');
    assert.deepEqual((await result.json()).revs,valid.revs);
  }
});

// ---- only real models are stored
const GLB = [0x67, 0x6c, 0x54, 0x46, 2, 0, 0, 0];
await test('a web page that comes back instead of a model (a captive portal) is served but not stored', async () => {
  const store = new Map(); const b = browser(store, mf({ 'models/a.glb': 'r1' }), 'b1', null, false, () => new Res('<html>login</html>', 200, 'text/html'));
  await b.activate(); const res = await b.get('models/a.glb'); assert.ok(String(res.body).includes('login'));
  await tick(); await tick(); assert.deepEqual([...(store.get('vesalio-models-v2') ?? new Map()).keys()], []);
});
await test('a file that does not start with glTF is not stored, one that does is', async () => {
  const store = new Map(); let n = 0;
  const b = browser(store, mf({ 'models/bad.glb': 'r1', 'models/good.glb': 'r1' }), 'b1', null, false, (u) => (u.endsWith('bad.glb') ? new Res('oops', 200, 'application/octet-stream', [60, 33, 68, 79]) : (n++, new Res('model', 200, 'model/gltf-binary', GLB))));
  await b.activate(); await b.get('models/bad.glb'); await b.get('models/good.glb'); await tick(); await tick();
  assert.deepEqual([...store.get('vesalio-models-v2').keys()], [SCOPE + 'models/good.glb?v=r1']);
  await b.get('models/good.glb'); assert.equal(n, 1); // the second request comes from the cache
});
await test('a model whose type and head cannot be checked is stored as before', async () => {
  const store = new Map(); const b = browser(store, mf({ 'models/a.glb': 'r1' }));
  await b.activate(); await b.get('models/a.glb'); await tick(); await tick();
  assert.deepEqual([...store.get('vesalio-models-v2').keys()], [SCOPE + 'models/a.glb?v=r1']);
});
console.log(passed + ' website cache tests passed');
