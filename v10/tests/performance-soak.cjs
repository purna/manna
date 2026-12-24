/* A bounded 20-minute Apple Metal visual stability run. Isolated profile;
 * no user save, no audio, no campaign clock advance. 30fps cap for a
 * modest hardware load. Report incremental results even on interruption. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist'),duration=Math.max(60,Math.min(1800,Number(process.env.SOAK_SECONDS)||1200)),report=process.env.SOAK_REPORT||'/tmp/manna-v9-soak-status.json';
const record={status:'starting',started:new Date().toISOString(),durationSeconds:duration,samples:[],errors:[],browser:'Chrome headless Apple Metal; render-only; 30 fps cap'};
function write(){fs.writeFileSync(report+'.tmp',JSON.stringify(record,null,2));fs.renameSync(report+'.tmp',report)}
write();
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--no-sandbox','--mute-audio']});try{
 const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,serviceWorkers:'block'});page.on('pageerror',e=>{record.errors.push(String(e));write()});page.on('crash',()=>{record.errors.push('Renderer page crashed');write()});
 await page.addInitScript(()=>{window.__soakRAF=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>1;window.Audio=class{constructor(){this.paused=true;this.volume=0;this.readyState=1}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}addEventListener(){}}});
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();const f=path.join(root,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});const type={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';return route.fulfill({status:200,body:fs.readFileSync(f),contentType:type})});
 const boot=Date.now();await page.goto('http://manna.test/index.html?lang=en',{waitUntil:'domcontentloaded',timeout:120000});await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{polling:100,timeout:120000});record.bootMs=Date.now()-boot;
 record.renderer=await page.evaluate(()=>{const gl=R3.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');return x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)});
 record.build=await page.evaluate(()=>document.querySelector('meta[name=manna-build]')?.content);
 await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.day=15;state.hour=12.5;state.story=MannaStory.hydrate(null,16);state.clickMode='walk';state.keys={};focusPlayer();perfMode='on';perfActive=true;applyPerfMode();updateHud(true);});
 await page.exposeFunction('reportSoakSample',sample=>{record.samples.push(sample);record.status='running';write();console.log(JSON.stringify(sample));});
 record.status='running';record.runStarted=new Date().toISOString();write();
 await page.evaluate(async duration=>{
   const gl=R3.getContext(),begin=performance.now();let last=begin,sampleStart=begin,frames=0,intervals=[],rebuilds=0,phase=-1,updates=0;
   await new Promise((resolve,reject)=>{
    const tick=async ts=>{
      try{
       const elapsed=(ts-begin)/1000;
       if(gl.isContextLost())throw Error('WebGL context lost');
       const section=Math.floor(elapsed/60);
       if(section!==phase){
        phase=section;
        // Exercise camera, sun and normal geometry rebuilds at bounded intervals.
        yawT=VIEW_QUARTER/2+(section%4)*VIEW_QUARTER;zoomT3=section%2?.90:1.6;state.hour=section%2?18.8:11;
        if(section>0&&section%2===0){rebuildGround();markRebuild();rebuilds++}
        // Regularly toggle quality once and back, exercising mesh lifetime.
        if(section>0&&section%3===0){perfActive=false;applyPerfMode();perfActive=true;applyPerfMode();updates++}
       }
       if(ts-last>=31){intervals.push(ts-last);draw(Math.min(.05,(ts-last)/1000));frames++;last=ts}
       if(ts-sampleStart>=30000||elapsed>=duration){
        const secs=(ts-sampleStart)/1000,sorted=intervals.slice().sort((a,b)=>a-b),sample={elapsedSeconds:Math.round(elapsed),frames,renderFps:Number((frames/secs).toFixed(1)),p95IntervalMs:sorted.length?Number(sorted[Math.min(sorted.length-1,Math.floor(sorted.length*.95))].toFixed(1)):null,geometries:R3.info.memory.geometries,textures:R3.info.memory.textures,triangles:R3.info.render.triangles,heapMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,rebuilds,qualityCycles:updates,contextLost:gl.isContextLost()};
        await window.reportSoakSample(sample);frames=0;intervals=[];sampleStart=ts;
       }
       if(elapsed>=duration)resolve();else window.__soakRAF(tick)
      }catch(e){reject(e)}
    };
    window.__soakRAF(tick);
   });
 },duration);
 assert.equal(record.errors.length,0);assert.ok(record.samples.length>0);
 record.status='complete';record.finished=new Date().toISOString();write();console.log('SOAK COMPLETE',record.samples.length,'samples');
 }finally{await browser.close()}})().catch(e=>{record.status='failed';record.failure=String(e);record.finished=new Date().toISOString();write();console.error(e);process.exitCode=1});
