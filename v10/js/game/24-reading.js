/* Persistent, browser-local reading preferences. Narration is never automatic. */
const MannaReading = (() => {
  const KEY = 'manna-reading-v1';
  function normalize(raw) {
    return { textSize: [100,120,140].includes(raw?.textSize) ? raw.textSize : 100,
      readAloud: raw?.readAloud === true, speed: raw?.speed === 'slow' ? 'slow' : 'normal' };
  }
  function chunks(text, max=180) {
    const words = String(text).trim().split(/\s+/).filter(Boolean), result=[];
    let current='';
    for (const word of words) {
      if (current && current.length+1+word.length>max) { result.push(current); current=''; }
      current += (current?' ':'')+word;
    }
    if(current) result.push(current);
    return result;
  }
  function chooseVoice(voices, lang) {
    const matching = voices.filter(v => (v.lang?.toLowerCase().split(/[-_]/)[0] === lang || (lang==='he' && v.lang?.toLowerCase().split(/[-_]/)[0]==='iw')));
    return matching.find(v=>v.localService && v.default) || matching.find(v=>v.localService) ||
      matching.find(v=>v.default) || matching[0] || null;
  }
  if (typeof document === 'undefined') return { normalize,chunks,chooseVoice };
  const synth = window.speechSynthesis;
  const supported = !!synth && typeof window.SpeechSynthesisUtterance === 'function';
  let prefs=normalize(null);
  try { prefs=normalize(JSON.parse(localStorage.getItem(KEY))); } catch {}
  const byId=id=>document.getElementById(id);
  const buttons = new Map();
  const icon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg>';
  let active=null, sequence=0, utterance=null, errorKey='', errorPanel=null;
  let observer=null;
  const muted=()=>typeof state!=='undefined' && (!!state.muted || (typeof MannaAudio!=='undefined'&&MannaAudio&&MannaAudio.speechVolume()<=0));
  const visible=el=>!!el && el.getClientRects().length>0 && getComputedStyle(el).visibility!=='hidden';
  const readText=el=>visible(el)?el.innerText.trim():'';
  const clean=parts=>parts.filter(Boolean).join('. ').replace(/\s+/g,' ').trim();
  function panelText(panel){
    const heading=readText(panel.querySelector('.sheet > h2'));
    if(panel.id==='gateOverlay'){
      // The live campaign uses the compact walkthrough, not the standalone bench.
      const step=[...panel.querySelectorAll('[data-step-block]')].find(visible);
      if(step){
        if(step.dataset.stepBlock==='1'){
          const fields=['p-title','p-language-note','p-witness','p-petition','p-evidence2','p-pressure','p-hint','p-question','p-options','p-appeal'];
          return clean([heading,...fields.map(key=>readText(step.querySelector('[data-w="'+key+'"]')))]);
        }
        return clean([heading,readText(step)]);
      }
      const keys=['case-title','case-witness','case-petition','case-evidence','pressure','hint-panel','options','feedback'];
      const hearing=keys.map(key=>readText(panel.querySelector('[data-cg="'+key+'"]')));
      if(hearing.some(Boolean)) return clean([heading,...hearing]);
      const view=[...panel.querySelectorAll('[data-cg="view"]')].find(visible);
      return clean([heading,readText(view)]);
    }
    return clean([heading,readText(panel.querySelector('.panel-body'))]);
  }
  function setLabel(button,label,pressed){
    const span=button.querySelector('[data-reading-label]');
    if(span) { if(span.textContent!==t(label))span.textContent=t(label); }
    else if(button.textContent!==t(label))button.textContent=t(label);
    button.setAttribute('aria-pressed',String(pressed));
  }
  function stop(){
    ++sequence;
    if(observer) {observer.disconnect();observer=null;}
    const wasSpeaking=!!active;
    active=null;utterance=null;
    if(wasSpeaking && supported) {try {synth.cancel();}catch{}}
    render();
  }
  function info(){
    if(!supported)return 'Speech is unavailable in this browser.';
    if(muted())return 'Unmute audio to listen.';
    if(!prefs.readAloud)return 'Enable read aloud to listen.';
    return errorKey;
  }
  function render(){
    document.documentElement.dataset.textSize=String(prefs.textSize);
    byId('setTextSize').value=String(prefs.textSize);
    byId('setReadAloud').disabled=!supported;
    setLabel(byId('setReadAloud'),prefs.readAloud?'On':'Off',prefs.readAloud);
    byId('setSpeechSpeed').value=prefs.speed;
    byId('setSpeechSpeed').disabled=!supported || !prefs.readAloud;
    const sample=byId('speechSample');
    sample.disabled=!supported || !prefs.readAloud || muted();
    setLabel(sample,active?.button===sample?'Stop reading':'Listen',active?.button===sample);
    const status=byId('speechStatus'), message=info();
    const statusText=message?t(message):'';
    if(status.textContent!==statusText)status.textContent=statusText;
    for(const [panel,button] of buttons){
      button.parentElement.hidden=!prefs.readAloud || !supported;
      button.disabled=muted();
      button.title=t(muted()?'Unmute audio to listen.':'Read aloud');
      const notice=button.parentElement.querySelector('[data-reading-status]');
      const message=muted()?'Unmute audio to listen.':errorPanel===panel?errorKey:'';
      if(notice.textContent!==(message?t(message):''))notice.textContent=message?t(message):'';
      setLabel(button,active?.button===button?'Stop reading':'Read aloud',active?.button===button);
    }
  }
  function refresh(){
    if(active && (muted() || !prefs.readAloud || !active.panel.classList.contains('open') || !visible(active.panel)))stop();
    else render();
  }
  function save(){
    try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch{}
    render();
  }
  function start(panel,button,text,preview=false){
    if(active?.button===button){stop();return;}
    stop();errorKey='';errorPanel=panel;
    if(!supported || muted() || !prefs.readAloud || !text)return;
    const lang=I18N.locale;
    const voices=synth.getVoices?.() || [];
    const voice=chooseVoice(voices,lang);
    if(voices.length && !voice){errorKey='No voice is available for this language.';render();return;}
    const queue=chunks(text);
    if(!queue.length)return;
    const id=++sequence;
    active={panel,button,text,preview};
    const next=()=>{
      if(id!==sequence)return;
      if(!queue.length){stop();return;}
      try {
        utterance=new SpeechSynthesisUtterance(queue.shift());
        utterance.lang=voice?.lang || ({es:'es-ES',he:'he-IL',ar:'ar-SA',en:'en-GB'}[lang] || lang);
        if(voice)utterance.voice=voice;
        utterance.rate=prefs.speed==='slow'?.78:1;
        if(typeof MannaAudio!=='undefined'&&MannaAudio)utterance.volume=MannaAudio.speechVolume();
        utterance.onend=next;
        utterance.onerror=()=>{if(id!==sequence)return;errorKey='The device could not read this text. Try again.';stop();};
        synth.speak(utterance);
      } catch{errorKey='The device could not read this text. Try again.';stop();}
    };
    render();next();
    if(active){
      observer=new MutationObserver(()=>{
        if(!active || id!==sequence)return;
        if(!active.panel.classList.contains('open') || !visible(active.panel) ||
           (!preview && panelText(panel)!==text) ||
           [...document.querySelectorAll('.overlay.open')].some(other=>other!==panel &&
             Number(getComputedStyle(other).zIndex)>=Number(getComputedStyle(panel).zIndex) &&
             !!(panel.compareDocumentPosition(other)&Node.DOCUMENT_POSITION_FOLLOWING))) stop();
      });
      for(const overlay of document.querySelectorAll('.overlay'))observer.observe(overlay,{attributes:true,attributeFilter:['class']});
      if(!preview)observer.observe(panel,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','hidden','aria-hidden','style']});
    }
  }
  for(const panelId of ['eventOverlay','stationOverlay','gateOverlay','aboutOverlay','mapOverlay','trialResultOverlay','reportOverlay','endOverlay']){
    const panel=byId(panelId), body=panel?.querySelector('.panel-body');
    if(!body)continue;
    const row=document.createElement('div');row.className='read-aloud-row';row.hidden=true;
    const button=document.createElement('button');button.type='button';button.innerHTML=icon+'<span data-reading-label></span>';
    const notice=document.createElement('small');notice.dataset.readingStatus='';notice.setAttribute('role','status');
    row.append(button,notice);body.before(row);buttons.set(panel,button);
    button.addEventListener('click',()=>start(panel,button,panelText(panel)));
  }
  byId('setTextSize').addEventListener('change',e=>{prefs=normalize({...prefs,textSize:Number(e.target.value)});save();});
  byId('setReadAloud').addEventListener('click',()=>{prefs.readAloud=!prefs.readAloud;stop();errorKey='';save();});
  byId('setSpeechSpeed').addEventListener('change',e=>{const speed=e.target.value==='slow'?'slow':'normal';stop();prefs.speed=speed;save();});
  byId('speechSample').addEventListener('click',e=>start(byId('settingsOverlay'),e.currentTarget,t('Follow the pillar and care for the people of Israel.'),true));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',stop);
  I18N.onChange(()=>{errorKey='';stop();});
  I18N.ready.then(render);
  render();
  return {normalize,chunks,chooseVoice,refresh,stop,speaking:()=>!!active};
})();
if(typeof module!=='undefined' && module.exports) module.exports=MannaReading;
