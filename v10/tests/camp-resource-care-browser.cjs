/* Camp resource limits and confirmed Camp-care feedback. */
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
  let views=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{await I18N.setLocale(l);state.mode='camp';state.day=4;state.guidedCampaign=false;state.crewHarvest=null;state.roleDay=0;state.campCare=normalizeCampCare(null,state.day);state.campSupply={wood:0,stone:0,water:22};state.tribeRoles=emptyTribeRoles();state.wood=0;state.stone=0;state.manna=12;state.campWater=30;
      let left=13;for(const tr of TRIBES){const n=Math.min(left,tribeCrewCap(tr.name));state.tribeRoles[tr.name].stone=n;left-=n;}
      state.tribeRoles.Judah.watch=1;openDailyRoles(true);},lang);
    for(const [width,height] of [[320,568],[390,844],[945,730],[1440,900]])for(const scale of [100,140]){
      await page.setViewportSize({width,height});await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100))},scale);
      const row=page.locator('#musterDetail [data-release-gather-crews="stone"]:visible');
      assert.equal(await row.count(),1);assert.equal(await row.textContent(),await page.evaluate(()=>t('Release {n} crews',{n:13})));
      const r=await row.evaluate(e=>{let card=e.parentElement,b=e.getBoundingClientRect(),c=card.getBoundingClientRect(),body=$('rolesOverlay').querySelector('.roles-body');return {target:b.height>=44&&b.width>=44,fit:b.left>=c.left-1&&b.right<=c.right+1,scroll:body.scrollWidth-body.clientWidth}});
      assert.ok(r.target&&r.fit&&r.scroll<=3,JSON.stringify({lang,width,height,scale,r}));views++;
      if(width<=1000)assert.ok(await page.locator('#musterDetail [data-bulk-role="stone"][data-bulk-delta="1"]').isDisabled());
      if(lang==='en'&&width===390&&scale===100){await row.scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/manna-stone-limit-phone.png'});}
    }
    await page.setViewportSize({width:390,height:844});
    const before=await page.evaluate(()=>({watch:laborTotals().watch,wood:state.wood,stone:state.stone}));
    await page.locator('#musterDetail [data-release-gather-crews="stone"]:visible').click();
    assert.equal(await page.evaluate(()=>laborTotals().stone),0);
    assert.deepEqual(await page.evaluate(()=>({watch:laborTotals().watch,wood:state.wood,stone:state.stone})),before);
    assert.ok(await page.locator('#musterDetail [data-bulk-role="stone"][data-bulk-delta="1"]').isDisabled());
    await page.locator('#musterDetail [data-bulk-role="camp"][data-bulk-delta="1"]').click();
    assert.equal(await page.evaluate(()=>laborTotals().camp),1);
    await page.evaluate(()=>{state.day=12;state.campCare={lastDay:11,streak:2,judgement:false,healthLost:0};state.crewHarvest={day:12,counts:{camp:0},materials:{householdManna:0,householdWater:0}};state.tribeStats.Judah.health=100;resolveCampCare();state.day=13;state.crewHarvest=null;renderRoleMuster()});
    assert.ok(await page.locator('#campCareNotice').isVisible());
    assert.equal(await page.evaluate(()=>state.tribeStats.Judah.health),92);
    assert.equal(await page.evaluate(()=>state.campCare.judgement),true);
    assert.match(await page.locator('#campCareNotice').textContent(),/8/);
    await page.evaluate(()=>{state.mode='camp';$('rolesOverlay').classList.remove('open')});
  }
  assert.deepEqual(errors,[]);console.log('PASS:',views,'localized stone limitation layouts, real release and Camp allocation, three-day neglect judgement, health and warnings.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
