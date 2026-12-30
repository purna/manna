/* Actual wilderness renderer: distinct labelled pins, interactive targets and undisclosed foes. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[],requests=[];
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



  let checks=0;
  for(const lang of ['en','es','he','ar']){
   if(lang!=='en')await page.evaluate(()=>localStorage.clear());
   await page.goto('http://manna.test/game.html?lang='+lang,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});
   await page.evaluate(async l=>{
    await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
    state.started=true;state.mode='playing';state.day=1;state.story=MannaStory.hydrate(null,1);state.trial=null;state.raidAlarm=null;state.foesDefeated=[];state.visited=new Set();state.stationVisits={};state.campSites=[];
    state.player.x=CAMP.x;state.player.y=CAMP.y;foeCamps.length=0;mapSelection=null;mapHotStop=null;openMap('attack');foeCamps.length=0;mapSelection=null;renderMapNavigation();renderMapInfo();drawMap();
   },lang);
   for(const phase of ['empty','targets']){
    if(phase==='targets')await page.evaluate(()=>{
      const st=STATIONS.find(s=>s.id==='shore');foeCamps.length=0;
      for(let i=0;i<2;i++)foeCamps.push({id:practiceRaiderId(st,i),x:CAMP.x+6+i*5,y:CAMP.y-5+i*2,phase:0});
      foeCamps.push({id:'arad',x:CAMP.x+4,y:CAMP.y+8,phase:0});
      mapSelection=null;renderMapNavigation();renderMapInfo();drawMap();
    });
    for(const [width,height] of [[320,568],[390,844],[768,1024],[1440,900]])for(const scale of [100,140]){
     await page.setViewportSize({width,height});
     const r=await page.evaluate(scale=>{
      document.documentElement.dataset.textSize=String(scale);document.documentElement.style.setProperty('--manna-text-scale',String(scale/100));drawMap();
      const pins=mapHotspots,labels=pins.filter(p=>p.labelBounds),overlap=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
      const body=$('mapOverlay').querySelector('.panel-body'),f=$('mapClose')?.getBoundingClientRect();
      const camp=pins.find(p=>p.kind==='camp'&&p.i===-1),moses=pins.find(p=>p.kind==='moses'),foes=pins.filter(p=>p.kind==='foe');
      const map=$('mapCanvas').getBoundingClientRect();
      const click=p=>mapHotspotAt({clientX:map.left+(p.labelBounds.x+p.labelBounds.w/2)*map.width/mapDrawWidth,clientY:map.top+(p.labelBounds.y+p.labelBounds.h/2)*map.height/mapDrawHeight});
      return {camp:!!camp?.labelBounds,moses:!!moses?.labelBounds,split:camp&&moses&&Math.hypot(camp.x-moses.x,camp.y-moses.y)>=camp.radius+moses.radius,
       pinCollision:pins.some((p,i)=>pins.slice(i+1).some(q=>Math.hypot(p.x-q.x,p.y-q.y)<p.radius+q.radius-.1)),
       labelCollision:labels.some((p,i)=>labels.slice(i+1).some(q=>overlap(p.labelBounds,q.labelBounds))),
       labelsClick:labels.every(p=>{const hit=click(p);return hit?.i===p.i&&hit?.kind===p.kind}),
       bounds:labels.every(p=>p.labelBounds.x>=0&&p.labelBounds.y>=0&&p.labelBounds.x+p.labelBounds.w<=mapDrawWidth&&p.labelBounds.y+p.labelBounds.h<=mapDrawHeight),
       foes:foes.map(p=>p.i).sort(),foeLabels:foes.filter(p=>p.labelBounds).length,overflow:body.scrollWidth-body.clientWidth};
     },scale);
     assert.ok(r.camp&&r.moses&&r.split&&!r.pinCollision&&!r.labelCollision&&r.labelsClick&&r.bounds&&r.overflow<=3,JSON.stringify({phase,lang,width,height,scale,r}));
     assert.deepEqual(r.foes,phase==='targets'?[0,1]:[]);
     if(phase==='targets')assert.ok(r.foeLabels>=1,JSON.stringify({lang,width,height,scale,r}));
     if(lang==='en'&&scale===100&&[390,1440].includes(width))await page.screenshot({path:'/tmp/manna-clear-pins-'+phase+'-'+width+'.png'});
     checks++;
    }
   }
   // Click the actual visible enemy label: it must select that same enemy,
   // not the nearby camp or the hidden named encounter.
   await page.setViewportSize({width:1440,height:900});
   await page.evaluate(()=>{drawMap();const p=mapHotspots.find(p=>p.kind==='foe'&&p.i===1),m=$('mapCanvas').getBoundingClientRect();
     $('mapCanvas').dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:m.left+(p.labelBounds.x+p.labelBounds.w/2)*m.width/mapDrawWidth,clientY:m.top+(p.labelBounds.y+p.labelBounds.h/2)*m.height/mapDrawHeight}));
   });
   assert.equal(await page.evaluate(()=>mapSelection?.kind==='foe'&&mapSelection.i===1),true);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: '+checks+' localized map marker layouts; coincident Moses/camp separated, clickable labels, no hidden enemy marks or overlaps.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
