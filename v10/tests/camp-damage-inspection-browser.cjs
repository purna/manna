/* Dense camp damage: compact clusters and a single real repair summary. */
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
    
    const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';
    return route.fulfill({status:200,body,contentType:mime});
  });
  await page.goto('http://manna.test/game.html?lang=en',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});
  await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.day=2;state.trial=null;state.raidAlarm=null;state.story=MannaStory.hydrate(null,2);state.roleDay=2;updateHud(true);});

  await page.evaluate(()=>{state.mode='playing';state.trial=null;state.campRepairJobs=[];placePlayerAtCamp();draw(.05);});
  const fixture=await page.evaluate(()=>{
    const tents=campTents.slice(0,72);for(let i=0;i<tents.length;i++)recordCampRepair(tents[i],i<36?0:.45,{base:true});
    openDefendMenu();state.inspectRaidDamage=true;selectDefenseTab('overview');renderDefenseTools();zoomT3=1.1;
    for(let i=0;i<5;i++)draw(.05);
    return {tents:tents.length,markers:campDamageMarkers().length,counts:campDamageMarkers().reduce((acc,m)=>(acc[m.kind]=(acc[m.kind]||0)+1,acc),{})};
  });
  assert.equal(fixture.tents,72);assert.equal(fixture.markers,72);assert.deepEqual(fixture.counts,{destroyed:36,damaged:36});
  let checks=0,clusteredAtLeastOnce=false;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{await I18N.setLocale(l);renderDefenseTools()},lang);
    for(const [width,height] of [[1440,900],[945,730],[390,844],[568,320]])for(const scale of [100,140]){
      await page.setViewportSize({width,height});await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100));layoutMobileField(true);draw(.04);},scale);
      const v=await page.evaluate(()=>{const e=$('defendDamageSummary'),body=$('defendBody');return {destroyed:Number(e.querySelector('.destroyed b').textContent),damaged:Number(e.querySelector('.damaged b').textContent),hidden:e.hidden,fit:body.scrollWidth<=body.clientWidth+3,clustered:clusterCampDamage(campDamageMarkers().map(m=>({...W2S(m.x,m.y),kind:m.kind}))).length};});
      assert.ok(!v.hidden&&v.fit&&v.destroyed===36&&v.damaged===36&&v.clustered<=72,JSON.stringify({lang,width,height,scale,v}));checks++;clusteredAtLeastOnce ||= v.clustered<72;
      if(lang==='en'&&width===945&&scale===100)await page.screenshot({path:'/tmp/manna-damage-inspection.png'});
    }
  }
  await page.evaluate(()=>{state.campRepairJobs=[];renderDefenseTools()});
  assert.ok(await page.locator('#defendDamageSummary p').isVisible());
  await page.evaluate(()=>closeDefendMenu());assert.equal(await page.evaluate(()=>state.inspectRaidDamage),false);
  assert.ok(clusteredAtLeastOnce);assert.deepEqual(errors,[]);console.log('PASS:',checks,'localized damage summary layouts; 72 recorded sites grouped without misleading counts.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
