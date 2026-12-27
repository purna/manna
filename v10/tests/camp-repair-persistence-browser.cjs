/* Isolated built-game save/import and morning-muster validation. Rendering
   is suppressed here; real tactical rendering is tested separately. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist');
(async()=>{const b=await chromium.launch({headless:true,args:['--disable-gpu','--mute-audio','--no-sandbox']});
try{
 const page=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;});
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();const f=path.resolve(root,'.'+u.pathname);if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});const type={'.js':'application/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.woff':'font/woff','.webp':'image/webp','.wav':'audio/wav','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';let body=fs.readFileSync(f);if(f.endsWith('three.min.js'))body=body.toString()+';THREE.WebGLRenderer=class{constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={};}setSize(){}setPixelRatio(){}render(){}};';return route.fulfill({status:200,body,contentType:type});});
 await page.goto('http://manna.test/index.html?lang=en',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9&&typeof campRepairJobs==='function',{},{polling:100,timeout:90000});
 const before=await page.evaluate(()=>{
   document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.started=true;state.mode='playing';state.day=10;state.hour=20;state.wood=25;state.wool=25;state.stone=20;state.story=MannaStory.hydrate(null,11);
   const base=campTents[0],key=campRepairKey(base.x,base.y),count=campTents.length;
   applyRaidDefenseDamage([],[],[key],[{campTentKey:key,worldX:base.x,worldY:base.y,integrity:0,destroyed:true}]);
   return {key,tribe:base.tribe,count,left:campTents.length,job:campRepairJobs()[0],saved:JSON.parse(JSON.stringify(savePayload()))};
 });
 assert.equal(before.left,before.count-1);assert.ok(before.job.ruined);assert.equal(before.saved.campRepairJobs.length,1);
 await page.evaluate(payload=>{applySaveData(payload);},before.saved);
 assert.equal(await page.evaluate(()=>campRepairJobs().length),1);
 assert.equal(await page.evaluate(()=>campTents.length),before.left);
 for(const lang of ['en','es','he','ar']){
   await page.evaluate(async l=>{await I18N.setLocale(l);state.mode='camp';openDailyRoles(true);},lang);
   const notice=page.locator('#campRepairNotice');assert.ok(await notice.isVisible());assert.equal(await notice.textContent(),await page.evaluate(()=>campRepairStatusText()));assert.ok((await notice.textContent()).includes('1'));
   await page.evaluate(()=>{$('rolesOverlay').classList.remove('open');state.mode='playing';});
 }
 const after=await page.evaluate(()=>{
   const task=campRepairJobs()[0],start=campTents.length;
   state.day=11;state.roleDay=11;state.crewHarvest={day:11,counts:{camp:0}};state.campRepairDay=0;
   const noCrew=processCampRepairs();
   state.day=12;state.roleDay=12;state.crewHarvest={day:12,counts:{camp:1}};
   const repaired=processCampRepairs(),wood=state.wood,wool=state.wool;
   return {task,start,noCrew,repaired,count:campTents.length,jobs:campRepairJobs().length,wood,wool,repeat:processCampRepairs()};
 });
 assert.equal(after.noCrew,0);assert.equal(after.repaired,1);assert.equal(after.count,after.start+1);assert.equal(after.jobs,0);assert.equal(after.repeat,0);assert.equal(after.wood,before.saved.wood-1);assert.equal(after.wool,before.saved.wool-1);
 assert.deepEqual(errors,[]);
 console.log('PASS: destroyed pitch survives actual save import, repair notice in 4 languages, no clan = no repair, confirmed Camp clan restores pitch and deducts materials once.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
