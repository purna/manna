const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--disable-gpu','--disable-dev-shm-usage','--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:false,hasTouch:false,serviceWorkers:'block'});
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
  let checks=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>await I18N.setLocale(l),lang);
    for(const [width,height] of [[1280,720],[1440,900]]){
      await page.setViewportSize({width,height});
      for(const scale of ['100','140']){
        const r=await page.evaluate(s=>{
          document.documentElement.dataset.textSize=s;document.documentElement.style.setProperty('--manna-text-scale',String(Number(s)/100));
          const inner=$('dailyHud'),outer=$('hudPanel'),details=$('hudDetails'),fold=$('hudCollapse');
          if(fold.getAttribute('aria-expanded')==='false')fold.click();
          const a=inner.getBoundingClientRect(),b=outer.getBoundingClientRect();
          const inset=outer.contains(inner)&&details.contains(inner)&&a.width>0&&Math.abs(a.width-details.clientWidth)<2&&a.left>=b.left&&a.right<=b.right&&inner.scrollWidth<=inner.clientWidth+2;
          fold.click();const close=inner.getBoundingClientRect().width===0&&fold.getAttribute('aria-expanded')==='false';
          fold.click();const reopen=inner.getBoundingClientRect().width>0&&fold.getAttribute('aria-expanded')==='true';
          return {inset,close,reopen,width:a.width,details:details.clientWidth,overflow:inner.scrollWidth-inner.clientWidth};
        },scale);
        assert(r.inset&&r.close&&r.reopen,JSON.stringify({lang,width,height,scale,r}));checks++;
        if(lang==='en'&&width===1440&&scale==='100')await page.locator('#hudPanel').screenshot({path:'/tmp/manna-hud-inset-desktop.png'});
      }
    }
  }
  assert.deepEqual(errors,[]);console.log('Desktop inset and shared chevron:',checks,'checks passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
