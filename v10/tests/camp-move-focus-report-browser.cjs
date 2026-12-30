/* Camp survival moves, full/focused Assign, Hebrew months and icon-led reports. */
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

  await page.evaluate(()=>{state.mode='camp';state.day=4;state.roleDay=3;state.hour=6;state.crewHarvest=null;state.duskDone=false;state.travelDay=null;state.lastCampMoveDay=0;state.story=MannaStory.hydrate(null,4);state.campSupply={water:0,food:0,wood:0,stone:0};state.manna=0;state.campWater=0;state.wood=8;state.stone=6;state.tribeRoles=emptyTribeRoles();state.guidedCampaign=true;openDailyRoles(true);});
  const before=await page.evaluate(()=>({x:CAMP.x,y:CAMP.y,wood:state.wood,water:state.campWater}));
  assert.ok(await page.locator('#musterRelocation .critical').isVisible());await page.locator('#rolesConfirm').click();assert.equal(await page.evaluate(()=>state.mode),'roles');assert.ok(await page.locator('#rolePlanWarning').isVisible());
  await page.locator('#musterRelocation [data-water-choice="move"]').click();
  assert.ok(await page.locator('#musterRelocation [data-water-choice="confirm-move"]').isVisible());assert.equal(await page.evaluate(()=>CAMP.x),before.x);
  await page.locator('#musterRelocation [data-water-choice="confirm-move"]').click();
  const moved=await page.evaluate(()=>({x:CAMP.x,y:CAMP.y,wood:state.wood,water:state.campWater,fresh:localCampSupply().water,food:localCampSupply().food,travel:state.travelDay,last:state.lastCampMoveDay,day:state.day}));
  assert.ok((moved.x!==before.x||moved.y!==before.y)&&moved.wood===0&&moved.water===0&&moved.fresh>0&&moved.food>0&&moved.travel===null&&moved.last===moved.day,JSON.stringify(moved));
  await page.locator('#roleSummary [data-auto-muster="assign"]').evaluate(e=>e.click());
  const allocation=await page.evaluate(()=>({total:Object.values(laborTotals()).reduce((a,b)=>a+b,0),cap:TRIBES.reduce((n,t)=>n+tribeCrewCap(t.name),0),roles:laborTotals(),water:state.campWater}));assert.equal(allocation.total,allocation.cap);assert.ok(allocation.roles.water>0&&allocation.roles.camp>0);assert.equal(allocation.water,0);
  await page.evaluate(()=>{confirmDailyRoles();if(state.mode==='roles')confirmDailyRoles()});
  const receipt=await page.evaluate(()=>({day:state.crewHarvest?.day,water:state.campWater,food:state.manna}));assert.equal(receipt.day,4);assert.ok(receipt.water>0&&receipt.food>0);
  await page.evaluate(()=>deliverDailyCrewHarvest());assert.deepEqual(await page.evaluate(()=>({day:state.crewHarvest?.day,water:state.campWater,food:state.manna})),receipt);
  let layouts=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));state.mode='camp';state.day=8;state.roleDay=7;state.crewHarvest=null;state.travelDay=null;state.lastCampMoveDay=0;state.story=MannaStory.hydrate(null,9);state.story.completed.manna={acknowledged:true};state.campSupply={water:20,food:12,wood:12,stone:12};state.manna=0;state.campWater=21;state.tribeRoles=emptyTribeRoles();openDailyRoles(true)},lang);
    assert.equal(await page.locator('#musterPlanFocus').inputValue(),'balanced');
    await page.locator('#roleSummary [data-auto-muster="assign"]').evaluate(e=>e.click());
    const before=await page.evaluate(()=>({total:Object.values(laborTotals()).reduce((n,v)=>n+v,0),cap:TRIBES.reduce((n,tr)=>n+tribeCrewCap(tr.name),0),watch:laborTotals().watch}));assert.equal(before.total,before.cap);
    await page.locator('#musterPlanFocus').selectOption('watch');
    // Selecting focus alone never replaces the current draft.
    assert.equal(await page.evaluate(()=>laborTotals().watch),before.watch);
    await page.locator('#musterFocusAssign').evaluate(e=>e.click());
    const after=await page.evaluate(()=>({total:Object.values(laborTotals()).reduce((n,v)=>n+v,0),watch:laborTotals().watch}));assert.ok(after.watch>before.watch&&after.total===before.cap,JSON.stringify({before,after}));
    for(const [width,height] of [[945,730],[390,844],[320,568],[568,320]])for(const scale of [100,140]){
      await page.setViewportSize({width,height});await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100))},scale);
      const g=await page.evaluate(()=>{const row=$('musterPlanFocus').parentElement,b=$('musterFocusAssign'),s=$('musterPlanFocus');const r=b.getBoundingClientRect(),q=s.getBoundingClientRect();return {fit:row.scrollWidth<=row.clientWidth+3,h:r.height,adjacent:Math.abs(r.y-q.y)<6}});assert.ok(g.fit&&g.h>=44&&g.adjacent,JSON.stringify({lang,width,height,scale,g}));layouts++;
      if(lang==='en'&&width===390&&scale===100){await page.locator('#musterFocusAssign').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/manna-planning-focus.png'});}
    }
    await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));state.mode='playing';state.day=7;state.weekly=MannaWeekly.createWeeklyState();state.weekly.tracks.order=60;people[0].trait='lazy';people[0].hoard=0;const r={year:1,month:1,nextYear:1,nextMonth:2,successes:['Success'],failures:[],fixes:[],offenders:[{index:0,name:people[0].name,tribe:people[0].tribe,trait:'lazy',hoard:0}],summary:{population:625550,livestock:270,faith:81,campWater:21,manna:0,stations:4,tracks:{health:100,food:93,water:100,faith:96,order:60}}};showReport(r);selectReportTab('discipline');});
    const buttonText=await page.locator('#reportContinue').textContent();assert.ok(buttonText.includes(await page.evaluate(()=>t('Iyar')))&&buttonText.includes('2'));
    assert.equal(await page.locator('#reportOffenders .report-offender-actions button svg').count(),3);
    await page.locator('#reportOffenders [data-action="assign"]').evaluate(e=>e.click());
    const effects=await page.evaluate(()=>state.lastReport.offenders[0].effects);assert.equal(effects.order,1);assert.equal(await page.evaluate(()=>state.weekly.tracks.order),61);
    assert.ok((await page.locator('#reportOffenders .trial-effects').innerText()).includes(await page.evaluate(()=>t('Order'))));
    await page.evaluate(()=>{$('reportOverlay').classList.remove('open');state.mode='playing'});
  }
  assert.deepEqual(errors,[]);console.log('PASS: actual emergency move and fresh collection; separate main and focused Assign; '+layouts+' responsive layouts; true order effects and Hebrew month names.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
