const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,process.env.MIRROR_SOURCE?'..':'../dist');const lang=process.argv[3]||'en';
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-angle=metal','--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 try{
 const page=await browser.newPage({viewport:{width:1100,height:760},isMobile:!!process.env.MOBILE,hasTouch:!!process.env.MOBILE,serviceWorkers:'block'}); const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(/GL_INVALID_OPERATION|WebGL: too many errors|Vertex buffer is not big enough|CONTEXT_LOST_WEBGL/i.test(m.text()))errors.push(m.text())});
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());if(u.hostname!=='siege.test')return route.abort();
  if(u.pathname==='/')return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/css/local-fonts.css"><link rel="stylesheet" href="/css/tokens.css"><link rel="stylesheet" href="/css/hebrew.css"><style>body{margin:0}</style></head><body><div hidden><button id="btnRotL" data-act="rotL" title="Turn the view left (Q)" data-i18n-title="Turn the view left (Q)" aria-label="Turn view left" data-i18n-aria="Turn view left"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6.5 8.5a6.5 6.5 0 1 1-1.4 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M5 4.4l.4 4.6 4.4-.9z" fill="currentColor"/></svg></button><button id="btnRotR" data-act="rotR" title="Turn the view right (X)" data-i18n-title="Turn the view right (X)" aria-label="Turn view right" data-i18n-aria="Turn view right"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M17.5 8.5a6.5 6.5 0 1 0 1.4 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M19 4.4l-.4 4.6-4.4-.9z" fill="currentColor"/></svg></button><button id="btnZoomIn" data-act="zoomIn" title="Zoom in" data-i18n-title="Zoom in" aria-label="Zoom in" data-i18n-aria="Zoom in"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button><button id="btnZoomOut" data-act="zoomOut" title="Zoom out" data-i18n-title="Zoom out" aria-label="Zoom out" data-i18n-aria="Zoom out"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div><script src="/js/i18n.js"></script><script src="/plugins/three.min.js"></script></body></html>'});
  const f=path.join(root,u.pathname),ext=path.extname(f);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
  let body=fs.readFileSync(f);if(u.pathname==='/js/siege.js'){body=body.toString().replace(/\}\)\(\);\s*$/,"window.__deployment={field:()=>({N,C,CX,CY,S6,terrain:CUR}),G,act,ui,syncDeploymentAvailability,replay:()=>replay,frames:()=>battleFrames,instances:()=>IM.map(m=>({count:m.count,colors:m.instanceColor.count,matrices:m.instanceMatrix.count})),glError:()=>R.getContext().getError(),zone,okTile,ground,deployHover,view:()=>({zoom,yawT,x:tgt.x,z:tgt.z}),point:(x,y)=>{CAM.updateMatrixWorld(true);const p=new THREE.Vector3(W(x),H(W(x),W(y)),W(y)).project(CAM),r=document.querySelector('#sgStage').getBoundingClientRect();return {x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2};}};})();");}await route.fulfill({status:200,body,contentType:({'.js':'application/javascript','.css':'text/css','.json':'application/json','.ttf':'font/ttf','.woff2':'font/woff2','.woff':'font/woff','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.gltf':'model/gltf+json','.bin':'application/octet-stream'})[ext]||'application/octet-stream'});
 });
 await page.goto('http://siege.test/?lang='+lang,{waitUntil:'domcontentloaded',timeout:30000});
 await page.evaluate(()=>I18N.ready);assert.equal(await page.evaluate(()=>I18N.locale),lang);await page.addScriptTag({url:'http://siege.test/js/siege.js'});await page.evaluate(()=>document.fonts.ready);



 // Actual tactical renderer spanning nearly the whole survey; camp is near its edge.
 const size=138,c=size/2;
 await page.evaluate(({size,c})=>{
   const gtype=Array.from({length:size},(_,x)=>Array.from({length:size},(_,y)=>x>=c+30&&y>c&&y<c+15?2:0));
   const ter=Array.from({length:size},()=>Array(size).fill(0));
   const heights=Array.from({length:size},(_,x)=>Array.from({length:size},(_,y)=>x*.005+y*.003));
   const layout=[{t:'palace',x:12,y:12,campCentre:true,assemblyStage:'assembly'},
     {t:'tent',x:101,y:42,campTentKey:'101,42',worldX:101,worldY:42,worldKind:'tent',integrity:.6},
     {t:'tower',x:142,y:130,worldX:142,worldY:130,worldKind:'tower',structureIndex:0,defenseIndex:0,staffed:100,lv:2,capacity:200,strength:20,range:8,integrity:.8},
     {t:'pen',x:14,y:20,worldX:14,worldY:20,worldKind:'pen',structureIndex:1,loot:40,lootMax:40},
     {t:'granary',x:13,y:16,exposedStock:true,loot:5,lootMax:5}];
   Siege.open({mode:'defend',mirrorCamp:true,fieldSize:size,title:'Camp mirror',reserve:180,menPerSquad:100,muster:{total:200},site:{x:12,y:12},surveySite:{x:75,y:75},remotePosts:1,seed:11,terrain:{gtype,ter,heights,surveyed:true,decor:[{x:c+25,y:c-8,kind:'palm'}]},layout,alarm:{distance:18},raidApproach:[{x:10,y:12}]},()=>{});
 },{size,c});
 const mirror=await page.evaluate(()=>{const {N,C,CX,CY,S6,terrain}=__deployment.field();return {N,C,CX,CY,S6,height:terrain.TH[C+5][C-2],water:terrain.gtype[C+31][C+4],land:terrain.gtype[C+31][C-4],bl:Siege._sim().bl.map(b=>({t:b.t,x:b.x,y:b.y,worldX:b.worldX,worldY:b.worldY,structureIndex:b.structureIndex})),zone:__deployment.zone.children.map(t=>t.userData)}});
 assert.equal(mirror.N,size);assert.equal(mirror.C,c);assert.equal(mirror.CX,6);assert.equal(mirror.CY,6);assert.equal(mirror.S6,2);
 assert.equal(mirror.water,2);assert.equal(mirror.land,0);assert.ok(Math.abs(mirror.height-((c+5)*.005+(c-2)*.003))<.0001);
 assert.deepEqual(mirror.bl.find(b=>b.t==='tower'),{t:'tower',x:c+67,y:c+55,worldX:142,worldY:130,structureIndex:0});
 assert.equal(mirror.bl.find(b=>b.t==='tent').y,c-33);
 assert.ok(mirror.zone.some(b=>b.x===c+66&&b.y===c+55));
 assert.ok(mirror.zone.some(b=>b.x===7&&b.y===6));
 assert.match(await page.locator("#pn").innerText(),/1 watch posts outside this surveyed field/);
 await page.waitForTimeout(1200);
 assert.equal(await page.evaluate(()=>__deployment.glError()),0);
 await page.screenshot({path:'/tmp/manna-camp-mirror-large.png'});
 console.log('Expanded surveyed camp',JSON.stringify({N:mirror.N,S6:mirror.S6,water:mirror.water,land:mirror.land,buildings:mirror.bl,zone:mirror.zone.length}));
 // Opening an attack again must restore the previous 28-tile grid.
 await page.evaluate(()=>{
   const t=Array.from({length:28},()=>Array(28).fill(0));
   Siege.open({mode:'attack',outpost:true,title:'Practice camp',site:{x:72,y:72},reserve:80,muster:{total:100},seed:5,terrain:{ter:t,gtype:t}},()=>{});
 });
 await page.waitForTimeout(1000);
 const attack=await page.evaluate(()=>({N:__deployment.field().N,S6:__deployment.field().S6,error:__deployment.glError(),buildings:Siege._sim().bl.length}));
 assert.equal(attack.N,28);assert.equal(attack.S6,6);assert.equal(attack.error,0);
 assert.deepEqual(errors,[]);console.log('Attack reset',JSON.stringify(attack));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
