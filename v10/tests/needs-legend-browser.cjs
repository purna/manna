/* Real built camp needs and inset journey legend on mobile and desktop. */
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
  const sizes=[[320,568],[390,844],[430,932],[844,390],[1024,768],[1440,900]];
  for(const lang of ['en','es','he','ar']){
   if(lang!=='en')await page.evaluate(()=>localStorage.clear());
   await page.goto('http://manna.test/game.html?lang='+lang,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});
   await page.evaluate(async l=>{
    await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
    state.started=true;state.mode='camp';state.day=1;state.story=MannaStory.hydrate(null,1);state.trial=null;state.raidAlarm=null;state.guidedCampaign=false;state.starterPlanPrepared=true;
    state.visited=new Set(STATIONS.map((s,i)=>s.prologue?i:null).filter(i=>i!==null));state.stationVisits=Object.fromEntries(STATIONS.filter(s=>s.prologue).map(s=>[s.id,{d:1}]));
    state.tribeRoles=emptyTribeRoles();state.campSupply={water:0,wood:0,stone:12,prayed:false};state.manna=12;state.campWater=30;state.wood=0;state.stone=0;state.crewHarvest=null;state.raidLog=[];
    openDailyRoles(true);selectMusterOverviewTab('needs');
   },lang);
   const needs=page.locator('#roleNeeds');
   assert.ok(await needs.isVisible());
   assert.equal(await needs.locator('[data-need-card="water"] [data-water-choice="move"]').count(),1);
   assert.equal(await needs.locator('[data-need-card="water"] [data-water-choice="pray"]').count(),1);
   for(const [width,height] of sizes)for(const scale of [100,140]){
    await page.setViewportSize({width,height});
    await page.evaluate(scale=>{document.documentElement.dataset.textSize=String(scale);document.documentElement.style.setProperty('--manna-text-scale',String(scale/100));renderRoleMuster()},scale);
    const r=await page.evaluate(()=>{
      const body=document.querySelector('#rolesOverlay .panel-body'),f=$('rolesConfirm').getBoundingClientRect();
      const rows=[...$('roleNeeds').querySelectorAll('.need-chip')],groupCounts=[...$('roleNeeds').querySelectorAll('.need-group-count')].map(e=>Number(e.textContent));
      const bad=rows.flatMap(r=>{const b=r.getBoundingClientRect();return [...r.querySelectorAll('.need-head,.need-description,.need-actions button')].filter(e=>{const q=e.getBoundingClientRect();return q.left<b.left-2||q.right>b.right+2||e.scrollWidth>e.clientWidth+3||(e.tagName==='BUTTON'&&q.height<43)}).map(e=>r.dataset.needCard+':'+e.className);});
      const first=rows[0]?.getBoundingClientRect();return {overflow:body.scrollWidth-body.clientWidth,footer:f.bottom<=innerHeight+1&&f.top>=0,bad,groupCounts,rows:rows.length,aligned:rows.every(r=>Math.abs(r.getBoundingClientRect().left-first.left)<2&&Math.abs(r.getBoundingClientRect().width-first.width)<2)};
    });
    assert.ok(r.overflow<=3&&r.footer&&r.aligned&&!r.bad.length&&r.groupCounts.reduce((a,b)=>a+b,0)===r.rows,JSON.stringify({lang,width,height,scale,r}));
    if(lang==='en'&&scale===100&&[390,1440].includes(width))await page.screenshot({path:'/tmp/manna-unified-needs-'+width+'.png'});
    views++;
   }
   await page.setViewportSize({width:390,height:844});
   const old=await page.evaluate(()=>JSON.stringify(state.campSupply));
   await needs.locator('[data-need-card="water"] [data-water-choice="move"]').click();
   assert.ok(await needs.locator('[data-water-choice="confirm-move"]').isVisible());
   await needs.locator('[data-water-choice="cancel-move"]').click();assert.equal(await page.evaluate(()=>JSON.stringify(state.campSupply)),old);
   await needs.locator('[data-need-card="water"] [data-water-choice="pray"]').click();
   assert.ok(await page.evaluate(()=>state.campSupply.prayed&&state.campSupply.water>0));
   assert.equal(await needs.locator('[data-need-card="water"] [data-water-choice="pray"]').count(),0);
   await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));state.mode='playing';openAbout('journey')});
   for(const [width,height] of sizes)for(const scale of [100,140]){
    await page.setViewportSize({width,height});
    await page.evaluate(scale=>{document.documentElement.dataset.textSize=String(scale);document.documentElement.style.setProperty('--manna-text-scale',String(scale/100));renderJourneyMap()},scale);
    const r=await page.evaluate(()=>{
     const frame=document.querySelector('.jm-map-frame'),map=$('aboutMapCanvas').getBoundingClientRect(),legend=frame.querySelector('.jm-legend'),l=legend.getBoundingClientRect(),items=[...legend.children].map(n=>n.getBoundingClientRect()),body=$('aboutOverlay').querySelector('.panel-body');
     return {inside:l.left>=map.left&&l.right<=map.right&&l.top>=map.top&&l.bottom<=map.bottom,left:l.left-map.left,bottom:map.bottom-l.bottom,stack:items.length===4&&items.every((a,i)=>i===0||a.top>=items[i-1].bottom),overflow:body.scrollWidth-body.clientWidth,frame:Math.abs(frame.getBoundingClientRect().height-map.height)<1};
    });
    assert.ok(r.inside&&r.left<=12&&r.bottom<=12&&r.stack&&r.overflow<=3&&r.frame,JSON.stringify({lang,width,height,scale,r}));
    if(lang==='en'&&scale===100&&[390,1440].includes(width)){await page.locator('.jm-map-frame').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/manna-inset-legend-'+width+'.png'})}
    views++;
   }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: '+views+' localized resource ledger and inset map legend views, move/cancel and prayer, fixed footer and no horizontal overflow.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
