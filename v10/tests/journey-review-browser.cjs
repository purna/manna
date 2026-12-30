/* Built MANNA entry: actual final decision, all four localized review panels,
   archived review after reload, replay and failure. No real campaign saves. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>{errors.push(String(e));console.error('PAGE ERROR',String(e));});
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
  const boot=async()=>{await page.goto('http://manna.test/game.html?lang=en',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});};
  await boot();
  // Controlled final checkpoint. Use the REAL final story buttons, effect
  // commit and acknowledgement; do not award imaginary earlier decisions.
  await page.evaluate(()=>{
   document.querySelectorAll('.overlay.open').forEach(el=>el.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.day=TOTAL_DAYS;
   state.visited=new Set(STATIONS.map((st,i)=>st.canonicalOrder?i:null).filter(i=>i!==null));
   state.stationVisits=Object.fromEntries(STATIONS.filter(s=>s.canonicalOrder).map(s=>[s.id,{d:s.canonicalOrder===42?TOTAL_DAYS:Math.max(1,s.canonicalOrder*70)}]));
   state.story=MannaStory.hydrate(null,TOTAL_DAYS);state.health=100;state.faith=88;
   state.journeyReviewLedger=MannaJourneyReview.create(1);
   state.journeyReviewLedger=MannaJourneyReview.record(state.journeyReviewLedger,7,{daysFed:7,defenseWins:1});
   state.monthTracking={daysFed:5,daysShort:1,battlesWon:1};
   state.score=1200;maybeOpenStory();
  });
  await page.waitForFunction(()=>state.mode==='event'&&!storyBusy&&document.querySelector('button[data-event-action^="story:select:"]'),null,{polling:100});
  await page.locator('button[data-event-action="story:select:support"]').click();
  await page.locator('button[data-event-action="story:confirm"]').click();
  await page.locator('button[data-event-action="story:continue"]').click();
  await page.waitForFunction(()=>state.mode==='end'&&endingReview?.win,null,{polling:100});
  assert.equal(await page.locator('#endEpilogue').isVisible(),true);
  assert.equal(await page.locator('.ending-scene-title').textContent(),'Moses at Mount Nebo');
  await page.locator('.ending-scene-actions .primary').click();assert.equal(await page.locator('.ending-scene-title').textContent(),'Joshua crosses the Jordan');
  await page.screenshot({path:'/tmp/manna-ending-crossing.png'});
  await page.locator('.ending-scene-actions .primary').click();assert.equal(await page.locator('.ending-scene-title').textContent(),'Remember the journey');
  await page.locator('.ending-scene-actions .primary').click();
  assert.equal(await page.locator('.ending-route-list li').count(),42);
  await page.screenshot({path:'/tmp/manna-ending-route.png'});
  await page.locator('#endTab-choices').click();
  await page.waitForFunction(()=>document.querySelectorAll('#endChoices details.ending-choice').length===MannaStory.events.length,null,{polling:100});
  assert.ok(await page.locator('#endChoices').getByText('Joshua leads across the Jordan',{exact:false}).count());
  await page.locator('#endTab-results').click();
  assert.ok(await page.locator('#endResultsContent').getByText('Days fully provided for',{exact:true}).count());
  assert.equal(await page.evaluate(()=>MannaJourneyReview.totals(endingReview.ledger).daysFed),12);
  await page.screenshot({path:'/tmp/manna-ending-results.png'});
  for(const lang of ['en','es','he','ar']){
   await page.evaluate(async l=>{await I18N.setLocale(l);renderEndingReview('epilogue');},lang);
   for(const size of [[320,568],[390,844],[1440,900]]){
    await page.setViewportSize({width:size[0],height:size[1]});
    for(const tab of ['epilogue','route','results']){
      await page.locator('#endTab-'+tab).click();
      const check=await page.evaluate(()=>{const body=document.querySelector('#endOverlay .panel-body'),footer=$('endRestart').getBoundingClientRect();return {overflow:body.scrollWidth>body.clientWidth+3,footer:footer.top>=0&&footer.bottom<=innerHeight+1};});
      assert.equal(check.overflow,false,JSON.stringify({lang,size,tab,check}));assert.equal(check.footer,true,JSON.stringify({lang,size,tab,check}));
    }
   }
  }
  await page.evaluate(async()=>{await I18N.setLocale('en')});
  await page.setViewportSize({width:390,height:844});
  // Refresh the title screen. Archive remains independently readable.
  await boot();
  assert.ok(await page.locator('#menuReviewJourney').isVisible());
  await page.locator('#menuReviewJourney').click();
  assert.equal(await page.evaluate(()=>endingReview.win),true);
  await page.locator('#endTab-route').click();assert.equal(await page.locator('.ending-route-list li').count(),42);
  await page.locator('#endRestart').click();await page.waitForFunction(()=>state.day===1&&state.mode==='station',null,{polling:100});
  // Failure must never show an illustrative crossing as a successful ending.
  await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));state.mode='playing';state.health=0;checkEnd();});
  await page.waitForFunction(()=>state.mode==='end'&&endingReview&&!endingReview.win,null,{polling:100});
  assert.equal(await page.locator('#endTab-epilogue').isVisible(),false);assert.ok(await page.locator('#endDetails').isVisible());
  assert.equal(await page.evaluate(()=>readEndingReview().win),false);
  assert.deepEqual(errors,[]);
  console.log('PASS: actual final story settlement, 3 epilogue scenes, 42 stops, decisions, recorded results, 36 localized responsive views, reload archive, replay and failure.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
