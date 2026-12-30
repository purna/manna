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






 const sizes=[[1440,900],[1024,768],[820,1180],[768,1024],[390,844],[320,568],[844,390]];
 let count=0;
 for(const lang of ['en','es','he','ar']){
   await page.evaluate(async l=>await I18N.setLocale(l),lang);
   for(const [width,height] of sizes)for(const scale of ['100','140']){
    await page.setViewportSize({width,height});
    const result=await page.evaluate(({scale,width})=>{
      document.documentElement.dataset.textSize=scale;document.documentElement.style.setProperty('--manna-text-scale',String(+scale/100));
      document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));
      document.body.classList.remove('menu-open');state.started=true;state.mode='playing';state.day=13;state.story=MannaStory.hydrate(null,16);state.trial=null;state.watchDuty={Judah:4};state.crewHarvest=null;
      autoMusterUndo=null;autoMusterNotice='';musterCopyFrom=null;musterOverviewTab='tribes';musterView='overview';
      openDailyRoles(true);
      const toolbar=document.querySelector('.muster-toolbar'),banner=$('musterBanner'),auto=toolbar.querySelector('[data-auto-muster=assign]'),host=toolbar.querySelector('.muster-attack-host');
      const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height}};
      const all=[rect(banner),rect(auto),rect(host)],bar=rect(toolbar);
      const overlap=(a,b)=>Math.min(a.r,b.r)-Math.max(a.x,b.x)>1&&Math.min(a.b,b.b)-Math.max(a.y,b.y)>1;
      const body=document.querySelector('.roles-body');
      return {all,bar,overlap:all.some((r,i)=>all.slice(i+1).some(s=>overlap(r,s))),inside:all.every(r=>r.x>=bar.x-1&&r.r<=bar.r+1&&r.y>=bar.y-1&&r.b<=bar.b+1),overflow:body.scrollWidth>body.clientWidth+3,oneRow:width<=800||all.every(r=>r.y<all[0].b&&r.b>all[0].y)};
    },{scale,width});
    assert.ok(!result.overlap&&result.inside&&!result.overflow&&result.oneRow,JSON.stringify({lang,width,height,scale,result}));count++;
    // Verify the expanded toolbar in every locale and viewport, not just the
    // initial Assign-only state. Undo must restore the exact previous plan.
    const before=await page.evaluate(()=>JSON.stringify(state.tribeRoles));
    await page.locator('[data-auto-muster=assign]').evaluate(e=>e.click());
    assert.ok(await page.locator('[data-auto-muster=undo]').isVisible());
    const expanded=await page.evaluate(()=>{
      const toolbar=document.querySelector('.muster-toolbar'),assign=toolbar.querySelector('[data-auto-muster=assign]'),undo=toolbar.querySelector('[data-auto-muster=undo]'),host=toolbar.querySelector('.muster-attack-host');
      const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height,sw:e.scrollWidth,cw:e.clientWidth}};
      const a=box(assign),u=box(undo),h=box(host),bar=box(toolbar);
      const overlap=(a,b)=>Math.min(a.r,b.r)-Math.max(a.x,b.x)>1&&Math.min(a.b,b.b)-Math.max(a.y,b.y)>1;
      return {a,u,h,bar,correctLabel:assign.textContent.trim()===t('Auto assign'),accessible:assign.getAttribute('aria-label')===t('Auto assign')&&undo.getAttribute('aria-label')===t('Undo auto assign'),undoIcon:!!undo.querySelector('svg')&&!undo.textContent.trim(),sameRow:Math.abs(a.y-u.y)<1&&Math.abs(a.b-u.b)<1,inside:[a,u,h].every(r=>r.x>=bar.x-1&&r.r<=bar.r+1),overlap:overlap(a,u)||overlap(a,h)||overlap(u,h)};
    });
    assert.ok(expanded.correctLabel&&expanded.accessible&&expanded.undoIcon&&expanded.sameRow&&expanded.inside&&!expanded.overlap&&expanded.u.w>=44&&expanded.u.h>=44&&expanded.a.h>=44&&expanded.a.sw<=expanded.a.cw+2,JSON.stringify({lang,width,height,scale,expanded}));
    if(lang==='en'&&scale==='100'&&[1440,390].includes(width))await page.screenshot({path:'/tmp/manna-muster-compact-'+width+'.png'});
    await page.locator('[data-auto-muster=undo]').evaluate(e=>e.click());
    assert.equal(await page.locator('[data-auto-muster=undo]').count(),0);
    assert.equal(await page.evaluate(()=>JSON.stringify(state.tribeRoles)),before);
    if(lang==='en'&&width===1440&&scale==='100'){
      await page.locator('#musterOverviewTab-needs').click();
      assert.equal(await page.locator('[data-auto-muster=assign]').isVisible(),false);
      await page.locator('#musterOverviewTab-tribes').click();
      assert.ok(await page.locator('[data-auto-muster=assign]').isVisible());
    }
   }
 }
 console.log('Verified',count,'assignment bar layouts, compact Assign and Undo with exact restoration, tab visibility; errors',errors);
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
