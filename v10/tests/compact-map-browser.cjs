const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu','--disable-dev-shm-usage','--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1});
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();
   const f=path.join(root,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
   const ext=path.extname(f),type={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[ext]||'application/octet-stream';
   let body=fs.readFileSync(f);
   if(f.endsWith('three.min.js'))body=body.toString()+';THREE.WebGLRenderer=class{constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={};}setSize(){}setPixelRatio(){}render(){}};';
   return route.fulfill({status:200,body,contentType:type});
  });
  await page.goto('http://manna.test/index.html?lang=en',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{polling:100,timeout:90000});






  const sizes=[[1440,900],[1024,768],[768,1024],[430,932],[390,844],[320,568],[568,320]];
  let checked=0;
  for(const lang of ['en','es','he','ar']){
    await page.setViewportSize({width:1440,height:900});
    await page.evaluate(async l=>{
      await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
      state.started=true;state.mode='playing';state.day=3;state.trial=null;state.raidAlarm=null;
      // Synthetic map pins, not a tactical placement test. Keep the roster and campaign untouched.
      foeCamps.length=0;const st=STATIONS.find(s=>s.id==='shore')||STATIONS[0];for(let i=0;i<2;i++)foeCamps.push({id:practiceRaiderId(st,i),x:CAMP.x+8+i*7,y:CAMP.y-7+i*9,phase:0});
      state.watchDuty={Judah:1,Reuben:1};mapSelection=null;openMap('attack');
    },lang);
    console.log('map fixture',lang,await page.evaluate(()=>({mode:state.mode,region:mapRegion,selection:mapSelection,camps:foeCamps.map(c=>c.id),info:$('mapInfo').textContent,story:state.story?.pendingId})),errors);
    await page.waitForFunction(()=>mapSelection?.kind==='foe'&&document.querySelector('#mapInquireFoe'),{},{polling:100,timeout:15000});
    await page.locator('#mapInquireFoe').click();
    assert.equal(await page.locator('#mapFoeCounsel').count(),1);
    assert.equal(await page.locator('#mapDeploy').count(),1);
    assert.equal(await page.locator('#mapWarCounsel').count(),1);
    assert.equal(await page.locator('#mapLegendDisclosure').getAttribute('open'),null);
    assert.equal(await page.locator('#mapStopsLabel').getAttribute('open'),null);
    const stateBefore=await page.evaluate(()=>({day:state.day,army:armySize(),faith:state.faith,manna:state.manna,silver:state.silver}));
    await page.locator('#mapStopsLabel summary').click();
    const count=await page.locator('#mapStopList button').count();assert.ok(count>=2);
    await page.locator('#mapStopList button').nth(1).click();
    assert.equal(await page.locator('#mapStopList button[aria-pressed="true"]').count(),1);
    await page.locator('#mapStopsLabel summary').click();
    await page.locator('#mapInquireFoe').click();
    await page.locator('.mi-encounter-details summary').click();
    assert.equal(await page.locator('.mi-encounter-details p').first().isVisible(),true);
    await page.locator('.mi-encounter-details summary').click();
    await page.locator('#mapLegendDisclosure summary').click();
    assert.equal(await page.locator('#mapLegend').isVisible(),true);
    await page.locator('#mapLegendDisclosure summary').click();
    await page.locator('.mi-encounter-details summary').click();
    await page.locator('.mi-lore').click();
    assert.equal(await page.locator('.lore-article').count(),1);
    await page.locator('[data-lore-back]').click();
    assert.equal(await page.locator('#mapFoeCounsel').count(),1);
    await page.locator('.mi-encounter-details summary').click();
    for(const [width,height] of sizes)for(const scale of ['100','140']){
      await page.setViewportSize({width,height});
      const m=await page.evaluate(scale=>{
        document.documentElement.dataset.textSize=scale;document.documentElement.style.setProperty('--manna-text-scale',String(+scale/100));
        const info=$('mapInfo'),body=document.querySelector('#mapOverlay .map-body'),sheet=document.querySelector('#mapOverlay .sheet');
        const nav=$('mapRegions'),buttons=[...nav.querySelectorAll('button')],r=[...info.querySelectorAll('.mi-actions button')].map(e=>e.getBoundingClientRect());
        return {info:info.scrollWidth<=info.clientWidth+2,body:body.scrollWidth<=body.clientWidth+3,sheet:sheet.scrollWidth<=sheet.clientWidth+3,noAtlas:nav.closest('.map-navigation').hidden,oneRow:r.length===2&&r.every(e=>Math.abs(e.top-r[0].top)<2),touch:r.every(e=>e.height>=43&&e.width>=43),labels:buttons.every(e=>!!e.getAttribute('aria-label')),legend:!$('mapLegendDisclosure').open,compact:!$('mapStopsLabel').open&&!info.querySelector('.mi-encounter-details').open};
      },scale);
      assert.ok(Object.values(m).every(Boolean),JSON.stringify({lang,width,height,scale,m}));checked++;
      if(lang==='en' && scale==='100'&&(width===1440||width===390)){
        await page.evaluate(()=>{document.querySelector('#mapOverlay .map-body').scrollTop=0;drawMap();});
        await page.screenshot({path:'/tmp/manna-beta-attack-picker-'+width+'.png',animations:'disabled'});
      }
    }
    await page.setViewportSize({width:1440,height:900});
    await page.evaluate(()=>{closeMap();openMap('journey')});
    assert.equal(await page.locator('#mapRegions').isVisible(),true);
    assert.equal(await page.locator('#mapRegions [aria-pressed="true"]').getAttribute('data-region'),'route');
    assert.equal(await page.locator('#mapRouteStations').getAttribute('open'),null);
    await page.locator('#mapRouteStations summary').click();
    const row=page.locator('#mapStationList [data-route-station]').first();await row.click();
    assert.equal(await page.locator('#mapInfo h4').count(),1);
    assert.equal(await page.locator('#mapRouteOptions,#mapRouteChoice').count(),0);
    await page.evaluate(()=>{closeMap();openSettings()});
    assert.ok(await page.locator('#setRouteMode').isVisible());
    const priorRoute=await page.locator('#setRouteMode').inputValue();
    const newRoute=priorRoute==='midian'?'traditional':'midian';
    await page.locator('#setRouteMode').selectOption(newRoute);
    assert.equal(await page.evaluate(()=>mapRouteMode),newRoute);
    await page.locator('#setRouteMode').selectOption(priorRoute);
    await page.evaluate(()=>{closeSettings();openMap('journey')});
    assert.deepEqual(await page.evaluate(()=>({day:state.day,army:armySize(),faith:state.faith,manna:state.manna,silver:state.silver})),stateBefore);
    await page.evaluate(()=>closeMap());
  }
  assert.deepEqual(errors,[]);console.log('PASS compact map: '+checked+' responsive combinations, four languages, real list/legend/counsel/lore and station selections; no campaign changes or page errors.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
