const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--disable-gpu','--disable-dev-shm-usage','--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1});
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();
   const f=path.join(root,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
   const ext=path.extname(f),type={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[ext]||'application/octet-stream';
   let body=fs.readFileSync(f);
   if(f.endsWith('three.min.js'))body=body.toString()+';THREE.WebGLRenderer=class{constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={};}setSize(){}setPixelRatio(){}render(){}};';
   return route.fulfill({status:200,body,contentType:type});
  });
  await page.goto('http://manna.test/index.html?lang=en',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{polling:100,timeout:90000});






  await page.evaluate(()=>{
    document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
    state.started=true;state.mode='playing';state.day=15;state.story=MannaStory.hydrate(null,16);state.trial=null;state.hour=12;state.wood=18;state.stone=6;state.raidAlarm=null;state.keys={};state.log=[];
    $('tutorialPanel').hidden=true; if(!$('hudPanel').classList.contains('is-min'))$('hudCollapse').click();
    openCamp();selectCampTab($('campBuildTab'));
  });
  const begin=async()=>{
    await page.locator('[data-build="granary"]').click();
    await page.evaluate(()=>{for(let i=0;i<12;i++)draw(.2)});
    assert.equal(await page.evaluate(()=>state.buildMode),'granary');
    assert.ok(await page.locator('#buildBanner .granary-placement-status').isVisible());
  };
  const initial=await page.evaluate(()=>structures.filter(s=>s.kind==='granary').length);
  const coords=async spot=>page.evaluate(spot=>{
    if(spot){camX=spot.x-state.player.x;camY=spot.y-state.player.y;}
    for(let i=0;i<12;i++)draw(.2);
    const p=W2S((spot||state.mouseWorld).x,(spot||state.mouseWorld).y),r=cv.getBoundingClientRect();
    const x=p.x+r.left,y=p.y+r.top;return {x,y,hit:document.elementFromPoint(x,y)?.id,world:screenToWorld(p.x,p.y)};
  },spot);
  await begin();
  let suggested=await page.evaluate(()=>({spot:{...state.mouseWorld},issue:structurePlacementIssue(state.mouseWorld.x,state.mouseWorld.y,'granary'),color:ghostTile.material.color.getHex()}));
  assert.equal(suggested.issue,'');assert.equal(suggested.color,0xf2cc6b);
  const bad=await coords(await page.evaluate(()=>({x:CAMP.x,y:CAMP.y})));
  assert.equal(bad.hit,await page.evaluate(()=>cv.id),JSON.stringify(bad));
  await page.touchscreen.tap(bad.x,bad.y);
  assert.equal(await page.evaluate(()=>state.wood),18);
  assert.match(await page.locator('.granary-placement-status').innerText(),/central assembly|Tabernacle/);
  let good=await coords(suggested.spot);
  assert.equal(good.hit,await page.evaluate(()=>cv.id),JSON.stringify(good));
  await page.touchscreen.tap(good.x,good.y);
  await page.evaluate(()=>draw(.2));
  let placed=await page.evaluate(()=>({wood:state.wood,n:structures.filter(s=>s.kind==='granary').length,st:structures.filter(s=>s.kind==='granary').at(-1),mode:state.buildMode,cell:kind[Math.round(structures.at(-1).x)][Math.round(structures.at(-1).y)],expected:K_GRANARY}));
  assert.equal(placed.wood,12);assert.equal(placed.n,initial+1);assert.equal(placed.mode,null);
  assert.equal(placed.st.x,suggested.spot.x);assert.equal(placed.st.y,suggested.spot.y);assert.equal(placed.cell,placed.expected);
  await page.evaluate(()=>{openCamp();selectCampTab($('campBuildTab'))});
  await begin();
  // A legal site beyond the old fixed 11-tile radius is now usable and
  // remains a grain store at the chosen coordinates when the grid rebuilds.
  const edge=await page.evaluate(()=>{
    const r=campCivicPlacementRadius();
    for(let x=Math.floor(CAMP.x-r);x<=Math.ceil(CAMP.x+r);x++)for(let y=Math.floor(CAMP.y-r);y<=Math.ceil(CAMP.y+r);y++){
      const d=Math.hypot(x-CAMP.x,y-CAMP.y);
      if(d>CAMP_RADIUS+1&&d<=r&&!structurePlacementIssue(x,y,'granary'))return {x,y};
    }
    return null;
  });
  assert.ok(edge,'No valid expanded camp site found');
  good=await coords(edge);assert.equal(good.hit,await page.evaluate(()=>cv.id),JSON.stringify(good));
  await page.touchscreen.tap(good.x,good.y);
  await page.evaluate(()=>draw(.2));
  placed=await page.evaluate(()=>({wood:state.wood,n:structures.filter(s=>s.kind==='granary').length,st:structures.filter(s=>s.kind==='granary').at(-1),cell:kind[Math.round(structures.at(-1).x)][Math.round(structures.at(-1).y)],expected:K_GRANARY}));
  assert.equal(placed.wood,6);assert.equal(placed.n,initial+2);assert.equal(placed.st.x,edge.x);assert.equal(placed.st.y,edge.y);assert.equal(placed.cell,placed.expected);
  await page.evaluate(()=>{openCamp();selectCampTab($('campBuildTab'))});
  await begin();
  await page.screenshot({path:'/tmp/manna-granary-placement-390.png'});
  await page.locator('#buildBanner button[data-defense-preview="cancel"]').click();
  assert.equal(await page.evaluate(()=>state.wood),6);assert.equal(await page.evaluate(()=>state.buildMode),null);
  assert.deepEqual(errors,[]);
  console.log('Grain store: real mobile taps, invalid sacred tile feedback, suggested clear tile, expanded camp placement, exact 6 wood charges, rendered grid and cancel passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
