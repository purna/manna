/* MANNA offline app. The release build injects a complete, revisioned runtime
   manifest, including all locale bundles, scenery and audio. Updates wait
   behind the in-game banner and only swap when the player accepts. */
/* v3: the judgement court's walkthrough styles were rebuilt (button text was
   nearly invisible against the dark sheet); a fresh cache name forces every
   returning player's browser past the stale cached city-gate scripts. */
const CACHE = 'manna-iso-installable-v2';
const PRECACHE = []; // Expanded by vite.config.js for the production release.
const GAME_SHELL = './index.html';
const SHELL = ['./', './index.html', GAME_SHELL, './manifest.webmanifest', './favicon.ico', './js/iso-core.js', './js/location-map.js', './js/journey-geography.js', './js/terrain-scene.js', './js/location-terrain-scenes.js', './plugins/three.min.js', './assets/maps/egypt.svg', './assets/maps/red-sea-crossing.svg', './assets/maps/journey-overview.svg', './assets/maps/wilderness.svg'];

self.addEventListener('install', (event) => {
  // Deliberately no skipWaiting here: the new worker must stay in the
  // "waiting" state so the page can show the "Reload" banner. The page
  // sends SKIP_WAITING only when the player accepts, and a stray worker
  // that skipped waiting would make the banner a false positive.
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    // A newly installed worker must not reuse a stale HTTP-cached game shell.
    // Fetch fresh copies and reject a shell from a different release before
    // the player is offered that update. The active worker/save stay intact.
    try{
      await cache.addAll([...new Set([...SHELL,...PRECACHE])].map(url=>new Request(url,{cache:'reload'})));
      const expected=CACHE.match(/^manna-iso-([a-f0-9]{12})$/)?.[1];
      if(expected){
        const shell=await cache.match(GAME_SHELL);
        const actual=(await shell?.text())?.match(/<meta name="manna-build" content="([a-f0-9]+)">/i)?.[1];
        if(actual!==expected)throw Error('Manna game shell belongs to a different release');
      }
    }catch(error){
      await caches.delete(CACHE);
      throw error;
    }
  })());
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
  if(self.registration?.scope&&!url.href.startsWith(self.registration.scope))return;

  const navigation = request.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/game.html');
  if (navigation) {
    event.respondWith(
      fetch(request).then(async(response)=>{
        if(response?.ok){
          const copy=response.clone();
          // The old controller can see a newer index while its successor is
          // waiting. Keep the self-contained older shell until acceptance.
          if(typeof response.clone().text==='function'){
            const body=await response.clone().text().catch(()=>''),rev=body.match(/<meta name="manna-build" content="([a-f0-9]+)">/i)?.[1];
            if(rev&&CACHE!=='manna-iso-'+rev){
              const prior=await caches.match(GAME_SHELL,{cacheName:CACHE});
              if(prior)return prior;
            }
          }
          caches.open(CACHE).then(cache=>cache.put(request,copy)).catch(()=>{});
        }
        return response;
      }).catch(()=>caches.match(request,{cacheName:CACHE}).then(async hit=>hit||(url.search?await caches.match(url.origin+url.pathname,{cacheName:CACHE}):null)||caches.match(GAME_SHELL,{cacheName:CACHE}))),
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
