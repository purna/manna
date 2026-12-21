/* MANNA offline shell. Navigations are network-first so a new release is seen
   immediately; static assets are cached after first use. Updated workers wait
   behind the in-game banner and only swap when the player accepts. */
/* v3: the judgement court's walkthrough styles were rebuilt (button text was
   nearly invisible against the dark sheet); a fresh cache name forces every
   returning player's browser past the stale cached city-gate scripts. */
const CACHE = 'manna-iso-location-terrain-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './favicon.ico', './js/iso-core.js', './js/location-map.js', './js/journey-geography.js', './js/terrain-scene.js', './js/location-terrain-scenes.js', './plugins/three.min.js'];

self.addEventListener('install', (event) => {
  // Deliberately no skipWaiting here: the new worker must stay in the
  // "waiting" state so the page can show the "Reload" banner. The page
  // sends SKIP_WAITING only when the player accepts, and a stray worker
  // that skipped waiting would make the banner a false positive.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
});

// Cache Storage is origin-wide, including other GitHub Pages projects.
// Delete only obsolete Manna caches, never a sibling application's assets.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('manna-iso-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;

  const navigation = request.mode === 'navigate' || url.pathname.endsWith('/index.html');
  if (navigation) {
    event.respondWith(
      fetch(request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      }).catch(() => caches.match(request, { cacheName: CACHE }).then((hit) => hit || caches.match('./index.html', { cacheName: CACHE }))),
    );
    return;
  }

  event.respondWith(
    caches.match(request, { cacheName: CACHE }).then((hit) => hit || fetch(request).then((response) => {
      if (response && response.ok && response.type === 'basic') {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
      }
      return response;
    })),
  );
});
