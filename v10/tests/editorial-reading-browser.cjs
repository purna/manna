/* Real built game dialogs with isolated checkpoint state, no player saves.
 * Verifies reading sizes, source/details disclosure, selection feedback and
 * the legal reason before the optional scoring breakdown in every locale. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--mute-audio','--disable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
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
  async function sizes(overlay,selector,lang,kind){
   for(const [width,height] of [[320,568],[390,844],[430,932],[844,390],[1440,900]])for(const scale of [100,140]){
    await page.setViewportSize({width,height});
    await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100))},scale);
    const r=await page.evaluate(({overlay,selector})=>{
     const sheet=document.querySelector(overlay+' .sheet'),el=sheet.querySelector(selector),body=sheet.querySelector('.panel-body')||sheet.querySelector('#cityGateRoot');
     const q=sheet.getBoundingClientRect();
     const f=parseFloat(getComputedStyle(el).fontSize),line=parseFloat(getComputedStyle(el).lineHeight);
     return {font:f,line,sheet:sheet.scrollWidth-sheet.clientWidth,body:body.scrollWidth-body.clientWidth,x:q.x,right:q.right,h:body.clientHeight};
    },{overlay,selector});
    assert.ok(r.font>=((width<=760?19:17)*scale/100)-.15,JSON.stringify({lang,kind,scale,width,height,r}));
    assert.ok(r.line/r.font>=1.35&&r.sheet<=3&&r.body<=3&&r.x>=-1&&r.right<=width+1&&r.h>=40,JSON.stringify({lang,kind,scale,width,height,r}));
    if(lang==='en'&&width===390&&scale===100)await page.screenshot({path:'/tmp/manna-reading-'+kind+'.png'});
    checks++;
   }
   await page.setViewportSize({width:390,height:844});
   await page.evaluate(()=>{document.documentElement.dataset.textSize='100';document.documentElement.style.setProperty('--manna-text-scale','1')});
  }
  for(const lang of ['en','es','he','ar']){
   if(lang!=='en')await page.evaluate(()=>localStorage.clear());
   console.log('Testing '+lang);
   await page.goto('http://manna.test/game.html?lang='+lang,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});
   await page.evaluate(async l=>{
    await I18N.setLocale(l);
    document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
    state.mode='playing';state.started=true;state.day=TOTAL_DAYS;
    state.visited=new Set(STATIONS.map((st,i)=>st.canonicalOrder?i:null).filter(i=>i!==null));state.stationVisits=Object.fromEntries(STATIONS.filter(s=>s.canonicalOrder).map(s=>[s.id,{d:Math.max(1,s.canonicalOrder*70)}]));
    state.story=MannaStory.hydrate(null,TOTAL_DAYS);state.health=100;state.faith=80;maybeOpenStory();
   },lang);
   await page.waitForFunction(()=>state.mode==='event'&&!storyBusy&&document.querySelector('.story-option'),null,{polling:100});
   assert.ok(await page.locator('.story-decision-status').isVisible());
   assert.equal(await page.locator('[data-event-action="story:confirm"]').isDisabled(),true);
   await sizes('#eventOverlay','#eventText',lang,'story');
   await page.locator('.story-option').first().click();
   assert.equal(await page.locator('.story-option').first().getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('.story-decision-status').textContent(),await page.evaluate(()=>t('story.choiceSelected')));
   await page.locator('[data-event-action="story:confirm"]').click();
   await page.waitForFunction(()=>!storyBusy&&document.querySelector('#eventList .story-choice-consequence'),null,{polling:100});
   assert.equal(await page.locator('#eventList .story-game-details').getAttribute('open'),null);
   assert.ok(await page.locator('#eventList .story-simulation-brief').isVisible());
   await page.locator('#eventList .story-game-details summary').click();
   assert.ok(await page.locator('#eventList .story-game-details p').first().isVisible());
   assert.equal(await page.locator('#eventList .story-game-details p').first().textContent(),await page.evaluate(()=>t('story.simulatedEffects')));
   await page.locator('#eventList .story-game-details summary').click();
   await sizes('#eventOverlay','#eventList .story-choice-consequence>p',lang,'feedback');
   // Court's actual case and actual ruling.
   await page.evaluate(async()=>{
    document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));state.mode='playing';state.day=42;state.story=MannaStory.hydrate(null,43);state.trial=null;state.raidAlarm=null;await openGateCourt();
   });
   await page.waitForFunction(()=>!!gateApi?.engine.currentCase()&&document.querySelector('[data-step-block="1"]:not(.is-hidden)'),{},{polling:100,timeout:30000});
   await sizes('#gateOverlay','[data-w="p-petition"]',lang,'court');
   const opt=await page.evaluate(()=>gateApi.engine.currentCase().correctId);
   await page.locator('[data-opt="'+opt+'"]').first().click();
   await page.locator('[data-w="p-submit"]').first().click();
   await page.waitForFunction(()=>document.querySelector('[data-step-block="2"]:not(.is-hidden)'),{},{polling:100,timeout:10000});
   const score=page.locator('.cgw-score-details');
   assert.equal(await score.getAttribute('open'),null);
   assert.ok(await page.evaluate(()=>document.querySelector('.cgw-v-rows').compareDocumentPosition(document.querySelector('.cgw-score-details'))&Node.DOCUMENT_POSITION_FOLLOWING));
   await score.locator('summary').click();assert.ok(await score.locator('.cgw-v-stats').isVisible());
   await score.locator('summary').click();
   await sizes('#gateOverlay','.cgw-v-row .t',lang,'verdict');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: '+checks+' localized reading layouts; story decision instructions, original optional commentary, court reasoning and expandable score details.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
