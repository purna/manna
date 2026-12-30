const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu','--disable-dev-shm-usage','--no-sandbox']});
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






  const sizes=[[1440,900],[768,1024],[430,932],[390,844],[320,568],[568,320],[844,390]];
  const panel='#aboutPanel-tribe-1';
  let rows=0,confirmations=0,pickers=0;
  const snap=()=>page.evaluate(()=>({silver:state.tribeStats.Simeon.silver,unrest:state.tribeStats.Simeon.unrest,members:people.filter(p=>p.tribe==='Simeon').map(p=>p.name)}));
  async function inspect(selector,lang,width,height,scale){
    const m=await page.evaluate(sel=>{
      const group=document.querySelector(sel),buttons=[...group.querySelectorAll('button')],box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height}};
      return {g:box(group),b:buttons.map(box),names:buttons.map(e=>e.textContent.trim()),overflow:group.scrollWidth>group.clientWidth+2,bodyOverflow:document.querySelector('#aboutOverlay .panel-body').scrollWidth>document.querySelector('#aboutOverlay .panel-body').clientWidth+3};
    },selector);
    assert.equal(m.b.length,2);const [a,b]=m.b;
    assert.ok(!m.overflow&&!m.bodyOverflow&&a.w>=44&&b.w>=44&&a.h>=44&&b.h>=44&&Math.abs(a.y-b.y)<1&&Math.abs(a.b-b.b)<1&&(a.r<=b.x||b.r<=a.x)&&a.x>=m.g.x-1&&b.x>=m.g.x-1&&a.r<=m.g.r+1&&b.r<=m.g.r+1,JSON.stringify({selector,lang,width,height,scale,m}));
    return m.names;
  }
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>{
      await I18N.setLocale(l);document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');
      state.started=true;state.mode='playing';state.day=15;state.story=MannaStory.hydrate(null,16);state.trial=null;state.raidAlarm=null;
      const p={...people.find(p=>p.tribe==='Simeon')||people[0],name:'Joshua',tribe:'Simeon',trait:'greedy',hoard:0,sick:false};
      people=people.filter(p=>p.tribe!=='Simeon');people.push(p);state.tribeStats.Simeon.silver=66;
      openAbout('all');selectAboutTab('tribe-1');
    },lang);
    assert.equal(await page.locator(panel+' [data-section="representatives"]').getAttribute('open'),null);
    assert.equal(await page.locator(panel+' .rep-actions').isVisible(),false);
    await page.locator(panel+' [data-section="representatives"] > summary').click();
    assert.ok(await page.locator(panel+' .rep-actions').isVisible());
    const before=await snap();
    for(const [width,height] of sizes)for(const scale of ['100','140']){
      await page.setViewportSize({width,height});await page.evaluate(s=>{document.documentElement.dataset.textSize=s;document.documentElement.style.setProperty('--manna-text-scale',String(+s/100));},scale);
      const names=await inspect(panel+' .rep-actions',lang,width,height,scale);
      assert.deepEqual(names,await page.evaluate(()=>[t('Send home'),t('Recruit · 6 silver')]));
      assert.equal(await page.locator(panel+' [data-rep-picker]').count(),0);
      if(lang==='en'&&width===390&&scale==='100'){await page.locator(panel+' .rep-actions').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/manna-representative-pair-390.png',animations:'disabled'});}
      await page.locator(panel+' [data-rep-summon]').evaluate(e=>e.click());
      const confirmNames=await inspect('#tribeActionReview .tribe-action-buttons',lang,width,height,scale);
      assert.deepEqual(confirmNames,await page.evaluate(()=>[t('Cancel'),t('Confirm')]));
      if(lang==='en'&&width===390&&scale==='100')await page.screenshot({path:'/tmp/manna-representative-confirm-390.png',animations:'disabled'});
      assert.deepEqual(await snap(),before);
      await page.locator('[data-tribe-review="cancel"]').evaluate(e=>e.click());rows++;confirmations++;
    }
    // Recruit through the real action and review, then choose the second member
    // to send home. No extra costs, no unintended change to the first person.
    await page.locator(panel+' [data-rep-summon]').evaluate(e=>e.click());
    await page.locator('[data-tribe-review="confirm"]').evaluate(e=>e.click());
    const recruited=await snap();assert.equal(recruited.silver,60);assert.equal(recruited.members.length,2);
    await page.locator('[data-tribe-review="cancel"]').evaluate(e=>e.click());
    const picker=page.locator(panel+' [data-rep-picker]');assert.equal(await picker.count(),2);
    assert.deepEqual(await page.locator(panel+' .rep-name-card span').allTextContents(),recruited.members);
    assert.equal(await page.locator(panel+' [data-rep-summon]').count(),1);
    const name=recruited.members[1];await picker.nth(1).check();
    assert.equal(await page.locator(panel+' [data-rep-recall]').getAttribute('data-rep-name'),name);
    await page.locator(panel+' [data-rep-recall]').evaluate(e=>e.click());
    assert.deepEqual(await snap(),recruited);
    await page.locator('[data-tribe-review="confirm"]').evaluate(e=>e.click());
    const recalled=await snap();assert.deepEqual(recalled.members,['Joshua']);assert.equal(recalled.silver,60);
    await page.locator('[data-tribe-review="cancel"]').evaluate(e=>e.click());
    await page.evaluate(()=>{const p=people.find(p=>p.tribe==='Simeon');people.push({...p,name:'Salmon',trait:'murmurer'},{...p,name:'Gaddiel',trait:'ordinary'});renderTribeStats()});
    for(const [width,height] of sizes)for(const scale of ['100','140']){
      await page.setViewportSize({width,height});await page.evaluate(s=>{document.documentElement.dataset.textSize=s;document.documentElement.style.setProperty('--manna-text-scale',String(+s/100))},scale);
      const pickerInfo=await page.locator(panel+' .rep-name-grid').evaluate(e=>({names:[...e.querySelectorAll('span')].map(x=>x.textContent),fit:e.scrollWidth<=e.clientWidth+2,cards:[...e.querySelectorAll('label')].every(x=>x.getBoundingClientRect().height>=44)}));
      assert.deepEqual(pickerInfo.names,['Joshua','Salmon','Gaddiel']);assert.ok(pickerInfo.fit&&pickerInfo.cards,JSON.stringify({lang,width,height,scale,pickerInfo}));pickers++;
      if(lang==='en'&&width===390&&scale==='100'){await page.locator(panel+' .rep-name-grid').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/manna-representative-names-390.png'});}
    }
    await page.evaluate(()=>{people=people.filter(p=>p.tribe!=='Simeon');state.tribeStats.Simeon.silver=5;renderTribeStats()});
    assert.equal(await page.locator(panel+' [data-rep-recall]').isDisabled(),true);
    assert.equal(await page.locator(panel+' [data-rep-summon]').isDisabled(),true);
    await page.evaluate(()=>closeAbout());
  }
  assert.deepEqual(errors,[]);
  console.log('Representatives: '+rows+' paired action layouts, '+confirmations+' paired confirmation layouts, '+pickers+' names-only card layouts; four locale recruitment, selected recall, cancellation and disabled checks passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
