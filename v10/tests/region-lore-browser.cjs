const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--disable-gpu','--disable-dev-shm-usage','--no-sandbox']});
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






  const sizes=[[1440,900],[768,1024],[430,932],[390,844],[320,568],[568,320],[844,390]];
  const refs={overview:['Exodus 13:17-22','Numbers 33:1-2'],egypt:['Exodus 1:8-14','Exodus 12:1-14','Exodus 12:31-42'],crossing:['Exodus 14:5-31','Exodus 15:1-21']};
  const click=sel=>page.locator(sel).evaluate(e=>e.click());
  let checked=0,verses=0;
  for(const lang of ['en','es','he','ar']){
   await page.evaluate(async l=>{
     await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
     state.started=true;state.mode='playing';state.day=15;state.story=MannaStory.hydrate(null,16);state.trial=null;state.raidAlarm=null;
     openMap('journey');
   },lang);
   const initial=await page.evaluate(()=>JSON.stringify({visits:state.stationVisits,visited:[...state.visited],day:state.day}));
   for(const region of Object.keys(refs)){
    await click('[data-region="'+region+'"]');
    assert.equal(await page.locator('#mapInfo .region-more').count(),1);
    await click('#mapInfo .region-more');
    assert.equal(await page.locator('#mapInfo .lore-article').count(),1);
    assert.deepEqual(await page.locator('#mapInfo a[data-scripture]').evaluateAll(as=>as.map(a=>a.dataset.scripture)),refs[region]);
    assert.equal(await page.evaluate(r=>document.querySelector('#mapInfo .lore-article p b').textContent===t(REGION_LORE[r].summary)&&document.querySelector('#mapInfo .lore-article p:last-of-type').textContent===t(REGION_LORE[r].history),region),true);
    for(const [width,height] of sizes)for(const scale of ['100','140']){
      await page.setViewportSize({width,height});
      const m=await page.evaluate(scale=>{
       document.documentElement.dataset.textSize=scale;document.documentElement.style.setProperty('--manna-text-scale',String(+scale/100));
       const info=$('mapInfo'),body=document.querySelector('#mapOverlay .panel-body'),sheet=document.querySelector('#mapOverlay .sheet');
       return {info:info.scrollWidth<=info.clientWidth+2,body:body.scrollWidth<=body.clientWidth+3,sheet:sheet.scrollWidth<=sheet.clientWidth+3};
      },scale);
      assert.ok(m.info&&m.body&&m.sheet,JSON.stringify({lang,region,width,height,scale,m}));checked++;
      if(lang==='en'&&region==='egypt'&&width===390&&scale==='100'){await page.locator('#mapInfo h4').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/manna-egypt-lore-390.png'});}
    }
    for(const ref of refs[region]){
      const a=page.locator('#mapInfo a[data-scripture="'+ref+'"]');
      await a.evaluate(e=>e.click());
      await page.waitForFunction(()=>document.querySelector('#mapInfo .scripture-verses p'),{},{polling:100,timeout:15000});
      assert.equal(await page.locator('#mapInfo .scripture-inline').getAttribute('dir'),['he','ar'].includes(lang)?'rtl':'ltr');
      assert.equal(page.context().pages().length,1);
      await a.evaluate(e=>e.click());
      assert.equal(await page.locator('#mapInfo .scripture-inline').count(),0);
      verses++;
    }
    await click('#mapInfo [data-lore-back]');
    assert.equal(await page.locator('#mapInfo .region-more').count(),1);
   }
   assert.equal(await page.evaluate(()=>JSON.stringify({visits:state.stationVisits,visited:[...state.visited],day:state.day})),initial);
   await page.evaluate(()=>closeMap());
  }
  assert.deepEqual(errors,[]);
  console.log('Region lore: '+checked+' responsive articles, '+verses+' inline passages, back navigation and unchanged campaign progress passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
