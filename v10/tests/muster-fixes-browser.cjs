/* Actionable Camp needs and priority assignment cards. */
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
    await page.evaluate(async l=>{await I18N.setLocale(l);state.mode='camp';state.day=4;state.guidedCampaign=false;state.crewHarvest=null;state.roleDay=0;state.campCare=normalizeCampCare(null,state.day);state.campSupply={wood:0,stone:0,water:22};state.tribeRoles=emptyTribeRoles();state.wood=1;state.stone=0;state.manna=0;state.campWater=1;
      for(const tr of TRIBES)state.tribeRoles[tr.name].watch=tr.name==='Levi'?0:tribeCrewCap(tr.name);
      state.tribeStats.Reuben.familyMaterials={wood:5,stone:0,wool:0};openDailyRoles(true);},lang);
    for(const [width,height] of [[320,568],[390,844],[945,730],[1440,900]])for(const scale of [100,140]){
      await page.setViewportSize({width,height});await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100));selectMusterOverviewTab('tribes')},scale);
      const order=await page.evaluate(()=>{
        const detail=$('musterDetail'),visible=e=>e.getBoundingClientRect().height>0;
        const cards=detail.querySelector('.bulk-role-grid'),grid=visible(cards)?cards:detail.querySelector('.ov-list');
        const body=$('rolesOverlay').querySelector('.roles-body'),bg=$('musterBackground'),guide=$('musterLearningGuide'),help=detail.querySelector('.bulk-assignment-help');
        return {before:grid.getBoundingClientRect().bottom<=bg.getBoundingClientRect().top+1,guide:guide.parentElement===bg,helpAfter:!visible(cards)||help.getBoundingClientRect().top>=cards.getBoundingClientRect().bottom,fit:body.scrollWidth-body.clientWidth};
      });
      assert.ok(order.before&&order.guide&&order.helpAfter&&order.fit<=3,JSON.stringify({lang,width,height,scale,order}));
      await page.evaluate(()=>selectMusterOverviewTab('needs'));
      const layout=await page.evaluate(()=>{const cards=[...document.querySelectorAll('#roleNeeds .duty-need-card')],rects=cards.map(e=>e.getBoundingClientRect());return {ids:cards.map(e=>e.dataset.needCard),construction:!!cards[5]?.querySelector('.need-construction'),counts:[...document.querySelectorAll('#roleNeeds .duty-needs-summary bdi')].map(e=>Number(e.textContent)),two:Math.abs(rects[0].top-rects[1].top)<2,icons:cards.every(e=>!!e.querySelector('.need-icon svg'))}});
      assert.deepEqual(layout.ids,['manna','water','wood','stone','camp','watch']);
      assert.ok(layout.construction&&layout.counts.reduce((a,b)=>a+b,0)===6&&layout.two===(width>=620)&&layout.icons,JSON.stringify({lang,width,height,scale,layout}));
      const actions=await page.evaluate(()=>{const rows=[...$('roleNeeds').querySelectorAll('.need-chip:not(.met)')];return rows.map(e=>({id:e.dataset.needCard,buttons:[...e.querySelectorAll('button:not(:disabled)')].filter(b=>b.getBoundingClientRect().height>=43).length,width:e.scrollWidth-e.clientWidth}))});
      assert.ok(actions.length>=3&&actions.every(r=>r.buttons>0&&r.width<=3),JSON.stringify({lang,width,height,scale,actions}));checks++;
      if(lang==='en'&&[390,945].includes(width)&&scale===100)await page.screenshot({path:'/tmp/manna-needs-fixes-'+width+'.png'});
    }
    await page.setViewportSize({width:390,height:844});
    const wood=page.locator('[data-need-card="wood"]');
    assert.ok(await wood.locator('[data-water-resource="wood"]').isVisible());
    await wood.locator('[data-water-resource="wood"]').click();
    assert.ok(await wood.locator('[data-water-choice="confirm-move"]').isVisible());
    assert.equal(await page.evaluate(()=>state.wood),1);
    await wood.locator('[data-water-choice="cancel-move"]').click();
    assert.equal(await page.evaluate(()=>musterMovePrompt),null);
    await wood.locator('[data-review-material="wood"]').click();
    assert.equal(await page.evaluate(()=>musterView),'Reuben');
    assert.ok(await page.locator('[data-reserve-wood="Reuben"]').isVisible());
    await page.locator('[data-reserve-wood="Reuben"]').click();
    assert.equal(await page.evaluate(()=>state.wood),6);
    assert.equal(await page.evaluate(()=>state.tribeStats.Reuben.familyMaterials.wood),0);
    await page.evaluate(()=>selectMobileMusterTribe('overview'));await page.evaluate(()=>selectMusterOverviewTab('needs'));
    assert.equal(await page.locator('[data-need-card="wood"]').evaluate(e=>e.classList.contains('met')),true);
    const food=page.locator('[data-need-card="manna"] [data-muster-role="manna"]');
    assert.ok(await food.isVisible());await food.click();
    assert.equal(await page.evaluate(()=>musterOverviewTab),'tribes');
    assert.ok(await page.locator('[data-mobile-role="manna"]').isVisible());
    const target=await page.locator('[data-mobile-role="manna"]').boundingBox();assert.ok(target.y<844&&target.y+target.height>0);
    await page.evaluate(()=>{state.mode='camp';$('rolesOverlay').classList.remove('open')});
  }
  assert.deepEqual(errors,[]);console.log('PASS:',checks,'localized actionable needs layouts; true move confirmation/cancel, reserve transfer, direct role focus and cards-first ordering.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
