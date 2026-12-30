/* Regression: real Settings and station controls in all four languages. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('response',r=>{if(r.url().includes('/assets/locations/stations/')&&r.status()===200)requests.push(new URL(r.url()).pathname)});
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.Audio=class{constructor(){this.paused=true;this.volume=0;this.readyState=1}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}addEventListener(){}}});
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();
   const f=path.resolve(root,'.'+(u.pathname==='/'?'/game.html':u.pathname));
   if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
   let body=fs.readFileSync(f);
   if(f.endsWith('three.min.js'))body=body.toString()+';THREE.WebGLRenderer=class{constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={};this.info={render:{},memory:{}};}setSize(){}setPixelRatio(){}render(){}};';
   const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';
   return route.fulfill({status:200,body,contentType:mime});
  });

  let views=0;
  for(const lang of ['en','es','he','ar']){
   if(lang!=='en')await page.evaluate(()=>localStorage.clear());
   await page.goto('http://manna.test/game.html?lang='+lang,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});
   await page.evaluate(async l=>{await I18N.setLocale(l);openSettings();selectSettingsTab('credits')},lang);
   assert.ok(await page.locator('#settingsPanel-credits .credit-developer a').isVisible());
   assert.equal(await page.locator('#settingsPanel-credits .credit-developer a').getAttribute('href'),'https://www.pixelagent.co.uk/');
   assert.equal(await page.locator('#settingsOverlay a[href*="press/"],#creditsOverlay a[href*="press/"],[data-press-kit-link],.settings-press-kit').count(),0);
   assert.equal(await page.locator('#settingsPanel-credits .credit-section').count(),2);
   assert.ok(await page.locator('#settingsPanel-credits .credit-section').first().textContent().then(s=>s.includes('Three.js r128')&&s.includes('Chart.js 4.5.0')&&s.includes('@kurkle/color 0.3.2')));
   assert.ok(await page.locator('#settingsPanel-credits .credit-section').nth(1).textContent().then(s=>s.includes('Free Use Bible API (AO Lab)')&&s.includes('Natural Earth')));
   for(const [width,height] of [[320,568],[390,844],[1440,900]])for(const scale of [100,140]){
    await page.setViewportSize({width,height});
    await page.evaluate(scale=>{document.documentElement.dataset.textSize=String(scale);document.documentElement.style.setProperty('--manna-text-scale',String(scale/100))},scale);
    const bounds=await page.evaluate(()=>{const body=$('settingsOverlay').querySelector('.panel-body'),f=$('settingsClose').getBoundingClientRect();return {overflow:body.scrollWidth-body.clientWidth,footer:f.bottom<=innerHeight+1&&f.top>=0}});
    assert.ok(bounds.overflow<=3&&bounds.footer,JSON.stringify({lang,width,height,scale,bounds}));views++;
    if(width===390&&scale===100&&lang==='en')await page.screenshot({path:'/tmp/manna-new-credits.png'});
   }
   await page.evaluate(()=>selectSettingsTab('controls'));
   await page.locator('.settings-calendar summary').click();
   await page.locator('.settings-effects summary').click();
   assert.ok(await page.locator('.settings-calendar p').first().isVisible());
   assert.ok(await page.locator('.settings-effects p').last().isVisible());
   await page.evaluate(()=>{closeSettings();document.documentElement.dataset.textSize='100';document.documentElement.style.setProperty('--manna-text-scale','1')});
   await page.locator('#menuBegin').evaluate(e=>e.click());
   for(const [i,id] of ['rameses','succoth','etham','pihahirot'].entries()){
    await page.waitForFunction(id=>state.mode==='station'&&state.focusStation?.id===id,id);
    assert.equal(await page.locator('#stationRouteStops li').count(),i+1);
    assert.deepEqual(await page.evaluate(()=>stationRouteRows(state.focusStation).map(r=>r.atlasOrder)),Array.from({length:i+1},(_,n)=>n+1));
    assert.equal(await page.locator('#stationInstruction').isVisible(),false);
    assert.ok(await page.locator('#stationText').textContent().then(s=>s.length>45));
    for(const [width,height] of [[320,568],[390,844],[1440,900]])for(const scale of [100,140]){
     await page.setViewportSize({width,height});
     await page.evaluate(scale=>{document.documentElement.dataset.textSize=String(scale);document.documentElement.style.setProperty('--manna-text-scale',String(scale/100));drawStationRoute(state.focusStation)},scale);
     const r=await page.evaluate(()=>{const body=$('stationOverlay').querySelector('.panel-body'),f=$('stationContinue').getBoundingClientRect(),c=$('stationRouteMap').getBoundingClientRect();return {overflow:body.scrollWidth-body.clientWidth,footer:f.bottom<=innerHeight+1&&f.top>=0,wide:c.width>180&&c.right<=innerWidth+1}});
     assert.ok(r.overflow<=3&&r.footer&&r.wide,JSON.stringify({lang,id,width,height,scale,r}));views++;
     if(width===390&&scale===100&&lang==='en')await page.screenshot({path:'/tmp/manna-station-'+id+'-390.png'});
     if(width===1440&&scale===100&&lang==='en')await page.screenshot({path:'/tmp/manna-station-'+id+'-desktop.png'});
    }
    await page.locator('#stationContinue').evaluate(e=>e.click());
   }
   assert.equal(await page.evaluate(()=>journeyReachedCount()),4);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: '+views+' localized Settings and progressive station views; all four historical stops, no premature route credit, readable fixed footers and technical notes in Settings.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
