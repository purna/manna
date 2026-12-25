// Actual Mac WebGL repeated scene rebuilds; isolated synthetic scene,
// no campaign clock or player save. Measures GPU resources rather than heap guesses.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist'),name=process.env.REBUILD_REPORT||'/tmp/manna-beta-rebuild.json';
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--mute-audio','--no-sandbox']});try{
const p=await browser.newPage({viewport:{width:1000,height:760},serviceWorkers:'block',deviceScaleFactor:1});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
await p.addInitScript(()=>{window.requestAnimationFrame=()=>1});
await p.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.bin':'application/octet-stream','.gltf':'model/gltf+json','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';return route.fulfill({status:200,contentType:mime,body:fs.readFileSync(f)})});
await p.goto('http://manna.test/index.html?lang=en',{waitUntil:'domcontentloaded',timeout:90000});
await p.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9&&!!window.MannaModels,{},{timeout:90000,polling:100});
await p.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;perfMode='on';perfActive=true;applyPerfMode();draw(.016)});
const rows=[];
for(let i=0;i<=6;i++){
 if(i)await p.evaluate(()=>{markRebuild();draw(.016)});
 await p.waitForTimeout(180);
 const m=await p.evaluate(()=>{draw(.016);const gl=R3.getContext();gl.finish();return {geometries:R3.info.memory.geometries,textures:R3.info.memory.textures,triangles:R3.info.render.triangles,sceneObjects:T3.children.length,fires:campFires.length,smoke:smoke.length,contextLost:gl.isContextLost(),renderer:(()=>{const e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)})()}});
 rows.push({i,...m});console.log(JSON.stringify(rows.at(-1)));fs.writeFileSync(name,JSON.stringify({rows,errors},null,2));assert.equal(m.contextLost,false);
}
assert.deepEqual(errors,[]);
if(process.env.EXPECT_STABLE==='1'){
 assert.ok(rows.at(-1).geometries<=rows[3].geometries+20,'GPU geometry allocations continued growing after three warm-up rebuilds');
 await p.evaluate(()=>{const group=new THREE.Group();S3.add(group);const fallback=new THREE.Mesh(gB,M(0x6a4628));group.add(fallback);window.testModelGroup=group;window.testModelFallback=fallback;MannaModels.mount(group,'shelter',{width:1,height:1,depth:1},[fallback]);});
 await p.waitForFunction(()=>!testModelFallback.visible&&testModelGroup.children.some(g=>g.children.some(m=>m instanceof THREE.Group)),{},{timeout:8000,polling:100});
 console.log('Loaded glTF shelter uses the same THREE namespace; fallback hidden after successful decode.');
 assert.deepEqual(errors,[]);
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
