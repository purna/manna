import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const here=fileURLToPath(new URL('./',import.meta.url));
const script=readFileSync(here+'instant-platform.js','utf8');
function sandbox(sdk) {
  const notices=[];
  const window={ FBInstant:sdk };
  const document={
    body:{ appendChild:node=>notices.push(node.textContent) },
    createElement:()=>({ setAttribute(){},style:{} }),
  };
  runInNewContext(script,{ window,document,console:{error(){}} });
  return { adapter:window.MannaInstant, notices };
}
test('SDK readiness is ordered, progress is monotonic and start is exactly once',async()=>{
  let release;
  const events=[];
  const {adapter}=sandbox({
    initializeAsync(){events.push('init'); return new Promise(resolve=>{release=resolve;});},
    setLoadingProgress(p){events.push(p);},
    async startGameAsync(){events.push('start');},
  });
  const start=adapter.ready();
  await Promise.resolve();
  assert.deepEqual(events,['init']);
  release();
  await start;
  await adapter.ready();
  assert.deepEqual(events,['init',10,100,'start']);
});
test('missing SDK explains that the Facebook host is required',async()=>{
  const {adapter,notices}=sandbox(undefined);
  await assert.rejects(adapter.ready(),/SDK not available/);
  assert.match(notices[0],/inside Facebook Gaming/);
});
test('SDK start rejection displays a readable failure',async()=>{
  const {adapter,notices}=sandbox({
    async initializeAsync(){},
    setLoadingProgress(){},
    async startGameAsync(){throw new Error('host failed');},
  });
  await assert.rejects(adapter.ready(),/host failed/);
  assert.match(notices[0],/could not start/);
});
test('bundle retains playable assets but has no PWA, off-platform share URL or promo',()=>{
  const bundle=process.env.MANNA_PREVIEW_V10==='1'?fileURLToPath(new URL('../../v10/release-preview/facebook/dist/bundle/',import.meta.url)):process.env.MANNA_PREVIEW_V9==='1'?fileURLToPath(new URL('../../v9/release-preview/facebook/dist/bundle/',import.meta.url)):here+'dist/bundle/';
  const html=readFileSync(bundle+'index.html','utf8');
  const loop=readFileSync(bundle+'js/game/18-loop.js','utf8');
  const save=readFileSync(bundle+'js/game/12-save.js','utf8');
  const config=JSON.parse(readFileSync(bundle+'fbapp-config.json','utf8'));
  assert.equal(config.instant_games.navigation_menu_version,'NAV_BAR');
  assert.match(html,/fbinstant\.8\.0\.js/);
  assert.match(html,/instant-platform\.js/);
  assert.ok(html.includes('[data-manna-public-controls]{display:none!important}'));
  assert.doesNotMatch(html,/rel=["']manifest["']/);
  assert.doesNotMatch(html,/fonts\.googleapis/);
  assert.doesNotMatch(html,/22-public-platform\.js/);
  assert.doesNotMatch(html,/data-manna-facebook|data-manna-twitter|data-manna-install/);
  assert.doesNotMatch(save,/location\.origin/);
  assert.match(loop,/!window\.MannaInstant && 'serviceWorker'/);
  assert.match(loop,/boot\(\); return window\.MannaInstant\.ready\(\)/);
  for(const entry of ['sw.js','manifest.webmanifest','promo','landing.html','en.html','es.html'])
    assert.equal(existsSync(bundle+entry),false,entry);
  for(const entry of ['js/game/04-state.js','plugins/three.min.js','locales','city-gate','assets/maps','fonts/Cinzel-Regular.woff'])
    assert.equal(existsSync(bundle+entry),true,entry);
  for (const [,ref] of html.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    if (/^(?:https?:|data:|#)/.test(ref)) continue;
    assert.ok(existsSync(bundle+ref.split('?')[0]),'Missing HTML asset: '+ref);
  }
});
