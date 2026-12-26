// NGD Academy service worker — public pages + static assets only.
// Student/admin/login/certificate pages, config scripts and every
// cross-origin request (Supabase, YouTube, fonts, APIs) are never
// intercepted or cached, so no student or admin data is stored here.
const CACHE = 'ngd-static-v39';
const OFFLINE_PAGE = 'offline.html';
// Public pages and the light core files they need, precached on install
// so they open offline even if never visited. Heavy files (the 1.5MB
// logo PNG, the ~129KB translation dictionary, the AI assistant) are
// NOT precached: they are cached at runtime only if actually used.
const PRECACHE = [
  'index.html',
  'about.html',
  'programs.html',
  'events.html',
  'volunteer.html',
  'contact.html',
  'privacy.html',
  'trainer.html',
  'path-quiz.html',
  'committee-quiz.html',
  'study-planner.html',
  'learning-calculator.html',
  OFFLINE_PAGE,
  'manifest.webmanifest',
  'assets/site.css?v=20261224-finalfix',
  'assets/home.css?v=20261224-finalfix',
  'assets/site.js',
  'assets/theme-motion.css?v=20261225-motion-nodark',
  'assets/theme-motion.js?v=20261225-motion-nodark',
  'assets/site-search.js?v=20261225-tools',
  'assets/pwa.js?v=20261222-banner-fix',
  'assets/i18n-loader.js?v=20261225-tools',
  'assets/lazy-widgets.js?v=20261222-admin-perf',
  'assets/favicon.svg',
  'assets/icons/icon.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/facebook.svg',
  'assets/icons/facebook-group.svg',
  'assets/icons/linkedin.svg',
  'assets/icons/telegram.svg',
  'assets/icons/whatsapp.svg',
  'assets/icons/website.svg',
  'assets/icons/googleforms.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // Cache each file on its own so one failure cannot block the rest.
      .then((cache) => Promise.allSettled(PRECACHE.map((url) => cache.add(url))))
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

function isPrivatePage(pathname) {
  return /\/(student|admin|login|certificate-verify|cv-builder)\.html$/.test(pathname);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Never intercept cross-origin (Supabase, YouTube, fonts, APIs) requests.
  if (url.origin !== self.location.origin) return;
  // Never cache auth/portal/admin pages or config/data scripts.
  if (isPrivatePage(url.pathname)) return;
  if (url.pathname.includes('/config/')) return;
  if (url.pathname.endsWith('/sw.js')) return;

  const isNavigation = request.mode === 'navigate' ||
    (request.headers.get('accept') || '').includes('text/html');
  if (isNavigation) {
    // Network-first for public pages; keep a copy so the page still
    // opens offline, and show the offline page when no copy exists.
    event.respondWith(
      fetch(request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        if (url.pathname.endsWith('/')) {
          const home = await caches.match('index.html');
          if (home) return home;
        }
        const offline = await caches.match(OFFLINE_PAGE);
        if (offline) return offline;
        return new Response('لا يوجد اتصال بالإنترنت / No internet connection', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
    );
    return;
  }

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
        }).catch(() => cached || caches.match(request, { ignoreSearch: true }));
        return cached || network;
      })
    );
  }
});
