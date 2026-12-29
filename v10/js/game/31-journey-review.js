/* Campaign-wide ending record. The existing final narrative remains canonical;
   the epilogue is a reflection, not a further playable station or battle. */
const MannaJourneyReview=(()=>{
  const counters=['daysFed','daysShort','mannaGathered','waterDrawn','woodGathered','stoneGathered','migrations','battlesWon','battlesLost','defenseWins','defenseLosses','flocksLost','stolen','tribeRebellions','gateGood','gatePoor'];
  const amount=v=>Number.isFinite(v)?Math.max(0,Math.min(1e10,Math.floor(v))):0;
  const dayOf=d=>Math.max(1,Math.min(3360,amount(d)||1));
  const monthOf=d=>Math.floor((dayOf(d)-1)/7)+1;
  const monthStart=d=>(monthOf(d)-1)*7+1;
  const values=raw=>Object.fromEntries(counters.map(k=>[k,amount(raw?.[k])]));
  const create=day=>({startDay:dayOf(day),months:[]});
  function hydrate(raw,day,hasTracking=true){
    const out=create(raw?.startDay??(hasTracking?monthStart(day):day));
    out.startDay=Math.min(out.startDay,dayOf(day));
    const seen=new Set();
    for(const row of Array.isArray(raw?.months)?raw.months.slice(0,480):[]){
      if(!Number.isInteger(row?.month)||row.month<monthOf(out.startDay)||row.month>monthOf(day)||seen.has(row.month))continue;
      seen.add(row.month);out.months.push({month:row.month,...values(row)});
    }
    out.months.sort((a,b)=>a.month-b.month);return out;
  }
  function record(ledger,day,tracking){
    const out=hydrate(ledger,day,!!tracking),month=monthOf(day);
    if(tracking&&!out.months.some(r=>r.month===month))out.months.push({month,...values(tracking)});
    return out;
  }
  function totals(ledger){
    const result=values({});
    for(const row of ledger.months)for(const key of counters)result[key]+=amount(row[key]);
    return result;
  }
  function capture(s,stations,events,win,reason,detail){
    const ledger=record(s.journeyReviewLedger,s.day,s.monthTracking);
    const byId=new Map(stations.filter(st=>st.canonicalOrder).map(st=>[st.id,st]));
    const seen=new Set();
    for(const i of s.visited||[])if(stations[i]&&byId.has(stations[i].id))seen.add(stations[i].id);
    const visits=[...byId.values()].filter(st=>seen.has(st.id)).sort((a,b)=>a.canonicalOrder-b.canonicalOrder).map(st=>{
      const day=s.stationVisits?.[st.id]?.d;
      return {id:st.id,day:Number.isInteger(day)&&day>=1&&day<=s.day?day:null};
    });
    const choices=events.flatMap(ev=>{
      const r=s.story?.completed?.[ev.id];if(!r||(!r.acknowledged&&!r.choiceId))return [];
      const effects={};
      for(const k of ['morale','health','faith','water','hydration']){
        if(Number.isFinite(r.effects?.[k]))effects[k]=Math.max(-100,Math.min(100,r.effects[k]));
      }
      return [{id:ev.id,source:r.source,choiceId:typeof r.choiceId==='string'?r.choiceId:null,day:Number.isInteger(r.day)&&r.day>=1&&r.day<=s.day?r.day:ev.day,acknowledged:!!r.acknowledged,effects:r.effects?effects:null}];
    });
    // Keep only data needed to explain the outcome. No whole game save is copied.
    const final={day:dayOf(s.day),health:s.health,hunger:s.hunger,hydration:s.hydration,warmth:s.warmth,stamina:s.stamina,faith:s.faith,campWater:s.campWater,calf:s.calf,sick:s.sick,
      weekly:s.weekly?{tracks:{...s.weekly.tracks}}:null,wellbeingHistory:(s.wellbeingHistory||[]).slice(-7),monthTracking:s.monthTracking?{daysShort:s.monthTracking.daysShort}:null,
      story:{completed:Object.fromEntries(choices.map(r=>[r.id,r]))}};
    return {version:1,win:!!win,reason:String(reason||''),day:dayOf(s.day),score:amount(s.score),population:Object.values(s.tribeStats||{}).reduce((a,r)=>a+amount(r.population),0),flocks:Object.values(s.tribeStats||{}).reduce((a,r)=>a+amount(r.livestock),0),faith:amount(s.faith),visits,choices,ledger,final,detail:detail||{}};
  }
  return {create,hydrate,record,totals,capture,monthOf,counters};
})();

let endingReview=null,endingReviewArchived=false,endingTab='epilogue',endingScene=0,endingRenderToken=0;
const END_REVIEW_KEY='manna-journey-review-v1';
function recordJourneyReviewMonth(){
  if(!state.trial)state.journeyReviewLedger=MannaJourneyReview.record(state.journeyReviewLedger,state.day,state.monthTracking);
}
function readEndingReview(){
  try {
    const r=JSON.parse(localStorage.getItem(END_REVIEW_KEY)||'null');
    if(r?.version!==1||typeof r.win!=='boolean'||!Number.isInteger(r.day)||r.day<1||r.day>TOTAL_DAYS||!Array.isArray(r.visits)||!Array.isArray(r.choices)||!r.final)return null;
    return {...r,visits:r.visits.slice(0,42),choices:r.choices.slice(0,100),ledger:MannaJourneyReview.hydrate(r.ledger,r.day)};
  }catch(_){return null;}
}
function refreshEndingReviewMenu(){const b=$('menuReviewJourney');if(b)b.hidden=!readEndingReview();}
function beginEndingReview(win,reason,detail){
  if(state.trial)return false;
  endingReview=MannaJourneyReview.capture(state,STATIONS,MannaStory.events,win,reason,detail);
  endingReviewArchived=false;endingScene=0;
  let saved=false;
  try{localStorage.setItem(END_REVIEW_KEY,JSON.stringify(endingReview));saved=true;}catch(_){}
  renderEndingReview(win?'epilogue':'results');
  $('endRestart').hidden=false;
  $('endReviewMenu').hidden=false;
  $('endArchiveNote').hidden=saved;
  refreshEndingReviewMenu();
  return saved;
}
function endingEl(tag,text,parent,cls){
  const el=document.createElement(tag);if(text!==null)el.textContent=text;if(cls)el.className=cls;parent.append(el);return el;
}
function endingMetric(parent,label,value,tone=''){
  const box=endingEl('div',null,parent,'ending-metric '+tone);
  endingEl('span',t(label),box);endingEl('b',String(value),box);return box;
}
function endingNumber(v){return Number.isFinite(v)?Number(v).toLocaleString(I18N.locale):'—';}
function endingDate(day){return Number.isInteger(day)?storyDate(day):t('Visit date not recorded');}
const ENDING_SCENES=[
  ['Moses at Mount Nebo','Deuteronomy 34:1–9','Moses sees the promised land from Mount Nebo, but does not cross. Israel mourns him; Joshua receives the responsibility of leading the people.'],
  ['Joshua crosses the Jordan','Joshua 1:1–9; 3:14–17','After Moses has died, Joshua leads Israel. The people cross the Jordan on dry ground, entering the land promised to their ancestors.'],
  ['Remember the journey','Joshua 4:1–9, 19–24','Twelve stones are set up as a memorial, so future generations can hear how the Lord brought the people across. The wilderness journey is complete.']
];
function endingArt(step){
  // Original vector artwork for the in-game epilogue, not an archaeological map.
  const people=(x,y,n,scale=.85)=>Array.from({length:n},(_,i)=>'<g transform="translate('+(x+i*13)+' '+(y+Math.sin(i*2)*3).toFixed(1)+') scale('+scale+')"><circle cy="-10" r="3" fill="#dfbd81"/><path d="M-3 -7L3 -7 5 7 -5 7Z" fill="'+['#9a783c','#765036','#b5a070'][i%3]+'"/><path d="M-2 7v5M2 7v5" stroke="#32261c" stroke-width="2"/></g>').join('');
  const scene=step===0
    ? '<path d="M0 154L100 108 170 135 261 92 350 132 520 89 720 130V244H0Z" fill="#806342"/><path d="M0 243L0 173 105 120 161 139 237 184 300 215 415 244Z" fill="#4d3828"/><g transform="translate(203 155) scale(1.5)"><circle cy="-12" r="4" fill="#ddba80"/><path d="M-4 -7H4L9 14H-8Z" fill="#d4b17b"/><path d="M7 -8v28" stroke="#eac377" stroke-width="2"/></g>'
    : step===1
      ? '<path d="M0 150L170 144 300 155 426 141 720 146V244H0Z" fill="#79905c"/><path d="M305 130Q270 160 282 183L230 244H390L356 183Q370 146 390 130Z" fill="#477f91"/><path d="M245 180Q317 173 368 185L385 201Q305 190 231 197Z" fill="#b5915e"/><path d="M270 157l30-7m39 69l24 7m-76 6l19 4" stroke="#9bc6ca" stroke-width="2" opacity=".7"/><g class="ending-crossers">'+people(222,189,8,1.05)+'</g>'
      : '<path d="M0 156Q170 117 320 155T720 142V244H0Z" fill="#75834e"/><path d="M0 220Q170 166 340 210T720 180V244H0Z" fill="#a88b55"/><g transform="translate(312 195)">'+Array.from({length:12},(_,i)=>'<ellipse cx="'+((i%4)*20-30+(Math.floor(i/4)%2)*5)+'" cy="'+(Math.floor(i/4)*-12)+'" rx="12" ry="8" fill="'+['#b7a384','#d2bc92','#8f826e'][i%3]+'" stroke="#5e503d"/>').join('')+'</g>'+people(90,199,5,1.1);
  return '<svg viewBox="0 0 720 244" preserveAspectRatio="xMidYMid slice" class="ending-landscape" aria-hidden="true" focusable="false"><defs><linearGradient id="endSky" x2="0" y2="1"><stop stop-color="#2b242a"/><stop offset=".55" stop-color="#d29a61"/><stop offset="1" stop-color="#f0c781"/></linearGradient></defs><rect width="720" height="244" fill="url(#endSky)"/><circle cx="535" cy="78" r="35" fill="#ffe8b1" opacity=".9"/><path d="M0 145L82 98 160 123 244 87 307 119 400 101 498 132 590 90 720 140V244H0Z" fill="#ab895e"/>'+scene+'</svg>';
}
function renderEndingScene(){
  const box=$('endEpilogue');box.replaceChildren();
  const [title,reference,description]=ENDING_SCENES[endingScene];
  const art=endingEl('div',null,box,'ending-art');art.innerHTML=endingArt(endingScene);
  endingEl('p',t('Epilogue · {n} of 3',{n:endingScene+1}),box,'ending-eyebrow');
  endingEl('h3',t(title),box,'ending-scene-title');
  endingEl('p',t(reference),box,'ending-reference');
  endingEl('p',t(description),box,'ending-scene-copy');
  const buttons=endingEl('div',null,box,'ending-scene-actions');
  if(endingScene>0){const prev=endingEl('button',t('Back'),buttons,'ghost');prev.type='button';prev.onclick=()=>{endingScene--;renderEndingScene();};}
  const next=endingEl('button',t(endingScene===2?'Review the journey':'Continue'),buttons,'primary');next.type='button';
  next.onclick=()=>{if(endingScene===2)renderEndingReview('route');else{endingScene++;renderEndingScene();}};
}
function endingStations(){
  const map=new Map(endingReview.visits.map(r=>[r.id,r]));
  return STATIONS.filter(st=>st.canonicalOrder&&map.has(st.id)).sort((a,b)=>a.canonicalOrder-b.canonicalOrder).map(st=>({...st,visit:map.get(st.id)}));
}
function renderEndingRoute(){
  const box=$('endRoute');box.replaceChildren();
  const stops=endingStations();
  endingEl('h3',t('{n} of 42 stations reached',{n:stops.length}),box);
  endingEl('p',t('The trail follows the biblical station order. Gold stops are recorded visits; unnamed stops have not been recorded.'),box,'story-muted');
  if(!stops.length){endingEl('p',t('No station visits were recorded.'),box);return;}
  // A chronological trail is clearer than a tangle of overlapping compressed
  // terrain coordinates. Blank numbered waypoints reveal no future names.
  const reached=new Map(stops.map(st=>[st.canonicalOrder,st]));
  const xy=n=>{const row=Math.floor((n-1)/7),col=(n-1)%7;return [45+87*(row%2===0?col:6-col),24+44*row];};
  const points=Array.from({length:42},(_,i)=>xy(i+1).join(',')).join(' ');
  let lines='';
  for(let n=2;n<=42;n++)if(reached.has(n)&&reached.has(n-1))lines+='<line x1="'+xy(n-1)[0]+'" y1="'+xy(n-1)[1]+'" x2="'+xy(n)[0]+'" y2="'+xy(n)[1]+'"/>';
  const dots=Array.from({length:42},(_,i)=>{const n=i+1,st=reached.get(n),[x,y]=xy(n);return '<g><circle cx="'+x+'" cy="'+y+'" r="12" fill="'+(st?'#ffe4a1':'#b9a77f')+'" stroke="#8f6b3e"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" font-size="11" font-weight="bold" fill="'+(st?'#613d16':'#847658')+'">'+n+'</text>'+(st?'<title>'+escapeHtml(t(st.name))+'</title>':'')+'</g>';}).join('');
  const art=endingEl('div',null,box,'ending-route-map');
  art.innerHTML='<svg viewBox="0 0 612 270" role="img" aria-label="'+escapeHtml(t('Recorded journey route'))+'"><rect width="612" height="270" rx="10" fill="#cbb585"/><path d="M0 45Q160 10 300 70T612 45M0 130Q160 75 300 145T612 115M0 235Q160 175 300 235T612 205" fill="none" stroke="#b49b6c" stroke-width="2"/><polyline points="'+points+'" fill="none" stroke="#a49370" stroke-width="2" stroke-dasharray="4 5"/><g stroke="#8c5425" stroke-width="4" stroke-linecap="round">'+lines+'</g>'+dots+'</svg>';
  const legend=endingEl('div',null,box,'ending-route-endpoints');
  endingEl('span',t(stops[0].name),legend);endingEl('span',t(stops.at(-1).name),legend);
  const list=endingEl('ol',null,box,'ending-route-list');
  for(const st of stops){
    const li=endingEl('li',null,list);endingEl('span',String(st.canonicalOrder).padStart(2,'0'),li,'ending-stop-number');
    const text=endingEl('div',null,li);endingEl('b',t(st.name),text);endingEl('small',endingDate(st.visit.day),text);
  }
}
async function renderEndingChoices(){
  const box=$('endChoices');box.replaceChildren();const token=++endingRenderToken;
  const records=endingReview.choices;
  endingEl('h3',t('Your crossroads'),box);
  endingEl('p',t('Review the decisions actually recorded, including their effects. A positive or negative effect is not a moral score.'),box,'story-muted');
  if(!records.length){endingEl('p',t('No story choices were recorded.'),box);return;}
  const loader=endingEl('p',t('Loading'),box,'story-muted');
  const byId=new Map(MannaStory.events.map(e=>[e.id,e]));
  const years=[...new Set(records.map(r=>byId.get(r.id)).filter(Boolean).map(e=>storyYearOf(e.day)))];
  await Promise.allSettled(years.map(y=>I18N.ensureEventsYear(y)));
  if(token!==endingRenderToken||endingTab!=='choices'||!endingReview)return;
  loader.remove();
  for(const r of records){
    const ev=byId.get(r.id);if(!ev)continue;
    const row=endingEl('details',null,box,'ending-choice');
    const title=storyText(ev.id,'title'),label=title.startsWith('story.')?ev.passages.join(' · '):title;
    endingEl('summary',endingDate(r.day)+' · '+label,row);
    if(r.choiceId){
      const choice=storyText(ev.id,r.choiceId);
      endingEl('p',t('story.decision')+': '+(choice.startsWith('story.')?r.choiceId:choice),row);
      storyChoiceExplanation(row,ev,r);storyEffects(row,r);
    }else endingEl('p',t(r.source==='legacy'?'story.legacy':'story.recap'),row,'story-muted');
  }
}
function renderEndingResults(){
  const box=$('endResultsContent');box.replaceChildren();
  const data=endingReview,tally=MannaJourneyReview.totals(data.ledger);
  const stats=endingEl('div',null,box,'ending-metric-grid');
  endingMetric(stats,'Souls',endingNumber(data.population));endingMetric(stats,'Flocks',endingNumber(data.flocks));
  endingMetric(stats,'Faith',endingNumber(data.faith)+'%');endingMetric(stats,'Renown',endingNumber(data.score));
  const condition=data.final?.weekly?.tracks;
  if(condition){const bars=endingEl('div',null,box,'ending-condition');for(const [key,label] of Object.entries({health:'Health',food:'Food',water:'Water',faith:'Faith',order:'Order'})){
    const value=Math.min(100,Math.max(0,Number(condition[key])||0));const row=endingEl('div',null,bars);endingEl('span',t(label),row);const progress=endingEl('progress',null,row);progress.max=100;progress.value=value;progress.setAttribute('aria-label',t(label));endingEl('b',Math.round(value)+'%',row);
  }}
  endingEl('p',t('Campaign totals recorded from {date}. Earlier activity is not invented for older saves.',{date:endingDate(data.ledger.startDay)}),box,'story-muted');
  for(const [heading,metrics,tone] of [
    ['Successes',[['Days fully provided for','daysFed'],['Defenses won','defenseWins'],['Battles won','battlesWon'],['Fair rulings','gateGood']],'good'],
    ['Setbacks',[['Days with shortages','daysShort'],['Defenses lost','defenseLosses'],['Battles lost','battlesLost'],['Poor rulings','gatePoor'],['Flocks lost','flocksLost'],['Tribal rebellions','tribeRebellions']],'bad']]){
    endingEl('h3',t(heading),box);const grid=endingEl('div',null,box,'ending-metric-grid');
    for(const [label,key] of metrics)endingMetric(grid,label,endingNumber(tally[key]),tone);
  }
  const byYear=new Map();
  for(const month of data.ledger.months){const year=Math.floor((month.month-1)/12)+1;const row=byYear.get(year)||{fed:0,short:0};row.fed+=month.daysFed;row.short+=month.daysShort;byYear.set(year,row);}
  if(byYear.size){endingEl('h3',t('Care for the camp over the years'),box);const grid=endingEl('div',null,box,'ending-years');for(const [year,row] of byYear){const n=row.fed+row.short;const card=endingEl('div',null,grid);endingEl('small',t('Year {n}',{n:year}),card);const p=endingEl('progress',null,card);p.max=Math.max(1,n);p.value=row.fed;endingEl('b',n?Math.round(row.fed/n*100)+'%':'—',card);}}
  const download=endingEl('button',t('Download journey record'),box,'ghost');download.type='button';download.onclick=()=>{const blob=new Blob([JSON.stringify(endingReview,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='manna-journey-review.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
}
function renderEndingReview(tab){
  if(!endingReview)return;
  endingTab=(!endingReview.win&&tab==='epilogue')?'results':tab;endingRenderToken++;
  $('endStats').textContent=endingDate(endingReview.day)+' · '+t('{n} of 42 stations reached',{n:endingReview.visits.length});
  for(const id of ['epilogue','route','choices','results']){
    const b=$('endTab-'+id),p=$(id==='epilogue'?'endEpilogue':id==='route'?'endRoute':id==='choices'?'endChoices':'endResults');
    b.hidden=id==='epilogue'&&!endingReview.win;b.setAttribute('aria-selected',String(id===endingTab));b.tabIndex=id===endingTab?0:-1;p.hidden=id!==endingTab;
  }
  if(endingTab==='epilogue')renderEndingScene();
  else if(endingTab==='route')renderEndingRoute();
  else if(endingTab==='choices')void renderEndingChoices();
  else renderEndingResults();
  $('endOverlay').querySelector('.panel-body').scrollTop=0;
}
function openArchivedEndingReview(){
  const data=readEndingReview();if(!data||state.mode!=='menu')return;
  endingReview=data;endingReviewArchived=true;endingScene=0;state.mode='end';
  $('endKicker').textContent=data.win?t('story.finalReference'):t('The wilderness');
  $('endTitle').textContent=data.win?t('story.promisedLand'):t('The journey ends');
  $('endReason').textContent=t(data.reason);
  $('endStats').innerHTML='';
  renderJourneyFailure(data.win,data.detail||{},data.final);
  $('endRestart').hidden=!!readSave();$('endArchiveNote').hidden=true;
  $('menuOverlay').classList.remove('open');$('endOverlay').classList.add('open');
  renderEndingReview(data.win?'epilogue':'results');
}
function returnFromEndingReview(){
  $('endOverlay').classList.remove('open');
  endingReview=null;endingRenderToken++;state.mode='menu';
  const found=readSave(),begin=$('menuBegin'),cont=$('menuContinue');begin.hidden=!!found;cont.hidden=!found;begin.classList.toggle('primary',!found);begin.classList.toggle('ghost',!!found);cont.classList.toggle('primary',!!found);cont.classList.toggle('ghost',!found);if(found)cont.textContent=t('Continue Year {n}',{n:yearOfMonth(found.data.day)});
  document.body.classList.add('menu-open');$('menuOverlay').classList.add('open');refreshEndingReviewMenu();
}
if(typeof document!=='undefined'){
  $('menuReviewJourney').addEventListener('click',openArchivedEndingReview);
  $('endReviewMenu').addEventListener('click',returnFromEndingReview);
  $('endReviewTabs').addEventListener('click',e=>{const b=e.target.closest('[data-ending-tab]');if(b&&!b.hidden)renderEndingReview(b.dataset.endingTab);});
  $('endReviewTabs').addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    const tabs=[...$('endReviewTabs').querySelectorAll('[data-ending-tab]')].filter(b=>!b.hidden),n=tabs.indexOf(document.activeElement);if(n<0)return;
    e.preventDefault();const rtl=document.documentElement.dir==='rtl',dir=(e.key==='ArrowRight'?1:-1)*(rtl?-1:1);
    const target=e.key==='Home'?tabs[0]:e.key==='End'?tabs.at(-1):tabs[(n+dir+tabs.length)%tabs.length];renderEndingReview(target.dataset.endingTab);target.focus();
  });
  I18N.onChange(()=>{if(state.mode==='end'&&endingReview)renderEndingReview(endingTab);});
  refreshEndingReviewMenu();
}
