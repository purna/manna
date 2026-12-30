/* Responsive field geometry: desktop zoom, tablets, mobile and outcome notices. */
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
  const sizes=[[1920,1080],[1440,900],[1280,720],[1024,768],[960,655],[821,650],[820,600],[844,390],[390,844],[320,568],[568,320]];
  let count=0;const bad=[];
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>await I18N.setLocale(l),lang);
    for(const [width,height] of sizes)for(const scale of [100,140])for(const [expanded,notice,camera] of [[true,false,false],[false,true,false],[true,true,true]]){
      await page.setViewportSize({width,height});
      const result=await page.evaluate(({expanded,notice,camera,scale})=>{
        document.documentElement.dataset.textSize=String(scale);document.documentElement.style.setProperty('--manna-text-scale',String(scale/100));
        $('hudPanel').classList.toggle('is-min',!expanded);
        $('journeyCompleteToast')?.remove();
        $('stationName').textContent=t('Prepare the wilderness camp');
        $('stationMeta').textContent=t('Israel has crossed the sea. Assign the tribes, secure water and supplies, and help the households recover.');
        $('log').replaceChildren(...Array.from({length:4},()=>{const d=document.createElement('div');d.textContent=t('The tribes have completed muster and shared a full meal.');return d}));
        $('contextNote').textContent=t('The campfire — warm yourself and recover.');
        $('tutorialPanel').hidden=true;$('trialPanel').hidden=true;
        setMobileCamera(camera);
        if(notice)showJourneyComplete(t('Camp provisions secured'),t('The tribes have completed muster and shared a full meal.'));
        for(let i=0;i<3;i++)layoutMobileField(true);
        const list=['journeyHud','mobileHudStack','resources','log','contextNote','journeyCompleteToast','appVersion'].map(id=>$(id)).filter(Boolean);
        list.push(...document.querySelectorAll('#topBtns button,#viewPanel button,#stageMenu button,#journeyTouchControls button,#journeyStick'));
        const rects=list.filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.display!=='none'&&s.visibility!=='hidden'&&s.opacity!=='0'&&(!['log','contextNote'].includes(e.id)||e.textContent.trim())}).map(e=>{const r=e.getBoundingClientRect();return {id:e.id||e.dataset.stage,x:r.x,y:r.y,right:r.right,bottom:r.bottom};});
        const clashes=[];for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){const a=rects[i],b=rects[j];if(Math.min(a.right,b.right)-Math.max(a.x,b.x)>3&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>3)clashes.push([a.id,b.id]);}
        const off=rects.filter(r=>r.x<-2||r.y<-2||r.right>innerWidth+2||r.bottom>innerHeight+2);
        return {clashes,off,rects};
      },{expanded,notice,camera,scale});
      count++;if(result.clashes.length||result.off.length)bad.push({lang,width,height,scale,expanded,notice,camera,...result});
      if(lang==='en'&&width===960&&scale===100&&expanded&&notice)await page.screenshot({path:'/tmp/manna-field-960.png'});
      if(lang==='en'&&width===390&&scale===100&&expanded&&notice)await page.screenshot({path:'/tmp/manna-field-390.png'});
    }
  }
  fs.writeFileSync('/tmp/manna-responsive-field-errors.json',JSON.stringify(bad,null,2));console.log('Field layouts',count,'clashes',bad.length,JSON.stringify(bad.slice(0,3)));
  assert.deepEqual(errors,[]);assert.equal(bad.length,0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
