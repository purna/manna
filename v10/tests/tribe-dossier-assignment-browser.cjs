/* Tribe summary, optional details, targeted aid plans and interactive assignment cards. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('response',r=>{if(r.url().includes('/assets/locations/stations/')&&r.status()===200)requests.push(new URL(r.url()).pathname)});
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.Audio=class{constructor(){this.paused=true;this.volume=0;this.readyState=1}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}addEventListener(){}}});

  await page.route('**/*',async route=>{
    const u=new URL(route.request().url());if(u.hostname!=='manna.test')return route.abort();
    const f=path.resolve(root,'.'+(u.pathname==='/'?'/game.html':u.pathname));
    if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});
    let body=fs.readFileSync(f);
    if(f.endsWith('three.min.js'))body=body.toString()+';THREE.WebGLRenderer=class{constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={};this.info={render:{},memory:{}};}setSize(){}setPixelRatio(){}render(){}};';
    const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream';
    return route.fulfill({status:200,body,contentType:mime});
  });
  await page.goto('http://manna.test/game.html?lang=en',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof groundMeshes!=='undefined'&&groundMeshes.length===9,{},{timeout:120000,polling:120});
  const sizes=[[320,568],[390,844],[768,1024],[945,730],[1440,900],[844,390]];
  let checks=0,cards=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{
      await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
      state.mode='playing';state.started=true;state.day=2;state.trial=null;state.raidAlarm=null;state.story=MannaStory.hydrate(null,3);state.guidedCampaign=false;
      state.visited=new Set(STATIONS.map((s,i)=>s.prologue?i:null).filter(i=>i!==null));state.tribeRoles=emptyTribeRoles();state.manna=0;state.campWater=34;
      state.tribeStats.Simeon.silver=66;state.tribeStats.Simeon.unrest=60;state.campSupply={wood:20,stone:20,water:20,prayed:false};state.roleDay=0;
      openAbout('all');selectAboutTab('tribe-1');
    },lang);
    for(const [width,height] of sizes)for(const scale of [100,140]){
      await page.setViewportSize({width,height});await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100));},scale);
      const r=await page.evaluate(()=>{
        const panel=$('aboutPanel-tribe-1'),body=$('aboutOverlay').querySelector('.panel-body'),footer=$('aboutClose').getBoundingClientRect();
        const visible=e=>e.getBoundingClientRect().width>0&&getComputedStyle(e).display!=='none';
        return {noRail:!visible($('aboutOverlay').querySelector('.about-rail')),picker:visible($('aboutMobileTab')),stats:panel.querySelector('.tribe-primary-stats').children.length,closed:[...panel.querySelectorAll('details')].every(d=>!d.open),actions:[...panel.querySelectorAll('.tribe-aid-actions button')].every(e=>e.getBoundingClientRect().height>=44),body:body.scrollWidth-body.clientWidth,footer:footer.bottom<=innerHeight+1||innerHeight<=470};
      });
      assert.ok(r.noRail&&r.picker&&r.stats===4&&r.closed&&r.actions&&r.body<=3&&r.footer,JSON.stringify({lang,width,height,scale,r}));checks++;
      if(lang==='en'&&scale===100&&(width===390||width===1440))await page.screenshot({path:'/tmp/manna-dossier-'+width+'.png'});
    }
    // Aid remains a genuine review action, not an automatic deduction.
    const snapshot=await page.evaluate(()=>({silver:state.tribeStats.Simeon.silver,livestock:state.tribeStats.Simeon.livestock,roles:JSON.stringify(state.tribeRoles)}));
    assert.ok(await page.locator('#aboutPanel-tribe-1 [data-aid="provisions"]').isDisabled());
    await page.locator('#aboutPanel-tribe-1 [data-aid="flocks"]').click();
    assert.ok(await page.locator('#tribeActionReview [data-tribe-review="confirm"]').isVisible());
    await page.locator('[data-tribe-review="cancel"]').click();
    assert.deepEqual(await page.evaluate(()=>({silver:state.tribeStats.Simeon.silver,livestock:state.tribeStats.Simeon.livestock,roles:JSON.stringify(state.tribeRoles)})),snapshot);
    await page.setViewportSize({width:390,height:844});
    await page.locator('#aboutPanel-tribe-1 [data-tribe-plan="work"]').click();
    assert.equal(await page.evaluate(()=>state.mode),'roles');
    assert.equal(await page.evaluate(()=>musterView),'Simeon');
    assert.ok(await page.locator('#musterDetail [data-role-key="camp"]').first().isVisible());
    assert.deepEqual(await page.evaluate(()=>JSON.stringify(state.tribeRoles)),snapshot.roles);
    // Reopen the dossier in the isolated fixture and choose household harvest.
    await page.evaluate(()=>{$('rolesOverlay').classList.remove('open');state.mode='playing';openAbout('all');selectAboutTab('tribe-1')});
    await page.locator('#aboutPanel-tribe-1 [data-tribe-plan="harvest"]').click();
    assert.equal(await page.evaluate(()=>musterView),'Simeon');
    assert.ok(await page.locator('#musterDetail .muster-materials').isVisible());
    assert.deepEqual(await page.evaluate(()=>JSON.stringify(state.tribeRoles)),snapshot.roles);
    await page.evaluate(()=>selectMobileMusterTribe('overview'));
    for(const [width,height] of [[320,568],[390,844],[768,1024],[945,730],[844,390]])for(const scale of [100,140]){
      await page.setViewportSize({width,height});await page.evaluate(s=>{document.documentElement.dataset.textSize=String(s);document.documentElement.style.setProperty('--manna-text-scale',String(s/100));},scale);
      const r=await page.evaluate(()=>{
        const rows=[...$('musterDetail').querySelectorAll('.mobile-role-row')],body=$('rolesOverlay').querySelector('.roles-body');
        return {rows:rows.length,bad:rows.filter(row=>{const b=row.getBoundingClientRect(),icon=row.querySelector('.bulk-role-icon svg').getBoundingClientRect(),buttons=[...row.querySelectorAll('.bulk-stepper')].map(e=>e.getBoundingClientRect());return icon.width<39||buttons.some(e=>e.width<47||e.height<49||e.left<b.left-1||e.right>b.right+1)||row.scrollWidth>row.clientWidth+2||buttons[0].top!==buttons[1].top;}).length,overflow:body.scrollWidth-body.clientWidth};
      });
      assert.ok(r.rows===6&&!r.bad&&r.overflow<=3,JSON.stringify({lang,width,height,scale,r}));cards++;
      if(lang==='en'&&scale===100&&(width===390||width===945)){await page.locator('[data-mobile-role="manna"]').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/manna-assignment-'+width+'.png'});}
    }
    await page.setViewportSize({width:390,height:844});
    // The actual crew change matches the count printed on the tapped button.
    await page.evaluate(()=>{state.tribeRoles=emptyTribeRoles();renderRoleMuster()});
    const add=page.locator('[data-bulk-role="wood"][data-bulk-delta="1"]'),n=Number((await add.textContent()).trim().slice(1));
    assert.equal(n,1);
    await add.click();assert.equal(await page.evaluate(()=>laborTotals().wood),n);
    assert.equal(Number((await page.locator('[data-mobile-role="wood"] output').textContent()).trim()),n);
    const remove=page.locator('[data-bulk-role="wood"][data-bulk-delta="-1"]'),m=Number((await remove.textContent()).trim().slice(1));
    assert.equal(m,1);
    await remove.click();assert.equal(await page.evaluate(()=>laborTotals().wood),n-m);
    // Six actual assigned crews must decrease one at a time, not all at once.
    for(let i=0;i<6;i++)await add.click();
    assert.equal(await page.evaluate(()=>laborTotals().wood),6);
    await remove.click();
    assert.equal(await page.evaluate(()=>laborTotals().wood),5);
    assert.equal(Number((await page.locator('[data-mobile-role="wood"] output').textContent()).trim()),5);
  }
  assert.deepEqual(errors,[]);console.log('PASS:',checks,'dossier layouts;',cards,'assignment card layouts; real aid review, tribe shortcuts, and exact bulk crew changes.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
