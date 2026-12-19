// NGD Academy service worker — static assets only.
// Pages are network-first; auth/Supabase/API requests are never cached.
const CACHE = 'ngd-static-v1';
const STATIC_ASSETS = [
  'assets/site.css',
  'assets/portal.css',
  'assets/recorded-course.css',
  'assets/favicon.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png',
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

  const isStatic = /\.(css|png|jpg|jpeg|svg|ico|webmanifest|woff2?)$/.test(url.pathname);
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
  // Network-first for pages; fall back to cache only when offline.
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});
