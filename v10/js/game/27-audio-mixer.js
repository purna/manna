/* v9 audio mixing only. All paths below refer to EXISTING local prototype
   recordings; no new music, speech or sound effects are generated here. */
const MannaAudioCore=(()=>{
  const defaults={music:70,effects:100,ambience:35,narration:100};
  const bound=n=>Math.max(0,Math.min(1,n));
  function normalize(raw){
    return Object.fromEntries(Object.entries(defaults).map(([key,value])=>[key,
      raw?.[key]!==null&&raw?.[key]!==undefined&&Number.isFinite(Number(raw[key]))?Math.round(bound(Number(raw[key])/100)*100):value]));
  }
  function targets(state,prefs,{hidden=false,narrating=false}={}){
    if(hidden||state.muted)return {menu:0,desert:0,wind:0};
    const menu=state.mode==='menu'||(!state.started&&['settings','credits','about'].includes(state.mode));
    const sacred=['event','gate','station','story-chronicle'].includes(state.mode);
    const danger=['raid','raid-result','siege','battle-briefing','battle'].includes(state.mode)||!!state.raidAlarm;
    const pause=['paused','pause','settings','controls','report','end','credits'].includes(state.mode);
    const duck=narrating?.22:1;
    const level=state.musicOn!==false?prefs.music/100*.19*duck:0;
    const context=state.mode==='end'?0:sacred?.48:danger?.72:pause?.4:1;
    const outdoors=!menu&&!state.trial&&['playing','camp','roles'].includes(state.mode)&&!danger;
    const night=state.hour>=19||state.hour<6;
    return {menu:menu?level*(pause?.55:1):0,desert:menu?0:level*context,
      wind:outdoors?prefs.ambience/100*.20*(night?.6:1)*duck:0};
  }
  // Playback adapter supports a fake Audio object for deterministic QA.
  function create({makeAudio,readState,readHidden,readNarrating,clock=()=>performance.now(),setTimer=setTimeout,clearTimer=clearTimeout,notify=()=>{}}){
    let prefs=normalize(null),unlocked=false;
    const tracks=new Map(),effects=new Set(),lastEffect=new Map();
    const paths={menu:'assets/audio/music/menu.mp3',desert:'assets/audio/music/desert.mp3',wind:'assets/audio/sfx/desert-wind.mp3'};
    const sprites={water:[2.34,.90],coins:[.36,1.2]};
    function track(name){
      if(tracks.has(name))return tracks.get(name);
      try{
        const a=makeAudio(paths[name]);a.preload='none';a.loop=true;a.volume=0;
        const row={a,pending:false,blocked:false};tracks.set(name,row);return row;
      }catch{return null;}
    }
    function start(row){
      if(!row||row.blocked||row.pending||!row.a.paused)return;
      row.pending=true;
      try{Promise.resolve(row.a.play()).then(()=>{row.pending=false;const st=readState();if(readHidden()||st.muted)row.a.pause();}).catch(()=>{row.pending=false;row.blocked=true;});}
      catch{row.pending=false;row.blocked=true;}
    }
    function stopEffects(){
      for(const row of [...effects])row.finish();
    }
    const fxGain=()=>{const s=readState();return unlocked&&!readHidden()&&!s.muted&&s.sfxOn!==false?prefs.effects/100:0;};
    function step(dt=0,instant=false){
      if(!unlocked){notify();return;}
      const s=readState(),hidden=readHidden(),desired=targets(s,prefs,{hidden,narrating:readNarrating()});
      const forceStop=hidden||s.muted;
      for(const name of Object.keys(paths)){
        const wanted=desired[name],row=tracks.get(name)||(wanted>0?track(name):null);if(!row)continue;
        if(forceStop){row.a.volume=0;row.a.pause();continue;}
        if(wanted>0)start(row);
        const gain=instant?wanted:row.a.volume+(wanted-row.a.volume)*Math.min(1,Math.max(0,dt)*3);
        row.a.volume=bound(Math.abs(gain-wanted)<.001?wanted:gain);
        if(wanted===0&&row.a.volume<=.001){row.a.volume=0;row.a.pause();}
      }
      const gain=fxGain();
      if(!gain)stopEffects();else for(const row of effects)row.a.volume=bound(row.base*gain);
      notify();
    }
    function unlock(){
      unlocked=true;for(const row of tracks.values())row.blocked=false;
      // Called synchronously from the user's gesture for browser autoplay.
      step(0,false);
    }
    function load(raw){prefs=normalize(raw);step(0,true);return {...prefs};}
    function set(key,value){if(Object.hasOwn(defaults,key))prefs=normalize({...prefs,[key]:value});step(0,true);return {...prefs};}
    function effect(name,path,base=.45){
      const gain=fxGain();if(!gain||!path)return false;
      const now=clock();if(now-(lastEffect.get(name)??-Infinity)<100)return false;
      lastEffect.set(name,now);
      // Bound simultaneous effects; quiet older sounds are discarded first.
      if(effects.size>=8)effects.values().next().value.finish();
      try{
        const a=makeAudio(path),sprite=sprites[name];a.preload='auto';a.volume=bound(base*gain);
        let timer=null,ended=false;
        const row={a,base,finish(){if(ended)return;ended=true;if(timer!==null)clearTimer(timer);a.pause();effects.delete(row);}};
        effects.add(row);a.addEventListener?.('ended',row.finish,{once:true});a.addEventListener?.('error',row.finish,{once:true});
        if(sprite){
          const seek=()=>{try{a.currentTime=sprite[0];}catch{}};
          seek();if(a.readyState===0)a.addEventListener?.('loadedmetadata',seek,{once:true});
          a.addEventListener?.('timeupdate',()=>{if(a.currentTime>=sprite[0]+sprite[1])row.finish();});
        }
        Promise.resolve(a.play()).then(()=>{if(ended)return;if(sprite)timer=setTimer(row.finish,Math.round(sprite[1]*1000)+120);}).catch(row.finish);
        return true;
      }catch{return false;}
    }
    function speechVolume(){return readState().muted||readHidden()?0:prefs.narration/100;}
    return {unlock,load,set,step,effect,effectsGain:fxGain,speechVolume,preferences:()=>({...prefs}),unlocked:()=>unlocked};
  }
  return {normalize,targets,create};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MannaAudioCore;

/* Classic game shell adapter. Narration remains the user's explicitly
   requested device read-aloud; the mixer merely sets its volume and ducks
   the EXISTING local soundtrack underneath it. */
let MannaAudio=null;
if(typeof document!=='undefined'){
  let pageSuspended=false;
  MannaAudio=MannaAudioCore.create({
    makeAudio:path=>new Audio(path),
    readState:()=>state,readHidden:()=>document.hidden||pageSuspended,
    readNarrating:()=>typeof MannaReading!=='undefined'&&MannaReading.speaking(),
    notify:()=>window.Siege?.syncAudioMix?.()
  });
  window.MannaAudio=MannaAudio;
  const gesture=e=>{if(e.isTrusted)MannaAudio.unlock();};
  document.addEventListener('pointerdown',gesture,{capture:true,passive:true});
  document.addEventListener('keydown',gesture,{capture:true});
  document.addEventListener('visibilitychange',()=>MannaAudio.step(0,true));
  window.addEventListener('pagehide',()=>{pageSuspended=true;MannaAudio.step(0,true)});
  window.addEventListener('pageshow',()=>{pageSuspended=false;MannaAudio.step(0,true)});
  function renderAudioMix(){
    const prefs=MannaAudio.preferences();
    for(const key of Object.keys(prefs)){
      const el=document.querySelector('[data-audio-level="'+key+'"]'),label=document.querySelector('[data-audio-value="'+key+'"]');
      if(el)el.value=String(prefs[key]);if(label)label.textContent=prefs[key]+'%';
    }
  }
  for(const el of document.querySelectorAll('[data-audio-level]')){
    el.addEventListener('input',()=>{
      MannaAudio.set(el.dataset.audioLevel,Number(el.value));renderAudioMix();
      if(el.dataset.audioLevel==='narration'&&typeof MannaReading!=='undefined')MannaReading.refresh();
      saveAppSettings();
    });
  }
  MannaAudio.renderSettings=renderAudioMix;
  I18N.ready.then(renderAudioMix);
  I18N.onChange(renderAudioMix);
}
