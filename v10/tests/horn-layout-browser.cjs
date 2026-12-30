const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../dist');const lang=process.argv[3]||'en';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--use-angle=metal','--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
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

 let checks=0;
 const sizes=[[1440,900],[945,730],[390,844],[320,568],[568,320],[844,390]];
 async function check(lang,width,height,scale,disabled){
   const data=await page.evaluate(()=>{const b=document.querySelector('.sg-horn'),foot=b.parentElement,panel=foot.closest('#pn'),ret=foot.querySelector('[data-a=retreat]'),rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height}};return {button:rect(b),foot:rect(foot),panel:rect(panel),retreat:rect(ret),svg:rect(b.querySelector('svg')),hasLabel:b.innerText.trim().length>0,disabled:b.disabled,clipped:b.scrollWidth>b.clientWidth+2||foot.scrollWidth>foot.clientWidth+2}});
   assert.equal(data.disabled,disabled);
   assert.ok(data.hasLabel&&!data.clipped&&data.svg.w>=24&&data.button.h>=48&&data.button.y>=data.panel.y&&data.button.bottom<=height+1&&data.retreat.bottom<=height+1&&data.button.x>=data.foot.x-1&&data.button.right<=data.foot.right+1,JSON.stringify({lang,width,height,scale,data}));
   if(!(height<=500&&width>height))assert.ok(Math.abs(data.button.w-data.foot.w)<=2,JSON.stringify({lang,width,height,data}));
   else assert.ok(data.button.w>data.retreat.w);
   checks++;
 }
 for(const l of ['en','es','he','ar']){
   await page.evaluate(async l=>{await I18N.setLocale(l);__deployment.ui()},l);
   for(const [width,height] of sizes)for(const scale of [100,140]){
     await page.setViewportSize({width,height});
     await page.evaluate(s=>{document.documentElement.style.setProperty('--manna-text-scale',String(s/100));},scale);
     await check(l,width,height,scale,false);
     if(l==='en'&&width===390&&scale===100)await page.screenshot({path:'/tmp/manna-horn-mobile.png'});
     if(l==='en'&&width===945&&scale===100)await page.screenshot({path:'/tmp/manna-horn-desktop.png'});
   }
 }
 await page.setViewportSize({width:390,height:844});
 await page.evaluate(()=>{Siege.open({...cfg,mode:'attack',outpost:true,reserve:80,muster:{total:300}},()=>{});});
 await check('ar',390,844,140,true);
 assert.deepEqual(errors,[]);console.log('PASS:',checks,'localized deployment layout checks; horn is prominent, accessible and correctly gated.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
