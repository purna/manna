/* Built-game canonical prologue: real DOM controls, route progress and individual native JSON
 * validation, with the unrelated 3D display loop suppressed for determinism.
 * This is not a physical 42-stop walk-through. */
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
  await page.goto('http://manna.test/game.html?lang=en',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});
  await page.locator('#menuBegin').evaluate(e=>e.click());
  const camp=await page.evaluate(()=>({x:absTileX(CAMP.x),y:absTileY(CAMP.y)}));
  const previews=[];
  for(const [i,id] of ['rameses','succoth','etham','pihahirot'].entries()){
   await page.waitForFunction(id=>state.mode==='station'&&state.focusStation?.id===id,id);
   const current=await page.evaluate(()=>({visited:journeyReachedCount(),day:state.day,kicker:$('stationKicker').textContent}));
   assert.equal(current.visited,i);assert.equal(current.day,1);assert.ok(current.kicker.includes((i+1)+'/42'));
   await page.waitForFunction(()=>!$('stationRoute').hidden);
   const trail=await page.evaluate(()=>({rows:stationRouteRows(state.focusStation).map(r=>r.atlasOrder),names:[...$('stationRouteStops').querySelectorAll('li')].map(n=>n.textContent),hidden:$('stationInstruction').hidden,canvas:$('stationRouteMap').toDataURL()}));
   assert.deepEqual(trail.rows,Array.from({length:i+1},(_,n)=>n+1));assert.equal(trail.names.length,i+1);assert.equal(trail.hidden,true);
   previews.push(trail.canvas);
   // Authored scenes still exist and are individually loadable, but are not the illustration.
   assert.equal(await page.evaluate(async ({id,i})=>{const r=await fetch('assets/locations/stations/'+String(i+1).padStart(2,'0')+'-'+id+'.json');const scene=await r.json();return r.ok&&Array.isArray(scene.grid);},{id,i}),true);
   await page.locator('#stationContinue').evaluate(e=>e.click());
  }
  assert.equal(new Set(previews).size,4,'four distinct progress maps');
  assert.equal(new Set(requests).size,4,'four distinct successful scene JSON requests');
  const opening=await page.evaluate(()=>({count:journeyReachedCount(),route:state.routeLog,day:state.day,mode:state.mode,current:currentStation()?.id,camp:{x:absTileX(CAMP.x),y:absTileY(CAMP.y)}}));
  assert.equal(opening.count,4);assert.equal(opening.day,1);assert.equal(opening.mode,'playing');assert.equal(opening.current,undefined);assert.deepEqual(opening.camp,camp);
  assert.deepEqual(opening.route,['rameses','succoth','etham','pihahirot']);
  const pathState=await page.evaluate(()=>{
   state.day=2;state.story.completed['red-sea']={acknowledged:true,day:2};syncJourneyStation();
   const shore=currentStation().id;state.manna=100;state.campWater=100;state.faith=100;
   openStation();const count=journeyReachedCount();closeStation();
   state.day=3;state.story.completed.marah={acknowledged:true,day:3};syncJourneyStation();
   const marah=currentStation(),anchor=window.MANNA_STATION_CATALOG.stations.find(x=>x.id==='marah').anchor;
   return {shore,count,marah:marah.id,anchor,actual:{ax:marah.ax,ay:marah.ay},total:journeyStationTotal(),visited:journeyReachedCount()};
  });
  assert.equal(pathState.shore,'shore');assert.equal(pathState.count,4);assert.equal(pathState.marah,'marah');assert.equal(pathState.visited,4);assert.equal(pathState.total,42);assert.deepEqual(pathState.actual,pathState.anchor);assert.deepEqual(errors,[]);
  console.log('PASS: four interactive progress maps and authored location files, no automatic visits/camp move, shore supplementary, Marah authored anchor and canonical 42 count.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
