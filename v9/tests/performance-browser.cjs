/* Actual WebGL render workload: forced software ANGLE backend for repeatability.
   This is not a physical-phone or hardware FPS benchmark. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const metal=process.env.PERF_BACKEND==='metal';
const root=path.resolve(__dirname,'../dist'),report=process.env.PERF_REPORT||'/tmp/manna-v9-performance.json';
(async()=>{const browser=await chromium.launch(metal?{channel:'chrome',headless:true,args:['--use-angle=metal','--no-sandbox']}:{headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:1,serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{window.__testRAF=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>1;window.Audio=class{constructor(){this.paused=true;this.volume=0;this.readyState=1}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}addEventListener(){}}});
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();const f=path.join(root,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});const type={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';return route.fulfill({status:200,body:fs.readFileSync(f),contentType:type})});
 const start=Date.now();await page.goto('http://manna.test/index.html?lang=en',{waitUntil:'domcontentloaded',timeout:120000});await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{polling:100,timeout:120000});const loadMs=Date.now()-start;
 // No fixture save is persisted. Enter open-field rendering mode without running the clock.
 await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.day=15;state.hour=12.5;state.story=MannaStory.hydrate(null,16);state.clickMode='walk';state.keys={};focusPlayer();updateHud(true);});
 await page.waitForTimeout(1200);
 const rows=[];let picks=null;
 for(const [width,height,label] of [[1280,900,'desktop'],[390,844,'phone-sized'],[844,390,'landscape-phone-sized']].filter(r=>!process.env.PERF_VIEW||r[2]===process.env.PERF_VIEW)){
  await page.setViewportSize({width,height});
  for(const low of process.env.PERF_ONLY_LOW?[true]:[false,true]){
   const row=await page.evaluate(async ({low,label,metal})=>{
    perfMode=low?'on':'off';perfActive=low;applyPerfMode();resize();zoom3=zoomT3=.85;proj3();tgt.x=WT(state.player.x);tgt.z=WT(state.player.y);cam3(0);CAM.updateMatrixWorld(true);
    const samplePoints=()=>[[W*.25,H*.25],[W*.5,H*.5],[W*.75,H*.75],[W*.4,H*.6]].map(([x,y])=>screenToWorld(x,y));
    const points=samplePoints();applyTerrainDetail(!low);const alternatePoints=samplePoints();applyTerrainDetail(low);
    const gl=R3.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    for(let i=0;i<2;i++){draw(.016);gl.finish()}
    const times=[];for(let i=0;i<5;i++){const t=performance.now();draw(.016);gl.finish();times.push(performance.now()-t)}
    times.sort((a,b)=>a-b);
    // A timed real-rAF rendering window on the hardware GPU; synthetic stationary
    // scene, not a long physical-phone benchmark. Draw-only, no game clock advances.
    let raf=null;
    if(metal){const durations=[];const started=performance.now();let previous=started;
      await new Promise(resolve=>{const tick=ts=>{durations.push(Math.max(0,ts-previous));previous=ts;draw(.016);if(ts-started>=6000)resolve();else window.__testRAF(tick)};window.__testRAF(tick)});
      const duration=previous-started;durations.shift();durations.sort((a,b)=>a-b);
      raf={seconds:duration/1000,frames:durations.length,fps:durations.length*1000/duration,p95Ms:durations[Math.min(durations.length-1,Math.floor(durations.length*.95))]};
    }
    return {label,low,viewport:[W,H],dpr:DPR,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),medianMs:times[2],p90Ms:times[4],calls:R3.info.render.calls,triangles:R3.info.render.triangles,geometries:R3.info.memory.geometries,textures:R3.info.memory.textures,contextLost:gl.isContextLost(),groundMeshes:groundMeshes.length,points,alternatePoints,raf};
   },{low,label,metal});
   assert.ok(!row.contextLost&&row.calls>0&&row.triangles>0);assert.ok(new Set(row.points.map(p=>p.x.toFixed(3))).size>1,'Raycasts must cover distinct points');assert.ok(row.points.every((p,i)=>Math.hypot(p.x-row.alternatePoints[i].x,p.y-row.alternatePoints[i].y)<1e-6),'Dense raycasts must match across modes');rows.push(row);console.log(JSON.stringify(row));
   if(process.env.PERF_SCREENSHOTS)await page.screenshot({path:'/tmp/manna-v9-perf-'+label+'-'+(low?'low':'full')+'.png',timeout:120000});
  }
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(report,JSON.stringify({loadMs,rows,errors},null,2));console.log('Measured boot',loadMs,'ms; report',report);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
