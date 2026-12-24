const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../release-preview/facebook/dist/bundle');
(async()=>{const browser=await chromium.launch({headless:true,args:['--disable-gpu','--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'}),errors=[],other=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;});
 await page.route('**/*',async route=>{const url=new URL(route.request().url());
  if(url.href==='https://connect.facebook.net/en_US/fbinstant.8.0.js')return route.fulfill({status:200,contentType:'application/javascript',body:'window.__fbEvents=[];window.FBInstant={initializeAsync:async()=>{__fbEvents.push("init")},setLoadingProgress:p=>__fbEvents.push(p),startGameAsync:async()=>{__fbEvents.push("start")}};'});
  if(url.hostname!=='manna.test'){other.push(url.href);return route.abort();}
  const f=path.join(root,url.pathname==='/'?'index.html':url.pathname);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
  const type={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';
  let body=fs.readFileSync(f);if(f.endsWith('three.min.js'))body=body.toString()+';THREE.WebGLRenderer=class{constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={};}setSize(){}setPixelRatio(){}render(){}};';
  return route.fulfill({status:200,body,contentType:type});
 });
 await page.goto('http://manna.test/index.html?lang=es',{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9&&window.__fbEvents.includes('start'),{},{polling:100,timeout:90000});
 const data=await page.evaluate(()=>({version:APP_VERSION,locale:I18N.locale,events:__fbEvents,menu:$('menuOverlay').classList.contains('open'),hasPublic:!!document.querySelector('[data-manna-public-controls]'),logo:$('menuOverlay').querySelector('.menu-wordmark img').complete}));
 assert.equal(data.version,'1.0.0-beta.1');assert.equal(data.locale,'es');assert.deepEqual(data.events,['init',10,100,'start']);assert.equal(data.menu,true);assert.equal(data.hasPublic,false);assert.ok(data.logo);assert.deepEqual(other,[]);assert.deepEqual(errors,[]);console.log('PASS',JSON.stringify(data),'mock SDK, no external requests and zero page errors. Real Meta sandbox not tested.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
