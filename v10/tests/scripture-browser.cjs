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





  await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.day=15;state.story=MannaStory.hydrate(null,16);state.clickMode='walk';state.buildMode=null;state.layoutEdit=null;state.raidAlarm=null;state.keys={};focusPlayer();updateHud(true);draw(.05)});
  let checked=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{
      await I18N.setLocale(l);state.mode='playing';openMap('journey');
      mapRegion='route';mapSelection={kind:'atlas',i:0};mapLoreOpen=null;renderMapInfo();
    },lang);
    const ref=page.locator('#mapInfo a[data-scripture="Exodus 1:11"]');assert.equal(await ref.count(),1);
    await ref.evaluate(e=>e.click());await page.waitForFunction(()=>document.querySelector('#mapInfo .scripture-verses p'),{},{timeout:15000,polling:100});
    const r=await page.evaluate(()=>{const box=document.querySelector('#mapInfo .scripture-inline');return {text:box.querySelector('.scripture-verses p').textContent,edition:box.querySelector('.scripture-inline-note').textContent,dir:box.dir,scroll:box.scrollWidth,width:box.clientWidth}});
    assert(r.text.trim().length>10&&r.edition&&r.dir===(['he','ar'].includes(lang)?'rtl':'ltr')&&r.scroll<=r.width+2,JSON.stringify(r));
    assert.equal(page.context().pages().length,1);
    await ref.evaluate(e=>e.click());assert.equal(await page.locator('#mapInfo .scripture-inline').count(),0);
    await page.evaluate(()=>{closeMap()});checked++;
  }
  await page.evaluate(()=>{state.mode='playing';openMap();const box=$('mapInfo');box.replaceChildren();const a=document.createElement('a');a.href='https://www.biblegateway.com/';a.dataset.scripture='Exodus 12-13';a.dataset.scriptureLocale='en';a.textContent='Exodus 12-13';box.append(a);a.click()});
  await page.waitForFunction(()=>document.querySelectorAll('#mapInfo .scripture-verses p').length===40,{},{polling:100,timeout:15000});
  await page.locator('#mapInfo .scripture-more').evaluate(e=>e.click());assert.equal(await page.locator('#mapInfo .scripture-verses p').count(),73);
  await page.evaluate(()=>{closeMap();openSettings()});
  assert.equal(await page.locator('#setBibleVersion').inputValue(),'auto');
  for(const [value,edition,dir] of [['en','eng_kjv','ltr'],['web','eng_webpb','ltr'],['asv','eng_asv','ltr'],['es','spa_r09','ltr'],['he','hbo_wlc','rtl'],['ar','arb_vdv','rtl']]){
    await page.locator('#setBibleVersion').selectOption(value);
    await page.evaluate(()=>{closeSettings();state.mode='playing';openMap('journey');mapRegion='route';mapSelection={kind:'atlas',i:0};mapLoreOpen=null;renderMapInfo()});
    const a=page.locator('#mapInfo a[data-scripture="Exodus 1:11"]');await a.evaluate(e=>e.click());
    await page.waitForFunction(()=>document.querySelector('#mapInfo .scripture-verses p'),{},{timeout:15000,polling:100});
    const r=await page.evaluate(async v=>({locale:I18N.locale,edition:(await scriptureCorpus(v)).edition,dir:document.querySelector('#mapInfo .scripture-inline').dir,title:document.querySelector('#mapInfo .scripture-inline-note').textContent}),value);
    assert.equal(r.edition,edition);assert.equal(r.dir,dir);assert.equal(r.locale,'ar');assert.ok(r.title);
    await page.evaluate(()=>{closeMap();openSettings()});
  }
  for(const version of ['niv','nivuk']){
    await page.locator('#setBibleVersion').selectOption(version);
    await page.evaluate(()=>{closeSettings();state.mode='playing';openMap('journey');mapRegion='route';mapSelection={kind:'atlas',i:0};mapLoreOpen=null;renderMapInfo()});
    await page.locator('#mapInfo a[data-scripture="Exodus 1:11"]').evaluate(e=>e.click());
    assert.equal(await page.locator('#mapInfo .scripture-verses').count(),0);
    const href=await page.locator('#mapInfo .scripture-inline a').getAttribute('href');
    assert.equal(new URL(href).searchParams.get('version'),version.toUpperCase());
    assert.equal(new URL(href).searchParams.get('search'),'Exodus 1:11');
    assert.equal(page.context().pages().length,1);
    await page.evaluate(()=>{closeMap();openSettings()});
  }
  await page.locator('#setBibleVersion').selectOption('web');
  // Simulate a fresh launch using the same isolated browser profile.
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:90000,polling:120});
  assert.equal(await page.locator('#setBibleVersion').inputValue(),'web');assert.equal(await page.evaluate(()=>effectiveScriptureVersion(I18N.locale)),'web');
  await page.evaluate(()=>setScriptureVersion('auto'));
  assert.deepEqual(errors,[]);
  assert.equal(await page.locator('#musterMoses').count(),0);
  await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;});await page.setViewportSize({width:1440,height:900});await page.evaluate(()=>draw(.05));
  assert.equal(await page.locator('#stageMenu .mobile-stage-icon:visible').count(),5);
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>layoutMobileField(true));
  const pos=await page.evaluate(()=>[...$('topBtns').querySelectorAll('button')].map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y]}));
  assert(pos.every((p,i)=>i===0||Math.abs(p[0]-pos[0][0])<2&&p[1]>pos[i-1][1]));
  console.log('Inline Scripture:',checked,'editions, no external tabs, long range pagination and desktop/mobile toolbar passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
