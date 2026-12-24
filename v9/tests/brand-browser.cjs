const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const source=path.resolve(__dirname,'..'),root=path.join(source,'dist');
(async()=>{const browser=await chromium.launch({headless:true,args:['--disable-gpu','--no-sandbox']});
try{
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'}),errors=[];
page.on('pageerror',e=>errors.push(String(e)));
await page.addInitScript(()=>window.requestAnimationFrame=()=>1);
await page.route('**/*',async route=>{
 const u=new URL(route.request().url());if(!['manna.test','landing.test'].includes(u.hostname))return route.abort();
 const f=path.join(u.hostname==='manna.test'?root:source,u.pathname==='/'?'index.html':u.pathname);
 if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
 const type={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json'}[path.extname(f)]||'application/octet-stream';
 let body=fs.readFileSync(f);if(f.endsWith('three.min.js'))body=body.toString()+';THREE.WebGLRenderer=class{constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={};}setSize(){}setPixelRatio(){}render(){}};';
 return route.fulfill({status:200,body,contentType:type});
});
await page.goto('http://manna.test/index.html?lang=en',{waitUntil:'domcontentloaded',timeout:60000});await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:90000});
const sizes=[[320,568],[390,844],[430,932],[768,1024],[568,320],[844,390],[1440,900]];
let menu=0,landing=0;
for(const lang of ['en','es','he','ar']){
 await page.evaluate(async l=>await I18N.setLocale(l),lang);
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  for(const scale of [100,140]){
   await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100))},scale);
   await page.evaluate(()=>document.querySelector("#menuOverlay .sheet").scrollTop=0);
   const result=await page.evaluate(()=>{const sheet=document.querySelector('#menuOverlay .sheet'),word=sheet.querySelector('.menu-wordmark img'),footer=sheet.querySelector('.panel-footer'),begin=sheet.querySelector('#menuBegin'),body=sheet.querySelector('.panel-body');const a=word.getBoundingClientRect(),b=body.getBoundingClientRect(),c=footer.getBoundingClientRect(),d=begin.getBoundingClientRect();return {decoded:word.complete&&word.naturalWidth>0, wordAlt:word.alt,overflow:document.documentElement.scrollWidth>innerWidth+1||sheet.scrollWidth>sheet.clientWidth+1,scroll:[document.documentElement.scrollWidth,innerWidth,sheet.scrollWidth,sheet.clientWidth],children:[...sheet.querySelectorAll("*")].filter(x=>x.scrollWidth>x.clientWidth+1||x.getBoundingClientRect().left<sheet.getBoundingClientRect().left-1).map(x=>[x.id,String(x.className),x.scrollWidth,x.clientWidth,x.getBoundingClientRect().left]).slice(0,15), overlaps:a.bottom>b.top+1||b.bottom>c.top+1,offscreen:d.bottom>innerHeight+1||d.top<0,bodyHeight:b.height}});
   const controls=await page.evaluate(()=>{const gear=$('menuSettings'),row=gear.parentElement,share=row.querySelector('[data-manna-share]'),primary=$('menuBegin'),a=gear.getBoundingClientRect(),b=share.getBoundingClientRect(),c=primary.getBoundingClientRect();return {icon:!!gear.querySelector('svg'),label:gear.getAttribute('aria-label')===t('Settings'),tooltip:gear.title===t('Settings'),square:a.width===44&&a.height===44&&b.width===44&&b.height===44,sameRow:Math.abs(a.top-b.top)<1,below:a.top>=c.bottom-1,publicIndependent:!gear.closest('[data-manna-public-controls]')};});
   assert(Object.values(controls).every(Boolean),JSON.stringify({lang,width,height,scale,controls}));
   if(result.offscreen&&height<=470&&scale>100){result.offscreen=!(await page.locator("#menuBegin").evaluate(e=>{e.scrollIntoView({block:"nearest",behavior:"instant"});const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1}));}
   assert(result.decoded&&result.wordAlt==='MANNA'&&!result.overflow&&!result.overlaps&&!result.offscreen&&result.bodyHeight>=0,JSON.stringify({lang,width,height,scale,result}));menu++;
   if(lang==='en'&&width===390&&scale===100)await page.screenshot({path:'/tmp/manna-v9-brand-menu.png'});
  }
 }
}
for(const lang of ['en','es','he','ar','landing']){
 await page.goto('http://landing.test/'+lang+'.html',{waitUntil:'domcontentloaded'});
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  await page.locator('.brand img').evaluateAll(es=>Promise.all(es.map(e=>e.decode())));
  assert(await page.evaluate(()=>{const h=document.querySelector('.site-header'),brand=h.querySelector('.brand'),nav=h.querySelector('nav'),a=brand.getBoundingClientRect(),b=nav.getBoundingClientRect();return document.documentElement.scrollWidth<=innerWidth+1&&!(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)}),lang+' '+width);landing++;
 }
}
assert.deepEqual(errors,[]);console.log('Brand layout checks:',menu,'game menu;',landing,'localized landing; no page errors.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
