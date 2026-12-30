import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const current = source.match(/const CACHE = '([^']+)'/)[1];
const origin = 'https://purna.github.io';
const request = (path, mode = 'same-origin') => ({ url: origin + '/manna/' + path, mode, method: 'GET' });
const index = './index.html';

function harness({ network = async () => { throw Error('offline'); }, revision=null, shellRevision=revision } = {}) {
  const activeSource=revision?source.replace(current,'manna-iso-'+revision):source;
  const activeCache=revision?'manna-iso-'+revision:current;
  const handlers = new Map();
  const asset = request('js/iso-core.js').url;
  const missing = request('unavailable.html', 'navigate').url;
  const storage = new Map([
    ['holy-week-app-older', new Map([[asset, 'wrong asset'], [index, 'wrong index'], [missing, 'wrong page']])],
    ['unrelated-offline-cache', new Map()],
    ['manna-iso-old', new Map([[asset, 'old asset']])],
    [activeCache, new Map([[asset, 'current asset'], [index, 'current index']])],
  ]);
  const lookups = [], installed=[], installModes=[];
  let claimed = false;
  let skipped = false;
  vm.runInNewContext(activeSource, {
    URL, Request: class { constructor(url,options){this.url=url;this.cache=options.cache;} }, location: { origin }, fetch: network,
    self: {
      registration:{scope:origin+"/manna/"},addEventListener: (name, handler) => handlers.set(name, handler),
      clients: { claim: async () => { claimed = true; } },
      skipWaiting: () => { skipped = true; },
    },
    caches: {
      keys: async () => [...storage.keys()],
      delete: async name => storage.delete(name),
      match: async (key, options) => {
        lookups.push(options?.cacheName);
        const url = key.url ?? key;
        if (options?.cacheName) return storage.get(options.cacheName)?.get(url);
        for (const cache of storage.values()) if (cache.has(url)) return cache.get(url);
      },
      open: async name => {
        if (!storage.has(name)) storage.set(name, new Map());
        return {
          addAll: async entries=>{
            installed.push(...entries.map(e=>e.url));installModes.push(...entries.map(e=>e.cache));
            if(revision)storage.get(name).set(index,{text:async()=>'<meta name="manna-build" content="'+shellRevision+'">'});
          },
          match: async key=>storage.get(name).get(key),
          put: async (key, value) => storage.get(name).set(key.url ?? key, value),
        };
      },
    },
  });
  return {
    storage, lookups, installed, installModes,
    get claimed() { return claimed; },
    get skipped() { return skipped; },
    async activate() {
      let done;
      handlers.get('activate')({ waitUntil: promise => { done = promise; } });
      await done;
    },
    async install() {
      let done;
      handlers.get('install')({ waitUntil: promise => { done = promise; } });
      await done;
    },
    message(data) { handlers.get('message')({ data }); },
    fetch(req) {
      let result;
      handlers.get('fetch')({ request: req, respondWith: promise => { result = promise; } });
      return result;
    },
  };
}

test('activation deletes obsolete Manna caches only and claims clients', async () => {
  const h = harness();
  await h.activate();
  assert.deepEqual([...h.storage.keys()], ['holy-week-app-older', 'unrelated-offline-cache', current]);
  assert.equal(h.claimed, true);
});

test('asset hits use the current cache, not a sibling or older Manna cache', async () => {
  const h = harness();
  assert.equal(await h.fetch(request('js/iso-core.js')), 'current asset');
  assert.deepEqual(h.lookups, [current]);
});

test('asset misses cannot be fulfilled by sibling caches', async () => {
  const h = harness();
  const url = request('only-in-sibling.js').url;
  h.storage.get('holy-week-app-older').set(url, 'foreign asset');
  await assert.rejects(h.fetch(request('only-in-sibling.js')), /offline/);
  assert.deepEqual(h.lookups, [current]);
});

test('offline navigation falls back only to the current Manna shell', async () => {
  const h = harness();
  assert.equal(await h.fetch(request('unavailable.html', 'navigate')), 'current index');
  assert.deepEqual(h.lookups, [current, current]);
});

test('online navigation remains network-first and caches the new response', async () => {
  const fresh = { ok: true, clone: () => 'fresh page copy' };
  const h = harness({ network: async () => fresh });
  const req = request('index.html', 'navigate');
  h.storage.get(current).set(req.url, 'stale page');
  assert.equal(await h.fetch(req), fresh);
  assert.equal(h.storage.get(current).get(req.url), 'fresh page copy');
  assert.deepEqual(h.lookups, []);
});

test('new releases still wait for explicit player acceptance', async () => {
  const h = harness();
  await h.install();
  assert.equal(h.skipped, false);
  h.message('SKIP_WAITING');
  assert.equal(h.skipped, true);
});

test('the offline worker ignores other projects on the same origin',()=>{
 const h=harness();
 assert.equal(h.fetch({url:origin+'/holy-week/index.html',mode:'navigate',method:'GET'}),undefined);
});
test('new release navigation does not overwrite a self-contained old offline shell',async()=>{
 const fresh={ok:true,clone:()=>({text:async()=>'<meta name="manna-build" content="123456abcdef">'})};
 const h=harness({network:async()=>fresh});
 assert.equal(await h.fetch(request('index.html','navigate')),'current index');
});
test('first offline install has the map shell and explicit precache placeholder',async()=>{
 const h=harness();await h.install();
 assert.ok(h.installed.includes('./index.html')&&h.installed.includes('./assets/maps/wilderness.svg'));
 assert.match(source,/const PRECACHE = \[\]/);
});

test('precache bypasses stale HTTP cache and verifies the expected game shell',async()=>{
  const h=harness({revision:'abcdef123456'});await h.install();
  assert.ok(h.installModes.length>0&&h.installModes.every(mode=>mode==='reload'));
  assert.ok(h.storage.has('manna-iso-abcdef123456'));
});
test('a mismatched cached game shell prevents activation of the incomplete release',async()=>{
  const h=harness({revision:'abcdef123456',shellRevision:'fedcba654321'});
  await assert.rejects(h.install(),/different release/);
  assert.ok(!h.storage.has('manna-iso-abcdef123456'));
  assert.ok(h.storage.has('manna-iso-old')&&h.storage.has('holy-week-app-older'));
});
