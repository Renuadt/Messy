const VERSION = "2026.10.21-1";
const STATIC_CACHE = `auramess-static-${VERSION}`;
const IMAGE_CACHE = "auramess-images-v1";
const MAX_IMAGE_ENTRIES = 110;

const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.json",
  "./dishes.json",
  "./css/styles.css",
  "./css/features.css",
  "./fonts/bebas-neue-400.woff2",
  "./fonts/inter-var.woff2",
  "./icons/icon.svg",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./js/app.js",
  "./js/data.js",
  "./js/time.js",
  "./js/db.js",
  "./js/store.js",
  "./js/img.js",
  "./js/dish.js",
  "./js/today.js",
  "./js/sheet.js",
  "./js/detail.js",
  "./js/custom.js",
  "./js/week.js",
  "./js/search.js",
  "./js/favorites.js",
  "./js/alerts.js",
  "./js/ics.js",
  "./js/share.js",
  "./js/settings.js",
  "./js/install.js",
  "./js/lifecycle.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(STATIC_CACHE);
        await Promise.all(
          PRECACHE_ASSETS.map(async (url) => {
            try {
              const req = new Request(url, { cache: "reload" });
              const res = await fetch(req);
              if (res && res.ok) {
                await cache.put(req, res);
              }
            } catch (_) {}
          })
        );
      } catch (_) {}
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys.map((k) => {
            if (k !== STATIC_CACHE && k !== IMAGE_CACHE) {
              return caches.delete(k);
            }
            return Promise.resolve();
          })
        );
        await self.clients.claim();
      } catch (_) {}
    })()
  );
});

self.addEventListener("message", (event) => {
  try {
    if (event.data && event.data.type === "SKIP_WAITING") {
      self.skipWaiting();
    }
  } catch (_) {}
});

async function putImageWithQuotaGuard(request, response) {
  try {
    if (self.navigator && self.navigator.connection && self.navigator.connection.saveData) {
      return;
    }
    const cache = await caches.open(IMAGE_CACHE);
    try {
      await cache.put(request, response);
    } catch (_) {
      const existing = await cache.keys();
      const dropCount = Math.max(10, Math.floor(existing.length / 3));
      for (let i = 0; i < dropCount && i < existing.length; i++) {
        await cache.delete(existing[i]);
      }
      try {
        await cache.put(request, response);
      } catch (_) {}
    }
    const keys = await cache.keys();
    if (keys.length > MAX_IMAGE_ENTRIES) {
      const overflow = keys.length - MAX_IMAGE_ENTRIES;
      for (let i = 0; i < overflow; i++) {
        await cache.delete(keys[i]);
      }
    }
  } catch (_) {}
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch (_) {
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const netRes = await fetch(request);
          if (netRes && netRes.ok) {
            const cache = await caches.open(STATIC_CACHE);
            cache.put("./index.html", netRes.clone()).catch(() => {});
            return netRes;
          }
        } catch (_) {}
        const cachedIndex = await caches.match("./index.html");
        if (cachedIndex) return cachedIndex;
        const cachedOffline = await caches.match("./offline.html");
        if (cachedOffline) return cachedOffline;
        return new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
      })()
    );
    return;
  }

  if (url.pathname.endsWith("/dishes.json")) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC_CACHE);
        const cached = await cache.match(request);
        const netPromise = fetch(request)
          .then((res) => {
            if (res && res.ok) {
              cache.put(request, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => null);
        return cached || (await netPromise) || new Response('{"version":1,"dishes":[]}', {
          headers: { "Content-Type": "application/json" }
        });
      })()
    );
    return;
  }

  if (url.pathname.includes("/assets/dishes/") || /\.(webp|png|jpg|jpeg)$/i.test(url.pathname)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        try {
          const netRes = await fetch(request);
          if (netRes && netRes.ok) {
            putImageWithQuotaGuard(request, netRes.clone());
          }
          return netRes;
        } catch (_) {
          return new Response("", { status: 404 });
        }
      })()
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const netRes = await fetch(request);
        if (netRes && netRes.ok) {
          const cache = await caches.open(STATIC_CACHE);
          cache.put(request, netRes.clone()).catch(() => {});
        }
        return netRes;
      } catch (_) {
        return new Response("", { status: 504 });
      }
    })()
  );
});