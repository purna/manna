const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const repo=path.resolve(__dirname,'../..'),old=path.join(repo,'v9/release-preview/dist'),latest=path.join(repo,'dist');
let root=old;
const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.mp3':'audio/mpeg','.gltf':'model/gltf+json','.bin':'application/octet-stream','.xml':'application/xml'};
(async()=>{
 const server=http.createServer((req,res)=>{
   const u=new URL(req.url,'http://localhost'),rel=u.pathname.slice('/manna/'.length)||'index.html';
   if(!u.pathname.startsWith('/manna/')){res.writeHead(404);return res.end()}
   const f=path.resolve(root,rel);
   if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}
   res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');
   fs.createReadStream(f).pipe(res);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/manna/';
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu']});const ctx=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'allow'});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{
    window.requestAnimationFrame=()=>1;let value;
    const Stub=class{constructor(o){this.domElement=o?.canvas||document.createElement('canvas');this.shadowMap={};}setSize(){}setPixelRatio(){}render(){}};
    Object.defineProperty(window,'THREE',{configurable:true,get:()=>value,set(v){value=new Proxy(v,{set(o,k,x){o[k]=k==='WebGLRenderer'?Stub:x;return true},defineProperty(o,k,d){if(k==='WebGLRenderer'&&'value' in d)d.value=Stub;return Reflect.defineProperty(o,k,d)}})}});
  });
  const ready=()=>page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{}, {timeout:90000,polling:250});
  await page.goto(base+'game.html?lang=en',{waitUntil:'domcontentloaded'});await ready();
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{}, {timeout:90000,polling:300});
  const prior=await page.evaluate(async()=>{
    if(APP_VERSION!=='0.9.0')throw Error('Expected stable v9 fixture');
    state.mode='playing';state.day=101;state.hour=10;state.story=MannaStory.hydrate(null,102);state.wood=17;state.stone=9;state.campWater=42;state.roleDay=101;
    const save=savePayload();if(!writeSaveData(save))throw Error('Cannot save fixture');
    localStorage.setItem('manna-accessibility-v9',JSON.stringify({font:'simple'}));await caches.open('holy-week-test-keep');const cache=(await caches.keys()).find(k=>k.startsWith('manna-iso-'));return {cache,build:document.querySelector('meta[name=manna-build]').content,save:JSON.parse(localStorage.getItem(SAVE_KEY))};
  });
  console.log('v9 save fixture',prior.build,prior.save.day,prior.save.wood);assert.equal(prior.save.day,101);
  root=latest;
  await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update()});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,{}, {timeout:90000,polling:300});
  await page.waitForFunction(()=>!document.getElementById('swUpdate').hidden,{}, {timeout:20000,polling:200});
  assert.equal(await page.evaluate(()=>document.querySelector('meta[name=manna-build]').content),prior.build);
  await page.locator('#swReload').click();await page.waitForFunction(build=>document.querySelector('meta[name=manna-build]')?.content!==build,prior.build,{timeout:90000,polling:300});await ready();
  const upgraded=await page.evaluate(async()=>({cache:await caches.keys(),save:readSave()?.data,build:document.querySelector('meta[name=manna-build]').content,app:typeof MannaAccessibility!=='undefined',version:APP_VERSION,settings:JSON.parse(localStorage.getItem('manna-accessibility-v9'))}));
  console.log('Accepted update',upgraded.build,upgraded.cache);assert.ok(upgraded.app);assert.equal(upgraded.version,"1.0.0");assert.equal(upgraded.settings.font,"simple");assert.equal(upgraded.save.day,101);assert.equal(upgraded.save.wood,17);assert.equal(upgraded.save.stone,9);assert.equal(upgraded.save.campWater,42);assert.ok(upgraded.cache.includes('holy-week-test-keep'));assert.ok(!upgraded.cache.includes(prior.cache));
  const load=await page.evaluate(()=>{loadGame();return {day:state.day,wood:state.wood,stone:state.stone,water:state.campWater,observances:state.observances,mode:state.mode}});
  console.log('Loaded v9 save in v10',load);assert.equal(load.day,101);assert.equal(load.wood,17);assert.deepEqual(load.observances,{});
  const recovery=await page.evaluate(()=>{
    const good=savePayload();writeSaveData(good);writeSaveData({...good,wood:21});
    localStorage.setItem(SAVE_KEY,'{not JSON');const found=readSave();
    const reject=parseSaveText('{"day":-1}');return {slot:found?.source,wood:found?.data.wood,reject:reject===null};
  });console.log('Corruption recovery',recovery);assert.equal(recovery.slot,'backup');assert.equal(recovery.wood,17);assert.ok(recovery.reject);
  // Restore only isolated fixture's valid save, then cold-launch each language offline.
  await page.evaluate(()=>writeSaveData(savePayload()));await ctx.setOffline(true);
  for(const lang of ['en','es','he','ar']){
    await page.goto(base+'game.html?lang='+lang,{waitUntil:'domcontentloaded',timeout:60000});await ready();
    await page.waitForFunction(l=>I18N.locale===l,lang,{timeout:30000,polling:200});
    const status=await page.evaluate(async l=>{await I18N.ready;const year=await I18N.ensureEventsYear(40);const [locale,manifest,law]=await Promise.all([fetch('locales/'+l+'/observances.json'),fetch('manifest-'+l+'.webmanifest'),fetch('city-gate/data/laws/leviticus.json')]);return {language:I18N.locale,manifest:(await manifest.json()).start_url,locale:locale.ok,law:law.ok,save:readSave()?.data.day,events:year&&I18N.loadedYears[l]?.has("40"),meta:I18N.available[l],yearFetch:await fetch('locales/events/'+l+'/year-40.json').then(async r=>({ok:r.ok,status:r.status,keys:Object.keys(await r.json()).length})).catch(e=>String(e)),loaded:[...(I18N.loadedYears[l]||[])],cache:await caches.keys(),url:location.href,ready:I18N.eventsReady}},lang);
    console.log('Offline direct entry',{language:status.language,manifest:status.manifest,locale:status.locale,law:status.law,save:status.save,events:status.events});assert.equal(status.language,lang);assert.ok(status.locale&&status.law&&status.events);assert.equal(status.manifest,'./game.html?lang='+lang);assert.equal(status.save,101);
  }
  // Both additional public-domain editions are genuinely available offline.
  for(const [version,edition] of [['web','eng_webpb'],['asv','eng_asv']]){
    const result=await page.evaluate(async({version,edition})=>{
      setScriptureVersion(version);
      const corpus=await scriptureCorpus(version),passage=await fetchScriptureText('Exodus 1:11','ar');
      return {edition:corpus.edition,title:passage.title,rows:passage.rows.length,locale:I18N.locale};
    },{version,edition});
    assert.equal(result.edition,edition);assert.equal(result.locale,'ar');assert.equal(result.rows,1);assert.ok(result.title);
    console.log('Offline Bible version',result.title);
  }
  console.log('Page errors',errors);assert.equal(errors.length,0);
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
