const scope = new URL(self.registration.scope);
const prefix = 'messy-shell:' + scope.pathname + ':';
const cacheName = prefix + BUILD.version;
const indexUrl = new URL('index.html', scope).href;
const precache = new Set(BUILD.files.map((name) => new URL(name, scope).href));

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    try {
      await cache.addAll(Array.from(precache, (url) => new Request(url, { cache: 'reload' })));
    } catch (error) {
      await caches.delete(cacheName);
      throw error;
    }
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(prefix) && key !== cacheName).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;

  if (request.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === new URL(indexUrl).pathname)) {
    event.respondWith(fromRelease(indexUrl, request));
  } else if (precache.has(url.href)) {
    // Match the same URL key used by addAll, even when module requests carry an Origin header.
    event.respondWith(fromRelease(url.href, request));
  }
});

async function fromRelease(cacheKey, request) {
  const cache = await caches.open(cacheName);
  return (await cache.match(cacheKey)) ?? fetch(request);
}
