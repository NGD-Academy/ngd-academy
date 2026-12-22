// NGD Academy service worker — static assets only.
// Pages are network-first; auth/Supabase/API requests are never cached.
const CACHE = 'ngd-static-v2';
// Heavy files (the 1.5MB logo PNG, the translation dictionary) are NOT
// precached: they are cached at runtime only if the visitor uses them.
const STATIC_ASSETS = [
  'assets/favicon.svg',
  'assets/icons/icon.svg',
  'manifest.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Never intercept cross-origin (Supabase, YouTube, fonts, APIs) requests.
  if (url.origin !== self.location.origin) return;
  // Never cache auth/portal/admin pages or config/data scripts.
  if (/\/(student|admin|login|certificate-verify)\.html$/.test(url.pathname)) return;
  if (url.pathname.includes('/config/')) return;
  if (url.pathname.endsWith('/sw.js')) return;

  const isStatic = /\.(css|js|png|jpg|jpeg|svg|ico|webmanifest|woff2?)$/.test(url.pathname);
  if (isStatic) {
    // Cache-first for static assets, refreshed in the background.
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }).catch(() => cached);
        return cached || network;
      })
    );
    return;
  }
  // Network-first for pages; keep a copy so a repeat visit (or a dropped
  // connection) still opens, and fall back to it only when offline.
  event.respondWith(
    fetch(request).then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request))
  );
});
