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





  await page.evaluate(()=>{document.querySelectorAll('.overlay.open').forEach(e=>e.classList.remove('open'));document.body.classList.remove('menu-open');state.mode='playing';state.started=true;state.day=15;state.story=MannaStory.hydrate(null,16);state.clickMode='walk';state.buildMode=null;state.layoutEdit=null;state.raidAlarm=null;state.keys={};focusPlayer();updateHud(true);draw(.05)});
  const walking=await page.evaluate(()=>{
    const {x0,z0}=tbRect();const start={x:x0+TBSIZE.w+.4,y:z0+2.4},goal={x:x0+4.4,y:z0+2.4};
    Object.assign(state.player,start);state.clickMode='walk';state.keys={};
    const reserved=kind[Math.floor(goal.x)][Math.floor(goal.y)]===K_TAB;
    const clear=!blocked(goal.x,goal.y),shelter=blocked(x0+1.4,z0+2.4);
    const route=journeyRouteTo(goal.x,goal.y);
    for(let i=0;i<120&&state.player.journeyRoute;i++)advanceJourneyRoute(.12);
    const arrived=Math.hypot(state.player.x-goal.x,state.player.y-goal.y)<.4;
    Object.assign(state.player,start);state.player.tx=null;state.player.ty=null;
    for(let i=0;i<50;i++)moveEntity(state.player,-.1,0);
    const direct=state.player.x<x0+TBSIZE.w&&state.player.x>x0+2;
    const savedDay=state.day,savedStory=state.story;
    state.day=86;state.story=MannaStory.hydrate(null,87);
    const sacred=blocked(goal.x,goal.y);
    Object.assign(state.player,goal);draw(.05);const safeOnDedication=!blocked(state.player.x,state.player.y);
    state.day=savedDay;state.story=savedStory;draw(.05);
    return {reserved,clear,shelter,route,arrived,direct,sacred,safeOnDedication};
  });
  assert(Object.values(walking).every(Boolean),JSON.stringify(walking));console.log('Assembly:',walking);
  const sizes=[[320,568],[390,844],[844,390],[1440,900]];
  let checks=0;
  for(const lang of ['en','es','he','ar']){
    await page.evaluate(async l=>await I18N.setLocale(l),lang);
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      for(const scale of ['100','140']){
        const r=await page.evaluate(s=>{
          document.documentElement.dataset.textSize=s;document.documentElement.style.setProperty('--manna-text-scale',String(Number(s)/100));
          state.tutorialStep=-1;state.mode='playing';
          state.monthTracking={population:totalPopulation()-940,livestock:totalLivestock()-8,faith:75,health:100,stations:0,mannaGathered:4,waterDrawn:3,woodGathered:18,stoneGathered:2,migrations:2,raids:1,attacks:1,raidersDefeated:1,defenseWins:1,daysFed:7,daysShort:0,battles:1,battlesWon:1,battlesLost:1};
          for(let i=0;i<8;i++){people[i].trait=i<5?'lazy':'murmurer';people[i].hoard=0}
          const report=buildMonthReport();report.summary.tracks={health:100,food:100,water:100,faith:100,order:72};
          report.offenders=people.slice(0,8).map((p,index)=>({index,name:p.name,tribe:p.tribe,trait:p.trait,hoard:0, ...(index%2?{resolved:'assign',result:'Assigned to work.',effects:{faith:.3,health:0,stamina:-1}}:{})}));
          showReport(report);
          const root=$('reportOverlay'),sheet=root.querySelector('.sheet'),body=root.querySelector('.panel-body'),footer=root.querySelector('.panel-footer');
          const noOverflow=()=>sheet.scrollWidth<=sheet.clientWidth+2&&body.scrollWidth<=body.clientWidth+2;
          const problems=[];
          for(const tab of ['successes','failures','fixes','discipline']){
            selectReportTab(tab);
            if(!noOverflow())problems.push(tab+' horizontal overflow');
            if(!$('reportPanel-'+tab).classList.contains('active'))problems.push(tab+' not active');
          }
          const badges=[...$('reportOffenders').querySelectorAll('.tribe-badge')].map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}));
          if(!badges.every(b=>Math.abs(b.w-30)<1&&Math.abs(b.h-34)<1))problems.push('bad badge shape');
          if(root.querySelectorAll('.report-stat').length!==6||root.querySelectorAll('.report-condition-card').length!==5)problems.push('metrics missing');
          const button=$('reportContinue').getBoundingClientRect();if(button.left<0||button.right>innerWidth+1)problems.push('continue overflows');
          return {problems,badges,summary:root.querySelector('.report-summary').getBoundingClientRect().width,footer:footer.getBoundingClientRect().height};
        },scale);
        assert.equal(r.problems.length,0,JSON.stringify({lang,width,height,scale,r}));checks++;
        if(lang==='en'&&scale==='100'&&(width===1440||width===390)){
          await page.waitForTimeout(230);await page.screenshot({path:'/tmp/manna-report-discipline-'+width+'.png'});
          await page.evaluate(()=>selectReportTab('successes'));await page.waitForTimeout(230);await page.screenshot({path:'/tmp/manna-report-success-'+width+'.png'});
        }
      }
    }
  }
  await page.evaluate(()=>{selectReportTab('discipline');$('reportOffenders').querySelector('[data-action="assign"]').click()});
  assert.ok(await page.evaluate(()=>state.lastReport.offenders[0].resolved==='assign'&&$('reportOffenders').querySelectorAll('.resolved').length===5));
  assert.deepEqual(errors,[]);console.log('Monthly report:',checks,'viewport/language/text size combinations and discipline action passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
