/* Compact raid briefing, clear choices, and expanded outcome. */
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

  let checks=0,reportChecks=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{
      await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
      state.mode='playing';state.started=true;state.day=15;state.roleDay=15;state.hour=20;state.story=MannaStory.hydrate(null,16);state.health=100;state.faith=100;state.watchDuty=Object.fromEntries(TRIBES.map(t=>[t.name,t.name==='Levi'?0:tribeCrewCap(t.name)]));state.manna=40;state.campWater=70;state.wood=20;state.stone=20;state.silver=20;state.tutorialStep=-1;state.tutorialDone=true;state.raidSpawned=false;state.nightDone=false;state.raidAlarm=null;raiders=[];beginMonthTracking();beginYearTracking();spawnRaid(false,true);
      state.raidAlarm.priorLoss={flocks:2,manna:0,silver:0};renderRaidDefense();
    },lang);
    assert.ok(await page.locator('#raidOverlay').isVisible());
    for(const [width,height] of [[1440,900],[945,730],[390,844],[320,568],[568,320]])for(const scale of [100,140]){
      await page.setViewportSize({width,height});await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100));$('raidMore').open=false;},scale);
      const result=await page.evaluate(()=>{const body=$('raidOverlay').querySelector('.panel-body'),cards=[...$('raidChoices').querySelectorAll('button')],b=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom,right:r.right}};return {cards:cards.map(b),intro:b($('raidIntro')),details:b($('raidMore')),fit:body.scrollWidth-body.clientWidth,open:$('raidMore').open,labels:cards.map(e=>e.innerText),enabled:cards.map(e=>!e.disabled)};});
      assert.equal(result.cards.length,3);assert.ok(!result.open&&result.fit<=3&&result.cards.every(c=>c.w>=44&&c.h>=44&&c.y>=result.intro.bottom-2&&c.bottom<=result.details.y+2)&&result.labels.every(Boolean),JSON.stringify({lang,width,height,scale,result}));
      assert.ok(result.enabled.every(Boolean),JSON.stringify({lang,width,height,scale,result}));
      assert.ok((width>620)===(Math.abs(result.cards[0].y-result.cards[1].y)<3),JSON.stringify({lang,width,height,scale,result}));
      if(lang==='en'&&scale===100&&[390,945].includes(width))await page.screenshot({path:'/tmp/manna-raid-brief-'+width+'.png'});
      checks++;
    }
    await page.setViewportSize({width:390,height:844});
    await page.locator('#raidMore summary').click();assert.ok(await page.locator('#raidScout').isVisible());
    await page.locator('#raidMore summary').click();assert.equal(await page.locator('#raidScout').isVisible(),false);
    // A game-only fixture with insufficient silver and no reserve keeps options unavailable.
    await page.evaluate(()=>{state.silver=0;for(const tr of TRIBES)state.watchDuty[tr.name]=0;renderRaidDefense()});
    assert.ok(await page.locator('[data-raid-action="tribute"]').isDisabled());
    assert.ok(await page.locator('[data-raid-muster]').isDisabled());
    assert.ok(await page.locator('[data-raid-action="watch"]').isEnabled());
    await page.evaluate(()=>renderQuickRaidOutcome({label:'Defense',success:false,stolen:0,flocksLost:47,silverLost:3,recoverable:{manna:0,silver:3,flocks:47},healthLost:4,tentsLit:1,damage:{tents:1,postsDamaged:1}},true));
    assert.ok(await page.locator('#raidScout').isVisible());
    assert.equal(await page.locator('#raidChoices').isVisible(),false);
    assert.ok(await page.locator('#raidRetreat').isVisible());
    assert.equal(await page.locator('#raidScout .raid-outcome-metric.zero:visible').count(),0);
    assert.equal(await page.locator('#raidScout .raid-outcome-metric.changed:visible').count(),8);
    for(const [width,height] of [[945,730],[390,844],[320,568],[568,320]])for(const scale of [100,140]){
      await page.setViewportSize({width,height});await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100))},scale);
      const report=await page.evaluate(()=>{const scout=$('raidScout'),body=$('raidOverlay').querySelector('.panel-body'),rect=e=>e.getBoundingClientRect();return {width:body.scrollWidth-body.clientWidth,icons:[...scout.querySelectorAll('.raid-outcome-metric.changed .raid-metric-icon')].map(e=>rect(e).width),sections:[...scout.querySelectorAll('.raid-outcome-group:not(.neutral)')].map(e=>e.className),cta:rect($('raidRetreat')).bottom,zeros:scout.querySelector('.raid-zero-details').open}});
      assert.ok(report.width<=3&&report.icons.every(w=>w>=30)&&report.sections.length===3&&report.cta<=height+1&&!report.zeros,JSON.stringify({lang,width,height,scale,report}));reportChecks++;
      if(lang==='en'&&scale===100&&[945,390].includes(width))await page.screenshot({path:'/tmp/manna-raid-report-'+width+'.png'});
    }
    await page.locator('.raid-zero-details summary').click();assert.ok(await page.locator('#raidScout .raid-outcome-metric.zero').first().isVisible());
    await page.evaluate(()=>renderQuickRaidOutcome({label:'Defense',success:true},true));
    assert.equal(await page.locator('#raidScout .raid-outcome-metric.changed').count(),0);
    assert.ok(await page.locator('.raid-no-changes').isVisible());

  }
  assert.deepEqual(errors,[]);console.log('PASS:',checks,'localized briefing layouts;',reportChecks,'raid-report layouts; collapsed zeroes, expandable detail, correct gating and outcome visibility.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
