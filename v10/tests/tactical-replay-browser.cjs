const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../dist');const lang=process.argv[3]||'en';
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-angle=metal','--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 try{
 const page=await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true,serviceWorkers:'block'}); const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());if(u.hostname!=='siege.test')return route.abort();
  if(u.pathname==='/')return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/css/local-fonts.css"><link rel="stylesheet" href="/css/tokens.css"><link rel="stylesheet" href="/css/hebrew.css"><style>body{margin:0}</style></head><body><div hidden><button id="btnRotL" data-act="rotL" title="Turn the view left (Q)" data-i18n-title="Turn the view left (Q)" aria-label="Turn view left" data-i18n-aria="Turn view left"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6.5 8.5a6.5 6.5 0 1 1-1.4 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M5 4.4l.4 4.6 4.4-.9z" fill="currentColor"/></svg></button><button id="btnRotR" data-act="rotR" title="Turn the view right (X)" data-i18n-title="Turn the view right (X)" aria-label="Turn view right" data-i18n-aria="Turn view right"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M17.5 8.5a6.5 6.5 0 1 0 1.4 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M19 4.4l-.4 4.6-4.4-.9z" fill="currentColor"/></svg></button><button id="btnZoomIn" data-act="zoomIn" title="Zoom in" data-i18n-title="Zoom in" aria-label="Zoom in" data-i18n-aria="Zoom in"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button><button id="btnZoomOut" data-act="zoomOut" title="Zoom out" data-i18n-title="Zoom out" aria-label="Zoom out" data-i18n-aria="Zoom out"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div><script src="/js/i18n.js"></script><script src="/plugins/three.min.js"></script></body></html>'});
  const f=path.join(root,u.pathname),ext=path.extname(f);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
  let body=fs.readFileSync(f);if(u.pathname==='/js/siege.js'){body=body.toString().replace(/\}\)\(\);\s*$/,"window.__deployment={G,replay:()=>replay,frames:()=>battleFrames,zone,okTile,ground,deployHover,view:()=>({zoom,yawT,x:tgt.x,z:tgt.z}),point:(x,y)=>{CAM.updateMatrixWorld(true);const p=new THREE.Vector3(W(x),H(W(x),W(y)),W(y)).project(CAM),r=document.querySelector('#sgStage').getBoundingClientRect();return {x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2};}};})();");}await route.fulfill({status:200,body,contentType:({'.js':'application/javascript','.css':'text/css','.json':'application/json','.ttf':'font/ttf','.woff2':'font/woff2','.woff':'font/woff','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.gltf':'model/gltf+json','.bin':'application/octet-stream'})[ext]||'application/octet-stream'});
 });
 await page.goto('http://siege.test/?lang='+lang,{waitUntil:'domcontentloaded',timeout:30000});
 await page.evaluate(()=>I18N.ready);assert.equal(await page.evaluate(()=>I18N.locale),lang);await page.addScriptTag({url:'http://siege.test/js/siege.js'});await page.evaluate(()=>document.fonts.ready);

 await page.evaluate(()=>{
  window.callbacks=[];
  const gtype=Array.from({length:28},()=>Array(28).fill(0)),ter=Array.from({length:28},()=>Array(28).fill(0));
  Siege.open({mode:'attack',title:'Wilderness outpost',outpost:true,practice:true,level:0,reserve:300,menPerSquad:100,muster:{total:500},site:{x:50,y:50},seed:11,terrain:{gtype,ter}},r=>callbacks.push(r));
  const s=Siege._sim();
  // Standalone fixture: deploy two squads and advance actual simulation.
  Siege._deploy('spear',3,12);Siege._deploy('sword',3,14);Siege._launch();
  for(let i=0;i<400&&!Siege._done();i++)Siege._advance(.025);
  if(!Siege._done())s.res=0;
 });
 // End the actual battle by retreat if the combat engine hasn't resolved it yet.
 if(!(await page.evaluate(()=>Siege._done()))) {
   // Orders are rendered by the real launch button, but the test hook launches
   // directly; tapping retreat triggers the actual outcome if still active.
   await page.locator('[data-a=retreat]').click();
 }
 await page.waitForFunction(()=>document.querySelector('#siegeOverlay').classList.contains('outcome-open'));
 const before=await page.evaluate(()=>({result:JSON.stringify(Siege._sim().result),frames:__deployment.frames().length,callbackCount:callbacks.length}));
 console.log('Result and recording',before);assert.ok(before.frames>10);assert.equal(before.callbackCount,0);
 const shapes=await page.locator('#cb button:visible').evaluateAll(a=>a.map(e=>[e.id,e.getBoundingClientRect().width,e.getBoundingClientRect().height]));
 console.log('Outcome controls',shapes);assert.ok(shapes.every(([id,w,h])=>Math.abs(w-h)<.5&&w===44));

 await page.locator('[data-a=replay]').tap();
 await page.waitForFunction(()=>__deployment.replay()?.time>.2);
 assert.ok(await page.locator('#sgReplay').isVisible());assert.equal(await page.locator('#pn').isVisible(),false);
 assert.equal(await page.evaluate(()=>document.querySelector('#sgStage').clientHeight),640);
 assert.equal(await page.evaluate(()=>__deployment.view().zoom),3.2);
 const t1=await page.evaluate(()=>__deployment.replay().time);
 await page.locator('#sgReplayPlay').tap();const paused=await page.evaluate(()=>__deployment.replay().time);
 await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>__deployment.replay().time),paused);
 const seek=await page.evaluate(()=>{const el=document.querySelector('#sgReplaySeek');el.value=+el.max/2;el.dispatchEvent(new Event('input',{bubbles:true}));return __deployment.replay().time;});
 assert.ok(seek>t1);
 const frame=await page.evaluate(()=>({time:__deployment.replay().time,live:__deployment.G.sim.sq.map(q=>[q.x,q.y]),outcome:JSON.stringify(Siege._sim().result)}));console.log('Scrubbed',frame);
 assert.equal(frame.outcome,before.result);

 const zoom1=await page.evaluate(()=>__deployment.view().zoom);await page.locator('#zi').tap();assert.ok(await page.evaluate(()=>__deployment.view().zoom)>zoom1);
 await page.locator('#sgReplayFocus').tap();assert.equal(await page.evaluate(()=>__deployment.view().zoom),3.2);
 await page.locator('#sgReplayRestart').tap();assert.ok(await page.evaluate(()=>__deployment.replay().time)<seek);
 await page.locator('#sgReplayReturn').tap();assert.equal(await page.locator('#sgReplay').isVisible(),false);
 assert.equal(await page.evaluate(()=>JSON.stringify(Siege._sim().result)),before.result);
 assert.equal(await page.evaluate(()=>callbacks.length),0);
 await page.locator('[data-a=replay]').tap();await page.locator('#sgReplayReturn').tap();
 await page.locator('[data-a=done]').tap();assert.equal(await page.evaluate(()=>callbacks.length),1);
 assert.equal(await page.evaluate(()=>JSON.stringify(callbacks[0])),before.result);
 assert.equal(errors.length,0,errors.join('\n'));console.log('Verified actual recording, playback, seek, camera zoom, restore, and single identical settlement');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
