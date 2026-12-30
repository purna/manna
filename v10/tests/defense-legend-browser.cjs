/* Desktop defense sidebar and compact mobile drawer. */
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

  let checks=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{await I18N.setLocale(l);state.watchDuty={Judah:3};state.wood=40;state.stone=40;openDefendMenu();syncJourneyTouchControls();selectDefenseTab('overview');showCampProtection=true; $('defenseCoverageLegend').hidden=false;},lang);
    for(const [width,height] of [[1440,900],[960,655],[390,844],[320,568]])for(const scale of [100,140]){
      await page.setViewportSize({width,height});
      const r=await page.evaluate(scale=>{
        document.documentElement.dataset.textSize=String(scale); document.documentElement.style.setProperty('--manna-text-scale',String(scale/100));layoutMobileField(true);
        const body=$('defendBody'),legend=$('defenseCoverageLegend');legend.hidden=false;body.scrollTop=body.scrollHeight;
        const items=[...legend.children].map(e=>e.getBoundingClientRect()),lr=legend.getBoundingClientRect(),br=body.getBoundingClientRect();
        return {stacked:items.every((r,i)=>!i||r.top>=items[i-1].bottom-1),bottom:Math.abs(lr.bottom-br.bottom),fit:body.scrollWidth-body.clientWidth,visible:lr.height>0};
      },scale);
      assert.ok(r.stacked&&r.bottom<=3&&r.fit<=3&&r.visible,JSON.stringify({lang,width,height,scale,r}));checks++;
    }
    await page.evaluate(()=>closeDefendMenu());
  }
  assert.deepEqual(errors,[]);console.log('PASS: '+checks+' vertical legend layouts, bottom-aligned and scroll-safe.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
