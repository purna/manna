const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../dist');
(async()=>{const b=await chromium.launch({headless:true,args:['--disable-gpu','--mute-audio']});
try{
 const page=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;Object.defineProperty(navigator,'canShare',{value:()=>false,configurable:true});});
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();const f=path.resolve(root,'.'+u.pathname);if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});const type={'.js':'application/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.webp':'image/webp','.wav':'audio/wav','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';let body=fs.readFileSync(f);if(f.endsWith('three.min.js'))body=body.toString()+';THREE.WebGLRenderer=class{constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={};}setSize(){}setPixelRatio(){}render(){}};';return route.fulfill({status:200,body,contentType:type});});
 await page.goto('http://manna.test/index.html?lang=en',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{polling:100,timeout:90000});
 for(const lang of ['en','es','he','ar']){
  await page.evaluate(async l=>{await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.started=true;state.mode='playing';state.day=101;state.hour=11;state.wood=17;state.stone=9;state.campWater=42;state.story=MannaStory.hydrate(null,102);state.roleDay=101;saveGame();openSettings();selectSettingsTab('data');},lang);
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#setExport').click()]);
  assert.match(download.suggestedFilename(),/^manna-journey-year-\d+\.json$/);
  const exported=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
  assert.equal(exported.day,101);assert.equal(exported.wood,17);assert.equal(exported.stone,9);assert.equal(exported.campWater,42);assert.ok(exported.story);
  const before=await page.evaluate(()=>({day:state.day,wood:state.wood,save:localStorage.getItem(SAVE_KEY),backup:localStorage.getItem(SAVE_BACKUP_KEY)}));
  await page.locator('#saveImport').setInputFiles({name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{"day":-1}')});
  await page.waitForTimeout(200);
  assert.deepEqual(await page.evaluate(()=>({day:state.day,wood:state.wood,save:localStorage.getItem(SAVE_KEY),backup:localStorage.getItem(SAVE_BACKUP_KEY)})),before);
  await page.evaluate(()=>{state.wood=31;state.campWater=20;saveGame()});
  await page.locator('#saveImport').setInputFiles({name:'roundtrip.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});
  await page.waitForFunction(()=>state.wood===17&&state.campWater===42,{},{polling:100,timeout:15000});
  const loaded=await page.evaluate(()=>({day:state.day,wood:state.wood,stone:state.stone,water:state.campWater,saved:readSave().data}));
  assert.equal(loaded.day,101);assert.equal(loaded.wood,17);assert.equal(loaded.stone,9);assert.equal(loaded.water,42);assert.equal(loaded.saved.day,101);assert.equal(loaded.saved.wood,17);
  console.log(lang,'actual export download, invalid import preserves both slots, valid JSON import restores and saves');
 }
 assert.deepEqual(errors,[]);console.log('Four locales; synthetic test profile, renderer suppressed; no user saves accessed.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
