// Offline cache for the website (not used in the apps). One cache per build: the build id comes from the address (sw.js?b=...),
// so a new version starts with a fresh cache and old ones are removed. The start page and the version file always come from the network first.
const BUILD = new URL(self.location.href).searchParams.get('b') || 'dev';
const CACHE = 'vesalio-' + BUILD;

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('vesalio-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const fresh = req.mode === 'navigate' || url.pathname.endsWith('/version.json') || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/sw.js');
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (fresh) {
      try {
        const res = await fetch(req);
        if (res.ok && !url.pathname.endsWith('/version.json') && !url.pathname.endsWith('/sw.js')) cache.put(req, res.clone());
        return res;
      } catch {
        const hit = await cache.match(req, { ignoreSearch: true }) || await cache.match(new URL('./', self.registration.scope).href) || await cache.match(new URL('./index.html', self.registration.scope).href);
        if (hit) return hit;
        throw new Error('offline');
      }
    }
    const hit = await cache.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && res.status === 200) cache.put(req, res.clone());
    return res;
  })());
});
