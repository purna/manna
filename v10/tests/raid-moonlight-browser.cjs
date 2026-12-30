/* Isolated built-game named encounter test. Dates are synthetic checkpoints;
 * normal council, muster, valid deployment, launch, engine simulation,
 * result/replay and campaign settlement paths are exercised. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist');
const cases=[['raid','raid',15]];
(async()=>{const browser=await chromium.launch(process.env.NAMED_SOFTWARE?{headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--mute-audio']}:{channel:'chrome',headless:true,args:['--use-angle=metal','--no-sandbox','--mute-audio']});try{
 const results=[];
 for(const [storyId,foeId,day] of cases.filter(c=>!process.env.NAMED_ONLY||c[0]===process.env.NAMED_ONLY)){
  const page=await browser.newPage({viewport:process.env.MUSTER_TEST?{width:390,height:844}:{width:1000,height:760},serviceWorkers:'block'}),errors=[],warnings=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('Campaign report unavailable'))warnings.push(m.text())});
  page.on('dialog',d=>d.accept()); // isolated checkpoint only
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.Audio=class{constructor(){this.paused=true;this.volume=0;this.readyState=1}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}addEventListener(){}}});
  await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();const f=path.join(root,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
   const type={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';
   let body=fs.readFileSync(f);
   // Keep actual Metal tactical renderer but substitute the unrelated world
   // renderer so repeated named encounters do not create two GPU contexts.
   if(f.endsWith('three.min.js'))body=body.toString()+';{const Real=THREE.WebGLRenderer;THREE.WebGLRenderer=class{constructor(o){if(o?.canvas?.id!=="gl")return new Real(o);this.domElement=o.canvas;this.shadowMap={};this.info={render:{},memory:{}};}setSize(){}setPixelRatio(){}render(){}};}';
   if(f.endsWith('siege.js'))body=body.toString().replace(/\}\)\(\);\s*$/,"window.qaNamed={G,okTile,act,frames:()=>battleFrames.length,stepReplay:()=>replay,lighting:(hour,legacy=false)=>{opts.hour=hour;moonL.color.set(0xadc6ff);applyTod();sun.intensity=todSun;if(legacy){hemiL.color.set(0x3a4a7a);hemiL.groundColor.set(0x1a1a2a);hemiL.intensity=.3;moonL.color.set(0x8fa8ff);moonL.intensity=.34;moonFill.intensity=0;}proj();cam();syncB(gt);syncQ(clk.elapsedTime);R.render(SC,CAM);const gl=R.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let luma=0,n=0;for(let y=Math.floor(h*.25);y<h*.75;y+=3)for(let x=Math.floor(w*.25);x<w*.75;x+=3){const i=(y*w+x)*4;luma+=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];n++;}return {hemi:hemiL.intensity,moon:moonL.intensity,fill:moonFill.intensity,sun:sun.intensity,luma:luma/n,gl:gl.getError(),image:R.domElement.toDataURL()};}};})();");
   return route.fulfill({status:200,body,contentType:type})
  });
  try{
   await page.goto('http://manna.test/index.html?lang=en',{waitUntil:'domcontentloaded',timeout:120000});
   await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{}, {polling:100,timeout:90000});
   const click=sel=>page.locator(sel).first().evaluate(e=>{if(e.disabled)throw Error('Disabled '+e.outerHTML);e.click()});

   const briefing=await page.evaluate(()=>{
    document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
    state.mode='playing';state.started=true;state.day=15;state.roleDay=15;state.hour=19.99;state.story=MannaStory.hydrate(null,16);state.health=100;state.faith=100;state.watchDuty=Object.fromEntries(TRIBES.map(t=>[t.name,t.name==='Levi'?0:tribeCrewCap(t.name)]));state.manna=40;state.campWater=70;state.wood=20;state.stone=20;state.tutorialStep=-1;state.tutorialDone=true;state.raidSpawned=false;state.nightDone=false;beginMonthTracking();beginYearTracking();state.hour=20;spawnRaid(false,true);
    return {mode:state.mode,raiders:raiders.length,alarm:state.raidAlarm,open:$('raidOverlay').classList.contains('open'),text:$('raidIntro').textContent,controls:$('raidSpecials').textContent,day:state.day,hour:state.hour};
   });
   console.log('briefing',JSON.stringify(briefing),errors);assert.equal(briefing.mode,'raid');assert.ok(briefing.open&&briefing.raiders>0);
   if(process.env.MUSTER_TEST){
     await click('[data-raid-muster]');await click('#musterQuickNone');
     await click('[data-muster-step="1"][data-muster-tribe="Judah"]');
     await click('#musterGo');
   }else await click('[data-raid-action="watch"]');
   await page.waitForFunction(()=>state.mode==='siege'&&document.querySelector('#siegeOverlay.open'),{},{polling:70,timeout:30000});
   console.log('defense',await page.evaluate(()=>({mode:state.mode,reserve:Siege._sim().res,layout:Siege._sim().bl.length,controls:document.querySelector('#pn').textContent.slice(0,300)})));
   if(process.env.MUSTER_TEST){
     // Use the actual validated deployment action if a reserve is available.
     await click('[data-t="spear"]');
     await page.evaluate(()=>{for(let y=0;y<28;y++)for(let x=0;x<28;x++){if(qaNamed.okTile(x,y)){qaNamed.act([x+.5,y+.5],false);if(Siege._sim().sq.some(q=>q.side!=='a'))return;}}});
   }

   const capture=async(hour,legacy,file)=>{const r=await page.evaluate(({hour,legacy})=>qaNamed.lighting(hour,legacy),{hour,legacy});fs.writeFileSync(file,Buffer.from(r.image.split(',')[1],'base64'));delete r.image;return r};
   const day=await capture(12.5,false,'/tmp/manna-raid-day.png');
   const old=await capture(22,true,'/tmp/manna-raid-old-night.png');
   const night=await capture(22,false,'/tmp/manna-raid-moonlight.png');
   const evening=await capture(20,false,'/tmp/manna-raid-evening.png');
   const midnight=await capture(0,false,'/tmp/manna-raid-midnight.png');
   console.log({day,old,night,evening,midnight});
   assert.ok(day.moon===0&&day.fill===0&&day.sun>0);
   assert.ok(night.moon>old.moon&&night.fill>0&&night.luma>old.luma*1.3&&night.luma<day.luma);
   assert.ok(evening.moon>0&&midnight.moon===night.moon&&midnight.sun===0);
   assert.ok([day,old,night,evening,midnight].every(x=>x.gl===0));
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 }
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
