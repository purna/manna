/* Actual built-game DOM and campaign transitions; unrelated rendering is suppressed. */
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
  await page.goto('http://manna.test/game.html?lang=en',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});
  await page.locator('#menuBegin').evaluate(e=>e.click());

  for(const id of ['rameses','succoth','etham','pihahirot']){
    await page.waitForFunction(id=>state.focusStation?.id===id,id);
    await page.locator('#stationContinue').click();
  }
  await page.waitForFunction(()=>state.tutorialStep===0&&state.mode==='playing');
  assert.ok(await page.locator('#tutorialNext').isVisible());
  const before=await page.evaluate(()=>({hour:state.hour,health:state.health}));
  await page.evaluate(()=>update(.5));
  assert.deepEqual(await page.evaluate(()=>({hour:state.hour,health:state.health})),before);
  // Day-one biblical story may open as soon as the prologue closes.
  // Read/acknowledge the real modal before using the field controls.
  for(let i=0;i<8&&await page.evaluate(()=>state.mode==='event');i++){
    await page.waitForFunction(()=>!storyBusy&&!!document.querySelector('#eventOverlay button[data-event-action]'));
    const option=page.locator('button[data-event-action^="story:select:"]').first();
    if(await option.isVisible()){await option.click();await page.locator('[data-event-action="story:confirm"]').click();}
    await page.locator('[data-event-action="story:continue"]').click();
    await page.waitForFunction(()=>!storyBusy);
    await page.evaluate(()=>{if(state.mode==='playing')maybeOpenStory()});
  }
  await page.waitForFunction(()=>state.mode==='playing'||state.mode==='roles');
  if(await page.evaluate(()=>state.mode==='playing'))await page.locator('#tutorialNext').click();
  await page.waitForFunction(()=>state.mode==='roles');
  assert.ok(await page.locator('#musterLearningGuide').isVisible());
  assert.equal(await page.locator('.muster-layout').isVisible(),false);
  const first=await page.evaluate(()=>({roleDay:state.roleDay,receipt:state.crewHarvest,totals:laborTotals(),cap:TRIBES.reduce((n,tr)=>n+tribeCrewCap(tr.name),0),forecast:musterStoreProjection()}));
  assert.equal(first.roleDay,0);assert.equal(first.receipt,null);assert.equal(Object.values(first.totals).reduce((a,b)=>a+b,0),first.cap);
  assert.equal(first.forecast.foodShort,0);assert.equal(first.forecast.waterShort,0);
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{await I18N.setLocale(l);renderRoleMuster();},lang);
    for(const size of [[320,568],[390,844],[1440,900]]){
      await page.setViewportSize({width:size[0],height:size[1]});
      const bounds=await page.evaluate(()=>{const body=document.querySelector('.roles-body'),footer=$('rolesConfirm').getBoundingClientRect();return {overflow:body.scrollWidth>body.clientWidth+3,footer:footer.bottom<=innerHeight+1&&footer.top>=0,heading:$('musterLearningGuide').querySelector('h3').textContent}});
      assert.equal(bounds.overflow,false,JSON.stringify({lang,size,bounds}));assert.equal(bounds.footer,true);
      assert.equal(bounds.heading,await page.evaluate(()=>t('First-day starter plan')));
    }
  }
  await page.evaluate(async()=>{await I18N.setLocale('en');renderRoleMuster()});
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'/tmp/manna-first-day-guided.png'});
  await page.locator('[data-starter-edit]').click();
  assert.equal(await page.locator('.mobile-muster-picker').isVisible(),true);
  await page.locator('#rolesConfirm').click();
  assert.equal(await page.evaluate(()=>state.tutorialStep),1);
  const save=await page.evaluate(()=>JSON.parse(JSON.stringify(savePayload())));
  assert.equal(save.guidedCampaign,true);assert.equal(save.tutorialStep,1);assert.equal(save.crewHarvest.day,1);
  await page.evaluate(save=>applySaveData(save),save);
  assert.equal(await page.evaluate(()=>state.tutorialStep),1);
  assert.equal(await page.evaluate(()=>state.crewHarvest.day),1);
  await page.evaluate(()=>{state.player.x+=2;updateTutorial()});
  assert.equal(await page.evaluate(()=>state.tutorialStep),2);
  await page.locator('#tutorialNext').click();
  assert.equal(await page.evaluate(()=>state.mode),'camp');
  await page.evaluate(()=>{closeCamp();updateTutorial()});
  assert.equal(await page.evaluate(()=>state.tutorialStep),3);
  await page.evaluate(()=>{hideTutorial();state.day=8;state.hour=6;state.story=MannaStory.hydrate(null,9);state.roleDay=7;state.crewHarvest=null;state.mode='playing';openDailyRoles(true)});
  assert.equal(await page.locator('#musterPlanFocus').inputValue(),'essentials');
  await page.locator('[data-auto-muster=assign]').click();
  const basic=await page.evaluate(()=>laborTotals());
  await page.locator('#musterPlanFocus').selectOption('watch');
  await page.locator('[data-auto-muster=assign]').click();
  const watch=await page.evaluate(()=>laborTotals());
  assert.ok(watch.watch>basic.watch);
  await page.locator('[data-auto-muster=undo]').click();
  assert.deepEqual(await page.evaluate(()=>laborTotals()),basic);
  await page.locator('#rolesConfirm').click();
  assert.equal(await page.evaluate(()=>state.mode),'roles');
  assert.equal(await page.locator('#rolePlanWarning').isVisible(),true);
  assert.equal(await page.locator('#rolesConfirm').textContent(),'Begin anyway');
  await page.screenshot({path:'/tmp/manna-day8-guided.png'});
  await page.locator('#rolesConfirm').click();
  assert.equal(await page.evaluate(()=>state.mode),'playing');
  assert.deepEqual(errors,[]);
  console.log('PASS: guided opening, paused clock, localized responsive first-day starter plan, real confirmation, save/resume, action-linked guide and distinct day-eight planning choices.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
