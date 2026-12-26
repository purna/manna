const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../dist');const lang=process.argv[3]||'en';
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-angle=metal','--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 try{
 const page=await browser.newPage({viewport:process.env.MOBILE?{width:390,height:844}:{width:1100,height:760},isMobile:!!process.env.MOBILE,hasTouch:!!process.env.MOBILE,serviceWorkers:'block'}); const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(/GL_INVALID_OPERATION|WebGL: too many errors|Vertex buffer is not big enough|CONTEXT_LOST_WEBGL/i.test(m.text()))errors.push(m.text())});
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());if(u.hostname!=='siege.test')return route.abort();
  if(u.pathname==='/')return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/css/local-fonts.css"><link rel="stylesheet" href="/css/tokens.css"><link rel="stylesheet" href="/css/hebrew.css"><style>body{margin:0}</style></head><body><div hidden><button id="btnRotL" data-act="rotL" title="Turn the view left (Q)" data-i18n-title="Turn the view left (Q)" aria-label="Turn view left" data-i18n-aria="Turn view left"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6.5 8.5a6.5 6.5 0 1 1-1.4 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M5 4.4l.4 4.6 4.4-.9z" fill="currentColor"/></svg></button><button id="btnRotR" data-act="rotR" title="Turn the view right (X)" data-i18n-title="Turn the view right (X)" aria-label="Turn view right" data-i18n-aria="Turn view right"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M17.5 8.5a6.5 6.5 0 1 0 1.4 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M19 4.4l-.4 4.6-4.4-.9z" fill="currentColor"/></svg></button><button id="btnZoomIn" data-act="zoomIn" title="Zoom in" data-i18n-title="Zoom in" aria-label="Zoom in" data-i18n-aria="Zoom in"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button><button id="btnZoomOut" data-act="zoomOut" title="Zoom out" data-i18n-title="Zoom out" aria-label="Zoom out" data-i18n-aria="Zoom out"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div><script src="/js/i18n.js"></script><script src="/plugins/three.min.js"></script></body></html>'});
  const f=path.join(root,u.pathname),ext=path.extname(f);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
  let body=fs.readFileSync(f);if(u.pathname==='/js/siege.js'){body=body.toString().replace(/\}\)\(\);\s*$/,"window.__deployment={G,act,ui,syncDeploymentAvailability,replay:()=>replay,frames:()=>battleFrames,instances:()=>IM.map(m=>({count:m.count,colors:m.instanceColor.count,matrices:m.instanceMatrix.count})),glError:()=>R.getContext().getError(),zone,okTile,ground,deployHover,view:()=>({zoom,yawT,x:tgt.x,z:tgt.z}),point:(x,y)=>{CAM.updateMatrixWorld(true);const p=new THREE.Vector3(W(x),H(W(x),W(y)),W(y)).project(CAM),r=document.querySelector('#sgStage').getBoundingClientRect();return {x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2};}};})();");}await route.fulfill({status:200,body,contentType:({'.js':'application/javascript','.css':'text/css','.json':'application/json','.ttf':'font/ttf','.woff2':'font/woff2','.woff':'font/woff','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.gltf':'model/gltf+json','.bin':'application/octet-stream'})[ext]||'application/octet-stream'});
 });
 await page.goto('http://siege.test/?lang='+lang,{waitUntil:'domcontentloaded',timeout:30000});
 await page.evaluate(()=>I18N.ready);assert.equal(await page.evaluate(()=>I18N.locale),lang);await page.addScriptTag({url:'http://siege.test/js/siege.js'});await page.evaluate(()=>document.fonts.ready);


 const fixture=()=>{const gtype=Array.from({length:28},()=>Array(28).fill(0)),ter=Array.from({length:28},()=>Array(28).fill(0));
  return {mode:'defend',title:'Raid on the camp',level:0,reserve:0,menPerSquad:100,muster:{total:0},site:{x:50,y:50},seed:11,terrain:{gtype,ter},storm:false,
   raidApproach:[{x:0,y:7},{x:3,y:8},{x:-3,y:8}],alarm:{distance:8},
   layout:[{t:'palace',x:50,y:50},{t:'tent',x:51,y:53,campTentKey:'51,53'},{t:'tent',x:48,y:53,campTentKey:'48,53'},{t:'pen',x:50,y:54,loot:10,lootMax:10},{t:'granary',x:52,y:54,loot:10,lootMax:10}]};};
 // use page-side fixture without changing a player save.
 await page.evaluate(src=>{window.cfg=eval('('+src+')')();window.results=[];Siege.open(cfg,r=>results.push(r));},fixture.toString());
 assert.equal(await page.locator('#cb button:visible').count(),5);
 assert.equal(await page.locator('.sg-unit:disabled').count(),4);
 assert.equal(await page.locator('.sg-unit.on').count(),0);
 assert.equal(await page.locator('[data-a=showw],[data-a=auto]').count(),0);
 assert.equal(await page.locator('[data-a=launch]').isEnabled(),true);
 assert.equal(await page.locator('[data-a=pause]').count(),0);
 assert.equal(await page.evaluate(()=>Siege._sim().res),0);
 await page.screenshot({path:'/tmp/manna-raid-zero-'+(process.env.MOBILE?'mobile':'desktop')+'.png'});
 await page.locator('[data-a=launch]').click();
 assert.equal(await page.locator('[data-a=pause]').isVisible(),true);
 assert.equal(await page.locator('[data-a=speed]').isVisible(),true);
 // Let real tactical frames draw the first wave before accelerated simulation.
 await page.waitForFunction(()=>__deployment.instances().some(m=>m.count>0),{},{timeout:25000});
 await page.waitForTimeout(1200);
 const buffers=await page.evaluate(()=>({instances:__deployment.instances(),error:__deployment.glError()}));
 console.log('live tactical buffers',JSON.stringify(buffers));
 assert.ok(buffers.instances.every(m=>m.colors>=m.count&&m.matrices>=m.count&&m.colors===2800));
 assert.equal(buffers.error,0);
 assert.deepEqual(errors,[]);

 // deterministic advancement of the actual game engine; resume auto-pause as needed.
 await page.evaluate(()=>{for(let i=0;i<10000&&!Siege._done();i++){if(Siege._sim().paused)Siege._sim().paused=false;Siege._advance(.025)}});
 const result=await page.evaluate(()=>({result:Siege._sim().result,frames:__deployment.frames().length,structures:Siege._sim().bl.filter(b=>b.t==='tent').map(b=>({fire:b.fire,hp:b.hp,dead:b.dead}))}));
 console.log(JSON.stringify(result));assert.ok(result.result&&!result.result.win);
 assert.ok(result.result.tactical.tentsDestroyed+result.result.tactical.tentsBurning>0);
 assert.ok(result.result.baseTentLosses.length+result.result.burningTentSites.length>0);
 await page.waitForTimeout(1700);
 await page.screenshot({path:'/tmp/manna-raid-damage-'+(process.env.MOBILE?'mobile':'desktop')+'.png'});
 await page.locator('[data-a=done]').click();
 assert.equal(await page.evaluate(()=>results.length),1);
 // Availability after purchase and changes in reserve while the battle is running.
 await page.evaluate(()=>{Siege.open({...cfg,mode:'attack',outpost:true,reserve:80,muster:{total:300}},()=>{});});
 assert.equal(await page.locator('#cb button:visible').count(),5);
 assert.equal(await page.locator('[data-t=sword]').isEnabled(),true);
 assert.equal(await page.locator('[data-t=archer]').isDisabled(),true);
 assert.equal(await page.locator('[data-t=ram]').isDisabled(),true);
 await page.locator('[data-t=sword]').click();
 const placed=await page.evaluate(()=>{for(let x=0;x<28;x++)for(let y=0;y<28;y++)if(__deployment.okTile(x,y)){__deployment.act([x+.5,y+.5],false);return Siege._sim().res;}});
 assert.equal(placed,0);assert.equal(await page.locator('.sg-unit:disabled').count(),6);
 await page.evaluate(()=>{Siege._sim().res=70;__deployment.syncDeploymentAvailability(Siege._sim())});
 assert.equal(await page.locator('[data-t=spear]').isEnabled(),true);
 assert.equal(await page.locator('[data-t=sword]').isDisabled(),true);
 assert.equal(await page.locator('[data-a=launch]').isEnabled(),true);
 assert.deepEqual(errors,[]);console.log('Verified compact controls, zero-reserve raid, visible damage and live affordability.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
