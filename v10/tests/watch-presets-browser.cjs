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
  let count=0;
  const click=sel=>page.locator(sel).evaluate(e=>e.click());
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{
      await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
      state.started=true;state.mode='playing';state.day=42;state.story=MannaStory.hydrate(null,43);state.trial=null;state.raidAlarm=null;
      openSetWatch();
    },lang);
    for(const [width,height] of sizes)for(const scale of ['100','140']){
      await page.setViewportSize({width,height});
      const result=await page.evaluate(scale=>{
        document.documentElement.dataset.textSize=scale;document.documentElement.style.setProperty('--manna-text-scale',String(+scale/100));
        const group=document.querySelector('.muster-quick'),body=document.querySelector('#musterOverlay .panel-body'),buttons=[...group.querySelectorAll('button')];
        const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height,sw:e.scrollWidth,cw:e.clientWidth}};
        const g=box(group),b=buttons.map(box);
        return {g,b,labels:buttons.every((e,i)=>e.getAttribute('aria-label')===t(['Even share','All clans','None'][i])&&e.textContent.trim()===t(['Even share','All clans','None'][i])&&e.querySelector('svg[aria-hidden="true"]')),fits:b.every(e=>e.x>=g.x-1&&e.r<=g.r+1&&e.w>=44&&e.h>=44&&Math.abs(e.y-b[0].y)<1&&Math.abs(e.b-b[0].b)<1&&e.sw<=e.cw+2),overflow:g.sw>g.cw+2||body.scrollWidth>body.clientWidth+3};
      },scale);
      assert.ok(result.labels&&result.fits&&!result.overflow,JSON.stringify({lang,width,height,scale,result}));
      if(lang==='en'&&scale==='100'&&width===390){await page.locator('.muster-quick').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/manna-watch-icons-390.png'});}
      count++;
    }
    await click('#musterQuickAll');
    const all=await page.evaluate(()=>musterDraftTotal(musterDraft));
    assert.ok(all>0);assert.equal(all,await page.evaluate(()=>musterPoolTotal('defend')));
    await click('#musterQuickEven');
    const even=await page.evaluate(()=>musterDraftTotal(musterDraft));
    assert.ok(even>0&&even<all);
    await click('#musterQuickNone');
    assert.equal(await page.evaluate(()=>musterDraftTotal(musterDraft)),0);
    await click('#musterNo');
    assert.equal(await page.locator('#musterOverlay').isVisible(),false);
  }
  assert.deepEqual(errors,[]);
  console.log('Watch presets: '+count+' responsive layouts, localized icons and functioning Even share / All clans / None verified.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
