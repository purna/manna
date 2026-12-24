const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert/strict');
const ext=path.resolve(__dirname,'../release-preview/chrome/dist');
(async()=>{
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'manna-extension-profile-')); 
 const context=await chromium.launchPersistentContext(profile,{
  channel:'chromium',headless:true,timeout:30000,
  viewport:{width:1000,height:750},
  args:['--disable-extensions-except='+ext,'--load-extension='+ext,'--enable-unsafe-swiftshader']
 });
 try{
  let worker=context.serviceWorkers()[0];
  if(!worker)worker=await context.waitForEvent('serviceworker',{timeout:20000});
  const workerUrl=worker.url();
  const id=new URL(workerUrl).hostname;
  console.log('Loaded MV3 worker:',workerUrl,await worker.evaluate(()=>chrome.runtime.getManifest().version));
  assert.equal(await worker.evaluate(()=>chrome.runtime.getManifest().manifest_version),3);
  const page=await context.newPage();
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1});
  let errors=[],consoleErrors=[],external=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error') consoleErrors.push(m.text())});
  await page.route('https://**/*',route=>{external.push(route.request().url());return route.abort()});
  const game=await worker.evaluate(()=>chrome.runtime.getURL('index.html'));
  await page.goto(game,{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9&&typeof I18N!=='undefined',{},{timeout:90000,polling:250});
  let info=await page.evaluate(()=>({
    href:location.href,lang:document.documentElement.lang,version:APP_VERSION,
    menus:document.querySelector('#menuOverlay')?.classList.contains('open'),
    groundMeshes:groundMeshes.length,storyCount:typeof STORY_EVENTS!=='undefined'?Object.keys(STORY_EVENTS).length:null,
    swa:localStorage.getItem('manna-sw-accept'),workerCount:navigator.serviceWorker?null:'not available',
    shareLink:(()=>{state.mode='playing';openShare();return document.querySelector('#shareCode').value.slice(0,50)})()
  }));
  console.log('Game:', info); 
  assert.equal(info.version,'1.0.0-beta.1');assert.equal(info.groundMeshes,9);assert.ok(info.shareLink.startsWith('https://purna.github.io/manna/'));
  const registrations=await page.evaluate(async()=>navigator.serviceWorker? (await navigator.serviceWorker.getRegistrations()).map(r=>(r.active||r.waiting||r.installing)?.scriptURL):[]);
  console.log('Registered workers:',registrations);
  assert.ok(registrations.every(url=>url.endsWith('/launch.js')));
  assert.equal(await page.evaluate(()=>fetch('assets/maps/wilderness.svg').then(r=>r.ok)),true);
  assert.equal(await page.evaluate(()=>fetch('locales/es/ui.json').then(r=>r.ok)),true);
  assert.equal(await page.evaluate(()=>fetch('city-gate/data/laws/exodus.json').then(r=>r.ok).catch(()=>false)),true);
  console.log('External network attempts',external);
  console.log('Errors',errors,consoleErrors);
  assert.equal(errors.length,0);assert.equal(external.length,0);assert.equal(consoleErrors.length,0);
 }finally{await context.close();fs.rmSync(profile,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
