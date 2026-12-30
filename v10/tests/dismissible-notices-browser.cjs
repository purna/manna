/* Informational receipts close from their content or accessible ×. */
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
  async function inspect(selector,lang,width,height){
    const card=page.locator(selector), close=card.locator('.notice-close');
    assert.equal(await close.count(),1);
    const geometry=await card.evaluate(e=>{const b=e.querySelector('.notice-close'),r=e.getBoundingClientRect(),c=b.getBoundingClientRect();return {fit:e.scrollWidth<=e.clientWidth+3,top:c.top-r.top,right:r.right-c.right,w:c.width,h:c.height,label:b.getAttribute('aria-label'),type:b.type}});
    assert.ok(geometry.fit&&geometry.top>=0&&geometry.top<8&&geometry.right>=0&&geometry.right<8&&geometry.w>=44&&geometry.h>=44&&geometry.label&&geometry.type==='button',JSON.stringify({selector,lang,width,height,geometry}));
    checks++;
  }
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{await I18N.setLocale(l);state.mode='playing';state.day=15;state.trial=null;state.raidAlarm=null;state.story=MannaStory.hydrate(null,15);openAbout('all');selectAboutTab('tribe-1')},lang);
    for(const [width,height] of [[1440,900],[390,844],[320,568],[568,320]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>{state.tribeStats.Simeon.silver=66;renderTribeStats();showTribeAction('Simeon','summon')});
      const panel=page.locator('#tribeActionReview');
      assert.equal(await panel.locator('.notice-close').count(),0);
      // Tapping the review itself must neither dismiss nor commit.
      await panel.locator('h3').click();
      assert.ok(await panel.isVisible());assert.equal(await page.evaluate(()=>state.tribeStats.Simeon.silver),66);
      await panel.locator('[data-tribe-review="confirm"]').click();
      assert.equal(await page.evaluate(()=>state.tribeStats.Simeon.silver),60);
      assert.equal(await panel.locator('.tribe-action-buttons').count(),0);
      await inspect('#tribeActionReview',lang,width,height);
      if(width===390&&lang==='en')await page.screenshot({path:'/tmp/manna-receipt-390.png'});
      if(width===1440||width===320)await panel.locator('p').click();else await panel.locator('.notice-close').click();
      assert.equal(await panel.isVisible(),false);assert.equal(await page.evaluate(()=>state.tribeStats.Simeon.silver),60);
    }
    await page.evaluate(()=>{closeAbout();state.mode='playing';showJourneyComplete('Task title','Task detail');});
    await inspect('#journeyCompleteToast',lang,568,320);
    await page.locator('#journeyCompleteToast strong').click();assert.equal(await page.locator('#journeyCompleteToast').count(),0);
    await page.evaluate(()=>showJourneyComplete('Task title','Task detail',true));
    await page.locator('#journeyCompleteToast .notice-close').press('Enter');assert.equal(await page.locator('#journeyCompleteToast').count(),0);
    await page.setViewportSize({width:1440,height:900});
    await page.evaluate(()=>{layoutMobileField(true);showQuest(null)});
    await inspect('#questBanner',lang,1440,900);
    await page.locator('#questBanner .notice-close').click();await page.locator('#questBanner').waitFor({state:'detached'});
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>{state.mode='playing';syncJourneyTouchControls();showJourneyActionFeedback({ok:true,message:'Test message'});});
    if(await page.locator('#journeyActionFeedback').isVisible()){
      await inspect('#journeyActionFeedback',lang,390,844);
      await page.locator('#journeyActionFeedback .notice-message').click();assert.equal(await page.locator('#journeyActionFeedback').isVisible(),false);
    }
    await page.evaluate(()=>{state.mode='camp';openDailyRoles(true,'Simeon');const v={index:42,tribe:'Simeon',name:'Joshua',trait:'ordinary',result:'The matter is settled'};musterCaseVerdicts=[v];$('musterDetail').insertAdjacentHTML('beforeend',trialVerdictHTML(v));});
    await inspect('[data-verdict="42"]',lang,390,844);
    await page.locator('[data-verdict="42"] .notice-close').press('Enter');
    assert.equal(await page.evaluate(()=>musterCaseVerdicts.length),0);
    await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));state.mode='playing';});
  }
  assert.deepEqual(errors,[]);console.log('PASS:',checks,'localized notice close-control layouts; receipt confirmation stays deliberate; body taps and keyboard close do not repeat actions.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
