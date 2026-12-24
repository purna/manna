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






  const sizes=[[1440,900],[768,1024],[430,932],[390,844],[360,640],[320,568],[568,320],[844,390]];
  let count=0;
  const click=sel=>page.locator(sel).first().evaluate(e=>{if(e.disabled)throw Error('Disabled '+sel);e.click()});
  async function checkRow(sel,lang){
    for(const [width,height] of sizes)for(const scale of ['100','140']){
      await page.setViewportSize({width,height});
      await page.evaluate(scale=>{document.documentElement.dataset.textSize=scale;document.documentElement.style.setProperty('--manna-text-scale',String(+scale/100))},scale);
      const m=await page.evaluate(sel=>{
        const footer=document.querySelector('.gate-footer'),primary=footer.querySelector(sel),leave=footer.querySelector('#gateClose');
        const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height,sw:e.scrollWidth,cw:e.clientWidth}};
        return {primary:rect(primary),leave:rect(leave),footer:rect(footer),sheet:rect(document.querySelector('#gateOverlay .sheet'))};
      },sel);
      const {primary:a,leave:b,footer:f,sheet}=m;
      assert.ok(a.w>=44&&b.w>=44&&a.h>=44&&b.h>=44&&Math.abs(a.y-b.y)<1&&Math.abs(a.b-b.b)<1&&(a.r<=b.x||b.r<=a.x)&&a.x>=f.x-1&&b.x>=f.x-1&&a.r<=f.r+1&&b.r<=f.r+1&&a.sw<=a.cw+2&&b.sw<=b.cw+2&&f.sw<=f.cw+2&&sheet.sw<=sheet.cw+2,JSON.stringify({lang,width,height,scale,sel,m}));
      if(height>=568)assert.ok(a.y>=0&&b.b<=height,JSON.stringify({lang,width,height,scale,sel,m}));
      if(lang==='en'&&width===390&&scale==='100'&&sel==='[data-w="p-submit"]')await page.screenshot({path:'/tmp/manna-court-footer-390.png'});
      count++;
    }
  }
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.day=42;state.story=MannaStory.hydrate(null,43);state.trial=null;state.raidAlarm=null;await openGateCourt()},lang);
    await page.waitForFunction(()=>!!gateApi?.engine.currentCase()&&document.querySelector('[data-step-block="1"]:not(.is-hidden)'),{},{polling:100,timeout:30000});
    for(let i=0;i<2;i++){
      const c=await page.evaluate(()=>gateApi.engine.currentCase());
      await click('[data-opt="'+c.correctId+'"]');
      await checkRow('[data-w="p-submit"]',lang);
      await click('[data-w="p-submit"]');
      await page.waitForFunction(()=>document.querySelector('[data-step-block="2"]:not(.is-hidden)'),{},{polling:100,timeout:10000});
      await checkRow('[data-w="v-continue"]',lang);
      await click('[data-w="v-continue"]');
    }
    await page.waitForFunction(()=>document.querySelector('[data-step-block="3"]:not(.is-hidden)'),{},{polling:100,timeout:10000});
    assert.equal(await page.locator('#gateActions').isVisible(),false);
    assert.equal(await page.locator('#gateClose').isVisible(),true);
    await click('#gateClose');
    assert.equal(await page.evaluate(()=>state.mode),'playing');
  }
  assert.deepEqual(errors,[]);
  console.log('Court footer: '+count+' responsive ruling and verdict layouts in four languages; adjournment and return passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
