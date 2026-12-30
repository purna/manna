/* Actual grain-store shortcut: draft idle crews, real delivery, no duplicate harvest. */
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
  let staleMarkup=false;
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();
   const f=path.resolve(root,'.'+(u.pathname==='/'?'/game.html':u.pathname));
   if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
   let body=fs.readFileSync(f);
   if(staleMarkup&&f.endsWith('game.html'))body=body.toString().replace(/<button[^>]*id="campGranaryAssign"[^>]*>[\s\S]*?<\/button>/,'');
   if(f.endsWith('three.min.js'))body=body.toString()+';THREE.WebGLRenderer=class{constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={};this.info={render:{},memory:{}};}setSize(){}setPixelRatio(){}render(){}};';
   const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';
   return route.fulfill({status:200,body,contentType:mime});
  });



  let views=0;
  for(const lang of ['en','es','he','ar']){
   if(lang!=='en')await page.evaluate(()=>localStorage.clear());
   await page.goto('http://manna.test/game.html?lang='+lang,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});
   await page.evaluate(async l=>{
    await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
    state.started=true;state.mode='playing';state.day=1;state.story=MannaStory.hydrate(null,1);state.trial=null;state.raidAlarm=null;state.guidedCampaign=false;state.starterPlanPrepared=true;
    state.visited=new Set(STATIONS.map((s,i)=>s.prologue?i:null).filter(i=>i!==null));state.tribeRoles=emptyTribeRoles();
    state.campSupply={water:40,wood:20,stone:12,prayed:false};state.manna=12;state.campWater=34;state.wood=0;state.stone=0;state.crewHarvest=null;state.roleDay=0;
    openCamp();selectCampTab($('campBuildTab'));
   },lang);
   assert.equal(await page.locator('[data-build="granary"]').isDisabled(),true);
   assert.equal(await page.locator('#campGranaryAssign').textContent(),await page.evaluate(()=>t('Assign wood crews')));
   for(const [width,height] of [[320,568],[390,844],[1440,900]])for(const scale of [100,140]){
    await page.setViewportSize({width,height});
    const r=await page.evaluate(scale=>{
     document.documentElement.dataset.textSize=String(scale);document.documentElement.style.setProperty('--manna-text-scale',String(scale/100));
     const card=$('campGranaryAssign').closest('.camp-build-card').getBoundingClientRect(),body=$('campOverlay').querySelector('.panel-body'),f=$('campClose').getBoundingClientRect();
     const btns=[...$('campGranaryAssign').parentElement.querySelectorAll('button')].map(e=>e.getBoundingClientRect());
     const a=btns[0],b=btns[1];return {inside:btns.every(e=>e.left>=card.left&&e.right<=card.right&&e.height>=43),overlap:Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1,overflow:body.scrollWidth-body.clientWidth,footer:f.top>=0&&f.bottom<=innerHeight+1};
    },scale);
    assert.ok(r.inside&&!r.overlap&&r.overflow<=3&&r.footer,JSON.stringify({lang,width,height,scale,r}));views++;
    if(lang==='en'&&scale===100&&width===390)await page.screenshot({path:'/tmp/manna-granary-wood-card.png'});
   }
   await page.locator('#campGranaryAssign').click();
   assert.equal(await page.evaluate(()=>state.mode),'roles');assert.ok(await page.locator('#granaryWoodGuide').isVisible());
   for(const [width,height] of [[320,568],[390,844],[1440,900]])for(const scale of [100,140]){
    await page.setViewportSize({width,height});
    const r=await page.evaluate(scale=>{
     document.documentElement.dataset.textSize=String(scale);document.documentElement.style.setProperty('--manna-text-scale',String(scale/100));
     const body=$('rolesOverlay').querySelector('.panel-body'),guide=$('granaryWoodGuide'),btn=guide.querySelector('[data-granary-assign]').getBoundingClientRect(),f=$('rolesConfirm').getBoundingClientRect();
     return {overflow:body.scrollWidth-body.clientWidth,guide:guide.scrollWidth-guide.clientWidth,button:btn.height>=43,footer:f.top>=0&&f.bottom<=innerHeight+1};
    },scale);
    assert.ok(r.overflow<=3&&r.guide<=3&&r.footer&&r.button,JSON.stringify({lang,width,height,scale,r}));views++;
    if(lang==='en'&&scale===100&&width===390)await page.screenshot({path:'/tmp/manna-granary-wood-guide.png'});
   }
   const planned=await page.evaluate(()=>{const p=granaryWoodPlan(true);return {count:p.count,expected:p.expected,stock:state.wood,local:state.campSupply.wood,other:JSON.stringify(TRIBES.map(tr=>Object.fromEntries(Object.entries(state.tribeRoles[tr.name]).filter(([k])=>k!=='wood'))))}});
   assert.equal(planned.count,6);assert.equal(planned.expected,6);assert.equal(planned.stock,0);
   await page.locator('[data-granary-assign]').click();
   const draft=await page.evaluate(()=>({wood:laborTotals().wood,stock:state.wood,local:state.campSupply.wood,other:JSON.stringify(TRIBES.map(tr=>Object.fromEntries(Object.entries(state.tribeRoles[tr.name]).filter(([k])=>k!=='wood'))))}));
   assert.deepEqual(draft,{wood:6,stock:0,local:20,other:planned.other});
   await page.locator('#rolesConfirm').click();assert.equal(await page.evaluate(()=>state.mode),'camp');
   assert.equal(await page.evaluate(()=>state.wood),6);assert.equal(await page.locator('[data-build="granary"]').isEnabled(),true);
   assert.equal(await page.locator('#campGranaryAssign').isVisible(),false);
   // A second plan after today's deliveries is a tomorrow draft, not another harvest.
   await page.evaluate(()=>{state.wood=0;state.tribeRoles=emptyTribeRoles();state.campSupply.wood=20;updateCampUI()});
   await page.locator('#campGranaryAssign').click();assert.equal(await page.evaluate(()=>granaryWoodPlan(true).nextDay),true);
   await page.locator('[data-granary-assign]').click();await page.locator('#rolesConfirm').click();assert.equal(await page.evaluate(()=>state.wood),0);
   assert.equal(await page.locator('#campGranaryAssign').textContent(),await page.evaluate(()=>t('Review wood crews')));
   assert.ok(await page.locator('[data-build="granary"]').isDisabled());
   // Exhausted source never offers an ineffective gathering allocation.
   await page.evaluate(()=>{state.campSupply.wood=0;state.tribeRoles=emptyTribeRoles();updateCampUI()});
   assert.equal(await page.locator('#campGranaryAssign').textContent(),await page.evaluate(()=>t('Review camp needs')));
   await page.locator('#campGranaryAssign').click();
   assert.ok(await page.locator('#musterOverviewNeeds').isVisible());
   assert.equal(await page.locator('[data-muster-need="wood"]').count(),0);
  }
  // Reproduce the reported mixed-build failure: current script, older HTML
  // without the new button. All subsequent overlay handlers must still bind.
  staleMarkup=true;
  await page.evaluate(()=>localStorage.clear());
  await page.goto('http://manna.test/game.html?lang=en',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});
  assert.equal(await page.locator('#campGranaryAssign').count(),0);
  await page.evaluate(async()=>{
    await I18N.setLocale('en');document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));
    state.started=true;state.mode='playing';state.day=1;state.story=MannaStory.hydrate(null,1);state.trial=null;state.raidAlarm=null;state.guidedCampaign=false;
    state.visited=new Set(STATIONS.map((s,i)=>s.prologue?i:null).filter(i=>i!==null));
    state.tribeRoles=emptyTribeRoles();state.campSupply={water:40,wood:20,stone:12,prayed:false};state.wood=0;state.roleDay=0;
    openCamp();selectCampTab($('campBuildTab'));
  });
  await page.locator('#campRoles').click();
  assert.equal(await page.evaluate(()=>state.mode),'roles');
  await page.locator('#rolesConfirm').click();
  assert.equal(await page.evaluate(()=>state.mode),'camp');
  await page.locator('#campDefend').click();
  assert.notEqual(await page.evaluate(()=>state.mode),'camp');
  assert.deepEqual(errors,[]);
  console.log('PASS: mixed-build shell without optional button; later overlay handlers still work.');
  console.log('PASS: '+views+' localized card and targeted plan layouts; exact six idle crews, genuine harvest, no duplicate delivery, exhausted source feedback.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
