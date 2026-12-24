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






  const sizes=[[1440,900],[1024,600],[390,844],[320,568],[568,320],[844,390],[768,1024]];
  let count=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>await I18N.setLocale(l),lang);
    for(const [width,height] of sizes)for(const scale of ['100','140']){
      await page.setViewportSize({width,height});
      await page.evaluate(scale=>{
        document.documentElement.dataset.textSize=scale;document.documentElement.style.setProperty('--manna-text-scale',String(+scale/100));
        document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));
        document.body.classList.remove('menu-open');state.started=true;state.mode='playing';state.day=42;state.story=MannaStory.hydrate(null,42);state.trial=null;
        state.dayLog=Array.from({length:42},(_,i)=>({day:i+1,attacks:i%7===4?[{label:'night raid',success:false,stolen:1,silver:2,flocks:3}]:[]}));
        openAbout('journey');
      },scale);
      await page.locator('#journeyStoryChronicle').click();
      try{await page.waitForFunction(()=>document.querySelector('#eventList .chron-day-line'),{},{timeout:15000,polling:100});}catch(e){console.log(await page.evaluate(()=>({eventsReady:I18N.eventsReady,mode:state.mode,logLength:state.dayLog?.length,eventText:$('eventList').textContent.slice(0,800)})),errors);throw e;}
      const result=await page.evaluate(()=>{
        const sheet=document.querySelector('#eventOverlay .sheet'),body=sheet.querySelector('.panel-body'),btn=sheet.querySelector('[data-event-action="story:close-chronicle"]');
        const rect=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height}};
        const start=rect(btn),box=rect(sheet);
        body.scrollTop=body.scrollHeight;
        const end=rect(btn);
        return {start,end,box,scrollTop:body.scrollTop,independent:!body.contains(btn),sheetOverflow:sheet.scrollHeight>sheet.clientHeight+3,bodyOverflow:body.scrollWidth>body.clientWidth+3};
      });
      assert.ok(result.independent&&result.scrollTop>0&&!result.sheetOverflow&&!result.bodyOverflow&&result.start.top>=0&&result.start.bottom<=height&&result.start.left>=0&&result.start.right<=width&&result.start.top===result.end.top&&result.start.bottom===result.end.bottom,JSON.stringify({lang,width,height,scale,result}));
      if(lang==='en'&&scale==='140'&&[390,568].includes(width))await page.screenshot({path:'/tmp/manna-chronicle-fixed-'+width+'.png'});
      await page.locator('[data-event-action="story:close-chronicle"]').click();
      assert.equal(await page.evaluate(()=>state.mode),'about');
      assert.ok(await page.locator('#aboutOverlay').isVisible());
      assert.ok(await page.locator('#journeyStoryChronicle').isVisible());
      count++;
    }
  }
  console.log('Verified Chronicle return footer stays visible across',count,'desktop/mobile layouts and returns to Journey; errors',errors);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
