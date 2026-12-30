/* Ranked collection controls: desktop and mobile, four languages. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:655},serviceWorkers:'block'}),errors=[],requests=[];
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
  await page.goto('http://manna.test/game.html?lang=en',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});
  await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.day=2;state.trial=null;state.raidAlarm=null;state.story=MannaStory.hydrate(null,2);state.roleDay=2;updateHud(true);});


  let checks=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{await I18N.setLocale(l);state.mode='camp';state.day=10;state.guidedCampaign=false;state.crewHarvest=null;state.roleDay=0;state.lastCampMoveDay=0;state.travelDay=null;state.campMoveSearchFailure=null;state.campSupply={wood:0,stone:30,water:30};state.tribeRoles=emptyTribeRoles();state.wood=0;state.stone=0;state.manna=3;state.campWater=20;openDailyRoles(true);selectMusterOverviewTab('stores');},lang);
    for(const [width,height] of [[320,568],[390,844],[945,730],[1440,900]])for(const scale of [100,140]){
      await page.setViewportSize({width,height});await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100));selectMusterOverviewTab('stores');},scale);
      await page.locator('[data-forecast-resource="wood"] [data-forecast-need="wood"]').click();
      const v=await page.evaluate(()=>({tab:musterOverviewTab,focused:document.activeElement?.dataset?.needCard,fit:$('rolesOverlay').querySelector('.roles-body').scrollWidth-$('rolesOverlay').querySelector('.roles-body').clientWidth}));
      assert.equal(v.tab,'needs');assert.equal(v.focused,'wood');assert.ok(v.fit<=3,JSON.stringify({lang,width,scale,v}));checks++;
    }
    await page.evaluate(()=>{globalThis.testSearches=0;globalThis.realFindCampSite=findCampSite;findCampSite=()=>{testSearches++;return null;};state.campMoveSearchFailure=null;selectMusterOverviewTab('needs');});
    const wood=page.locator('[data-need-card="wood"] [data-water-resource="wood"]');
    await wood.click();assert.ok(await wood.isDisabled());assert.equal(await page.locator('#musterMoveNotice[role=alert]').count(),1);assert.equal(await page.evaluate(()=>testSearches),2);
    await page.evaluate(()=>{resolveCampWaterChoice('move','wood');});assert.equal(await page.evaluate(()=>testSearches),2);
    await page.evaluate(()=>{state.day++;renderRoleMuster();findCampSite=realFindCampSite;});assert.ok(await wood.isEnabled());
  }
  // A chosen tower gets actual Watch staffing without reallocating any existing duty.
  await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));state.mode='playing';state.day=10;state.roleDay=10;state.trial=null;state.tribeRoles=emptyTribeRoles();state.tribeRoles.Judah.watch=1;state.tribeRoles.Judah.manna=1;state.tribeRoles.Dan.water=1;state.watchDuty={Judah:1};structures=[{kind:'sentry',level:1,x:CAMP.x+4,y:CAMP.y+4},{kind:'tower',level:2,x:CAMP.x+5,y:CAMP.y+5}];openDefendMenu(false);selectPlacedDefense(structures[1]);});
  assert.ok(await page.locator('.defense-crew-pool').isVisible());await page.locator('[data-defense-piece="assign-watch"]').click();
  assert.ok(await page.evaluate(()=>campDefenseStaffing().get(structures[0])===100&&campDefenseStaffing().get(structures[1])===200&&state.tribeRoles.Judah.manna===1&&state.tribeRoles.Dan.water===1));
  assert.equal(await page.locator('[data-defense-piece="assign-watch"]').count(),0);
  assert.deepEqual(errors,[]);console.log('PASS: '+checks+' warning routes, blocked relocation and retry, direct Watch staffing without removing work');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
