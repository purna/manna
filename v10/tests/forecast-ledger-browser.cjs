/* Forecast ledger: genuine game projection, actual action controls, all languages. */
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



  let checks=0;
  for(const lang of ['en','es','he','ar']){
   if(lang!=='en')await page.evaluate(()=>localStorage.clear());
   await page.goto('http://manna.test/game.html?lang='+lang,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});
   await page.evaluate(async l=>{
    await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
    state.started=true;state.mode='camp';state.day=1;state.story=MannaStory.hydrate(null,1);state.trial=null;state.raidAlarm=null;state.guidedCampaign=false;
    state.visited=new Set(STATIONS.map((s,i)=>s.prologue?i:null).filter(i=>i!==null));
    state.tribeRoles=emptyTribeRoles();state.campSupply={water:0,wood:0,stone:12,prayed:false};state.manna=3;state.campWater=34;state.wood=0;state.stone=0;state.wool=4;state.crewHarvest=null;state.raidLog=[];
    openDailyRoles(true);selectMusterOverviewTab('stores');
   },lang);
   for(const phase of ['planning','delivered']){
    if(phase==='delivered')await page.evaluate(()=>{deliverDailyCrewHarvest();renderRoleMuster()});
    for(const [width,height] of [[320,568],[390,844],[430,932],[844,390],[1440,900]])for(const scale of [100,140]){
     await page.setViewportSize({width,height});
     const r=await page.evaluate(scale=>{
       document.documentElement.dataset.textSize=String(scale);document.documentElement.style.setProperty('--manna-text-scale',String(scale/100));renderRoleMuster();
       const projection=musterStoreProjection(),format=n=>Number(n).toLocaleString(I18N.locale),body=$('rolesOverlay').querySelector('.panel-body'),footer=$('rolesConfirm').getBoundingClientRect();
       const rows=[...$('musterSupplies').querySelectorAll('[data-forecast-resource]')];
       const title=$('musterSupplies').querySelector('.collection-header h3').getBoundingClientRect(),history=$('musterSupplies').querySelector('.collection-header button').getBoundingClientRect();
       const headerOverlap=Math.min(title.right,history.right)-Math.max(title.left,history.left)>1&&Math.min(title.bottom,history.bottom)-Math.max(title.top,history.top)>1;
       const actual=rows.every(row=>{
        const key=row.dataset.forecastResource,values=[...row.querySelectorAll('.forecast-metrics dd')].map(e=>e.textContent);
        return values.join('|')===[format(projection.now[key]),'+'+format(projection.incoming[key]),format(projection.projected[key])].join('|');
       });
       const bad=rows.flatMap(row=>{const b=row.getBoundingClientRect();return [...row.querySelectorAll('h4,dd,.forecast-card-status')].filter(e=>{const q=e.getBoundingClientRect();return q.left<b.left-2||q.right>b.right+2||e.scrollWidth>e.clientWidth+3}).map(e=>row.dataset.forecastResource+':'+e.tagName);});
       const wood=rows.find(row=>row.dataset.forecastResource==='wood'),need=musterNeeds().find(n=>n.id==='wood');
       const water=rows.find(row=>row.dataset.forecastResource==='water');
       return {count:rows.length,actual,bad,headerOverlap,wood:wood.textContent.includes(t('{n} short of {target}',{n:need.short,target:need.target})),dry:water.textContent.includes(t('Water source exhausted')),suggestions:$('musterSupplies').querySelector('.forecast-next-steps').textContent.includes(t('Water source exhausted.')),footer:footer.top>=0&&footer.bottom<=innerHeight+1,overflow:body.scrollWidth-body.clientWidth};
     },scale);
     assert.ok(r.count===5&&r.actual&&!r.headerOverlap&&r.wood&&r.dry&&r.suggestions&&r.footer&&r.overflow<=3&&!r.bad.length,JSON.stringify({phase,lang,width,height,scale,r}));checks++;
     if(lang==='en'&&scale===100&&[390,1440].includes(width))await page.screenshot({path:'/tmp/manna-supplies-'+phase+'-'+width+'.png'});
    }
   }
   await page.setViewportSize({width:390,height:844});
   const before=await page.evaluate(()=>JSON.stringify(state.tribeRoles));
   await page.locator('.forecast-all-resource-details summary').click();
   assert.ok(await page.locator('.forecast-all-resource-details p').first().isVisible());
   await page.locator('.forecast-next-steps [data-forecast-tab="needs"]').click();assert.ok(await page.locator('#musterOverviewNeeds').isVisible());
   await page.locator('[data-overview-tab="stores"]').click();
   await page.locator('[data-stores-view="history"]').click();assert.ok(await page.locator('[data-stores-view="forecast"]').isVisible());
   await page.locator('[data-stores-view="forecast"]').click();
   assert.ok(await page.locator('.forecast-ledger').isVisible());
   assert.equal(await page.evaluate(()=>JSON.stringify(state.tribeRoles)),before);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: '+checks+' forecast layouts, exact game projection, concrete shortfalls, next actions, history and unchanged crew plan.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
