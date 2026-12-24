/* Optional, local-only performance recorder. Activated by ?playtest=1.
   It never reads/export the save payload or sends data over a network. */
(function(){
  if(new URLSearchParams(location.search).get('playtest')!=='1')return;
  const report={version:APP_VERSION,build:document.querySelector('meta[name="manna-build"]')?.content||'source',started:null,scope:'manual local beta testing; browser reports only',samples:[],errors:[],modeSeconds:{},contextLosses:0};
  let started=0,last=0,lastSample=-Infinity,previousMode='',playingSeconds=0;
  const round=n=>Math.round(n*10)/10;
  const finite=n=>Number.isFinite(n)?n:null;
  function sample(now,force=false){
    if(!state.started||typeof R3==='undefined'||!R3||state.mode==='menu')return;
    if(!started){started=now;last=now;report.started=new Date().toISOString();}
    const delta=Math.max(0,(now-last)/1000);
    // A sleeping computer/backgrounded page cannot count as active play.
    if(delta<5){report.modeSeconds[previousMode]=(report.modeSeconds[previousMode]||0)+delta;if(previousMode==='playing'&&!document.hidden)playingSeconds+=delta;}
    last=now;previousMode=document.hidden?'hidden':state.mode;
    if(!force&&now-lastSample<30000)return;
    lastSample=now;
    const memory=R3.info?.memory||{},gl=R3.getContext();
    report.samples.push({elapsedSeconds:round((now-started)/1000),playingSeconds:round(playingSeconds),mode:state.mode,day:state.day,hour:round(state.hour),fps:state.mode==='playing'&&!document.hidden?finite(perfFpsShown):null,performanceMode:perfActive?'high-performance':'full',geometries:finite(memory.geometries),textures:finite(memory.textures),triangles:finite(R3.info?.render?.triangles),heapMB:performance.memory?round(performance.memory.usedJSHeapSize/1048576):null,webglContextLost:gl.isContextLost(),viewport:[innerWidth,innerHeight],devicePixelRatio:window.devicePixelRatio,language:I18N.locale});
    // Bound memory even during very long continuous sessions.
    if(report.samples.length>2880)report.samples.shift();
  }
  const timer=setInterval(()=>{try{sample(performance.now())}catch(err){if(report.errors.length<30)report.errors.push(String(err.message||err).slice(0,200))}},1000);
  window.addEventListener('error',e=>{if(report.errors.length<30)report.errors.push(String(e.message||'Page error').slice(0,200))});
  document.getElementById('gl')?.addEventListener('webglcontextlost',()=>{report.contextLosses++});
  window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
  const btn=document.createElement('button');btn.id='pausePlaytestReport';btn.type='button';btn.dataset.i18n='Download playtest report';btn.textContent=t('Download playtest report');
  document.getElementById('pauseBtns')?.appendChild(btn);
  btn.addEventListener('click',()=>{
    sample(performance.now(),true);
    const snapshot={...report,finished:new Date().toISOString(),elapsedSeconds:started?round((performance.now()-started)/1000):0,playingSeconds:round(playingSeconds),modeSeconds:Object.fromEntries(Object.entries(report.modeSeconds).map(([k,v])=>[k,round(v)]))};
    const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'}));
    const anchor=document.createElement('a');anchor.href=url;anchor.download='manna-beta-playtest-'+Date.now()+'.json';document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
  });
})();
