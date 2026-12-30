function eatIssue(){
  if(state.manna<2)return foodSentence(
    state.trial?'Not enough manna in the basket. Gather more first.':'Not enough manna in the basket. Assign manna crews at morning muster.',
    'Eating needs 2 provisions. Assign provisions crews at morning muster.');
  if(Math.round(state.hunger)>=100&&Math.round(state.health)>=100)return t('Moses is already well fed and healthy.');
  return '';
}
function drinkIssue(){
  if(state.waterskin<=0)return t(state.trial?'The waterskin is empty. Approach a spring to refill it.':'Waterskin empty. It refills at dusk when the camp has enough water.');
  if(Math.round(state.hydration)>=100&&Math.round(state.health)>=100)return t('Moses is already fully hydrated and healthy.');
  return '';
}
function survivalActionResult(ok,message){
  if(message)say(message);
  return {ok,message};
}
function eat(){
  if (state.mode !== 'playing' || (typeof campPlanningPaused==='function'&&campPlanningPaused())) return {ok:false,message:''};
  const issue=eatIssue();if(issue)return survivalActionResult(false,issue);
  const before=Math.round(state.hunger),healthBefore=Math.round(state.health);
  state.manna -= 2;
  state.hunger = clamp(state.hunger + 38, 0, 100);
  state.health = clamp(state.health + 6, 0, 100);
  state.faith = clamp(state.faith + 1, 0, 100);
  const result=survivalActionResult(true,foodSentence(
    'Ate 2 manna · Hunger {before} → {after} · Health {healthBefore} → {healthAfter}.',
    'Ate 2 provisions · Hunger {before} → {after} · Health {healthBefore} → {healthAfter}.',
    {before,after:Math.round(state.hunger),healthBefore,healthAfter:Math.round(state.health)}));
  playSfx('pickup', 0.3);
  updateHud(true);
  return result;
}

function drink(){
  if (state.mode !== 'playing' || (typeof campPlanningPaused==='function'&&campPlanningPaused())) return {ok:false,message:''};
  const issue=drinkIssue();if(issue)return survivalActionResult(false,issue);
  const before=Math.round(state.hydration),healthBefore=Math.round(state.health);
  state.waterskin--;
  state.hydration = clamp(state.hydration + 40, 0, 100);
  state.health = clamp(state.health + 2, 0, 100);
  const result=survivalActionResult(true,t('Drank water · Hydration {before} → {after} · Waterskin {left}/3.',
    {before,after:Math.round(state.hydration),left:state.waterskin}));
  playSfx('water', 0.3);
  updateHud(true);
  return result;
}

function interact(){
  if (state.mode !== 'playing' || (typeof campPlanningPaused==='function'&&campPlanningPaused())) return;
  const it = state.interaction;
  if (it?.type === 'raider'){ openRaidDefense(it.raider); return; }
  if (it?.type === 'wood'){ gatherWood(it.node); return; }
  if (it?.type === 'rock'){ gatherStone(it.node); return; }
  if (it?.type === 'foe'){ openBattle(it.foe); return; }
  if (it?.type === 'citizen'){ counselCitizen(it.citizen); return; }
  if (it?.type === 'market'){ openMarket(); return; }
  if (it?.type === 'fire'){
    state.warmth = clamp(state.warmth + 45, 0, 100);
    state.stamina = clamp(state.stamina + 22, 0, 100);
    if (state.sick > 0 && Math.random() < 0.5){
      healSickCitizens(1);
      say(t('You warm yourself at the fire. One of the sick recovers a little.'));
    } else {
      say(t('You warm yourself at the fire. Strength returns.'));
    }
    burst(state.player.x, state.player.y, '#ffb257', 9);
    playSfx('day', 0.18);
    updateHud(true);
    return;
  }
  if (it?.type === 'water'){
    if (!state.trial){ say(t('Assign water crews at muster.')); return; }
    state.waterskin = 3;
    state.campWater = clamp(state.campWater + 25, 0, 100);
    if (state.monthTracking) state.monthTracking.waterDrawn += 25;
    if (state.dayTracking) state.dayTracking.water += 25;
    state.hydration = clamp(state.hydration + 12, 0, 100);
    say(t('You fill the waterskin and carry water back for the camp.'));
    burst(state.player.x, state.player.y, '#7fc4e8', 10);
    playSfx('water', 0.4);
    updateHud(true);
    return;
  }
  say(t('Nothing to draw from here. Look for the blue springs.'));
}


function setSpeed(speed){
  state.speed = [1,2,4,8].includes(Number(speed)) ? Number(speed) : 1;
  const control=$('setGamePace');if(control)control.value=String(state.speed);
}

/* ---------------------------- interactions --------------------------- */

/* The station map reveals only the recorded route and the stop being read.
   Each location's authored terrain remains in the individual scene JSONs. */
function stationRouteRows(st){
  if(!st?.canonicalOrder || state.trial)return [];
  const geo=window.MannaJourneyGeography;
  if(!geo)return [];
  const mode=geo.normalize(typeof mapRouteMode==='undefined'?'midian':mapRouteMode);
  return geo.itinerary(mode).filter(row=>row.atlasOrder<=st.canonicalOrder).flatMap(row=>{
    const index=STATIONS.findIndex(s=>s.canonicalOrder===row.atlasOrder);
    if(index<0)return [];
    const reached=state.visited.has(index)||Number(state.stationVisits?.[STATIONS[index].id]?.d)>0;
    const current=row.atlasOrder===st.canonicalOrder;
    return reached||current?[{...row,name:STATIONS[index].name,reached,next:current,historical:row.atlasOrder<=4,tracked:true,current}]:[];
  });
}
function drawStationRoute(st){
  const figure=$('stationRoute'),canvas=$('stationRouteMap'),list=$('stationRouteStops');
  if(!figure||!canvas||!list)return;
  const rows=stationRouteRows(st);
  figure.hidden=!rows.length;
  if(!rows.length)return;
  const width=Math.max(235,Math.round(canvas.getBoundingClientRect().width||640));
  canvas.width=width;canvas.height=Math.round(width*.60);
  renderJourneyMap(canvas,0,st.canonicalOrder-1,{rows,station:true});
  list.replaceChildren();
  const show=rows.length>4?rows.slice(-3):rows;
  if(rows.length>4){
    const earlier=document.createElement('li');earlier.className='station-route-earlier';
    earlier.textContent=t('{n} earlier stops',{n:rows.length-3});list.append(earlier);
  }
  for(const row of show){
    const li=document.createElement('li'),pin=document.createElement('bdi'),name=document.createElement('span');
    pin.textContent=row.atlasOrder;name.textContent=t(row.name);
    li.append(pin,name);if(row.current)li.setAttribute('aria-current','step');list.append(li);
  }
  canvas.setAttribute('aria-label',t('Journey so far')+': '+rows.map(r=>r.atlasOrder+' '+t(r.name)).join(' · '));
}
if(typeof window!=='undefined'&&typeof window.addEventListener==='function'){
  window.addEventListener('resize',()=>{if(state.mode==='station'&&state.focusStation)drawStationRoute(state.focusStation)});
}
const PROLOGUE_CONTEXT={
  rameses:'After years of slavery, Pharaoh finally lets the people go.',
  succoth:'They bring their flocks and herds and bake unleavened bread because they have left in haste.',
  etham:'The Lord guides them with a pillar of cloud by day and a pillar of fire by night.',
  pihahirot:'The Lord opens a way through the sea. Israel crosses on dry ground. Your wilderness journey begins on the far shore.'
};
function openCampaignPrologue(){
  if(state.mode!=='playing'||state.trial)return false;
  const st=campaignPrologueNext();
  if(!st)return false;
  state.stationIndex=STATIONS.indexOf(st);state.focusStation=st;state.mode='station';
  $('stationKicker').textContent=t('Prologue')+' · '+st.canonicalOrder+'/42 · '+t(st.scripture);
  $('stationTitle').textContent=t(st.name);
  $('stationText').textContent=st.id==='rameses'?t(PROLOGUE_CONTEXT[st.id])+' '+t(st.text):t(st.text)+' '+t(PROLOGUE_CONTEXT[st.id]);
  $('stationInstruction').hidden=true;
  $('stationTrial').textContent='';
  $('stationBlessing').textContent='';
  const badge=$('stationTaskComplete');if(badge)badge.hidden=true;
  $('stationOverlay').classList.add('open');
  drawStationRoute(st);
  updateHud(true);return true;
}
function closeCampaignPrologue(st){
  const index=STATIONS.indexOf(st);
  if(index<0||!st?.prologue)return false;
  state.visited.add(index);
  state.stationVisits ||= {};
  state.stationVisits[st.id] ||= {d:state.day};
  if(!state.routeLog.includes(st.id))state.routeLog.push(st.id);
  state.focusStation=null;state.mode='playing';
  const figure=$('stationRoute');if(figure)figure.hidden=true;
  syncJourneyStation();saveGame();
  if(openCampaignPrologue())return true;
  showQuest(currentStation());updateHud(true);
  if(state.day===1&&!state.tutorialDone){beginTutorial();saveGame();}
  return true;
}
/* A date-based halt may unlock at dawn without a separate narrative event. */
function leadCampaignTargetIfReady(){
  if(state.trial||state.mode!=='playing')return false;
  const target=currentStation();
  if(!target||target.prologue||state.lastLedStation===target.id)return false;
  // Retry on a later dawn when a distant stop permits only a staged march.
  if(leadToStation(target)){state.lastLedStation=target.id;return true;}
  return false;
}

function openStation(){
  const s = currentStation();
  if (!s || !canEnterStation()) return;
  if(!state.trial&&s.prologue){openCampaignPrologue();return;}
  const stationPreview=$('stationRoute');if(stationPreview)stationPreview.hidden=true;
  const instruction=$('stationInstruction');if(instruction)instruction.hidden=false;
  state.mode = 'station';
  state.focusStation = s;
  state.visited.add(state.stationIndex);
  if (!state.routeLog.includes(s.id)) state.routeLog.push(s.id);
  // Remember when each halt was reached, so the journey chart can retell it.
  state.stationVisits = state.stationVisits || {};
  if (!state.stationVisits[s.id]) state.stationVisits[s.id] = { d: state.day };
  if(!state.trial&&s.canonicalOrder){
    const halt=typeof window!=='undefined'&&window.MANNA_ROUTE?.halts?.find(h=>h.id===s.id);
    if(halt&&dist(CAMP,s)<=25)recordCampHaltVisit(halt);
  }
  const completeBadge=$('stationTaskComplete');
  if(completeBadge)completeBadge.hidden=true;
  const narrative=state.trial&&s.standalone?s.standalone:s;
  $('stationKicker').textContent = t(narrative.scripture);
  $('stationTitle').textContent = t(narrative.title);
  $('stationText').textContent = t(narrative.text);
  $('stationTrial').textContent = t(s.trial);
  const bits = [];
  const b = s.blessing || {};
  if (b.health){ state.health = clamp(state.health + b.health, 0, 100); bits.push(t('Wellbeing +') + b.health); }
  if (b.hydration){ state.hydration = 100; bits.push(t('Water restored')); }
  if (b.campWater){ state.campWater = clamp(state.campWater + b.campWater, 0, 100); bits.push(t('Camp water +') + b.campWater); }
  if (b.warmth){ state.warmth = clamp(state.warmth + b.warmth, 0, 100); bits.push(t('Warmth +') + b.warmth); }
  if (b.faith){ state.faith = clamp(state.faith + b.faith, 0, 100); bits.push(t('Faith +') + b.faith); }
  if (b.manna){ state.manna += b.manna; bits.push(foodLabel()+' +' + b.manna); }
  state.score += 100;
  $('stationBlessing').textContent = bits.length ? t('Blessing: {list}', { list: bits.join(' · ') }) : '';
  $('stationOverlay').classList.add('open');
  if(typeof drawStationRoute==='function')drawStationRoute(s);
  journeyStationCompleted(s);
  playSfx('coins', 0.3);
  revealAround(s.x, s.y, 6);
  updateHud(true);
}

function advanceStation(){
  state.pendingStationDeparture = null;
  state.focusStation = null;
  state.mode = 'playing';
  syncWorldExtent();
  // The next campaign landmark is chronological and may still be locked.
  const nextIdx = pickNextStation(CAMP);
  if (nextIdx < 0){
    state.stationIndex = STATIONS.length;
    say(t('story.allStations'));
    saveGame(); updateHud(true);
    return;
  }
  state.stationIndex = nextIdx;
  if(openCampaignPrologue())return;
  const next = currentStation();
  if (!next){
    showQuest(null);
    saveGame(); updateHud(true); return;
  }
  if(state.trial)leadToStation(next);else leadCampaignTargetIfReady();
  saveGame(); updateHud(true);
}

function leadToStation(next){
  // Decamp: the pillar leads to new ground near the next station. The
  // tabernacle and the tents travel and are re-pitched free; sentry posts
  // and watchtowers go into the store and must be built out again.
  // Shift the existing streamed window towards the authored absolute anchor
  // when both camp and target can fit. Entity coordinates are translated by
  // recenterWindow; old saves and repair sites stay in the same world places.
  if(!state.trial&&(next.x<16||next.y<16||next.x>N-17||next.y>N-17)){
    recenterWindow({gx:Math.floor(next.ax/GSIZE),gz:Math.floor(next.ay/GSIZE)});
  }
  const site = findCampSiteNear(next);
  if (site && migrateCamp(site)){
    say(t(sanctuaryReady() ? 'Israel breaks camp and follows the pillar to {name}. The tabernacle and the tents are re-pitched; set out the watchtowers and sentry posts again.' : 'Israel breaks camp and follows the pillar to {name}. The tents are re-pitched; set out the watchtowers and sentry posts again.', { name: t(next.name) }));
    playSfx('day', 0.3);
    revealAround(Math.floor(next.x), Math.floor(next.y), 7);
    markGridsSeen();
    showQuest(next);return true;
  }
  // If the full pitch is beyond the current window, make a safe camp march
  // inside it. At the following dawn the next window/pitch is attempted.
  if(!state.trial && dist(CAMP,next)>25){
    const d=dist(CAMP,next),dx=(next.x-CAMP.x)/d,dy=(next.y-CAMP.y)/d;
    let march=null;
    for(const steps of [15,12,9,6]){
      if(march)break;
      for(const lateral of [0,2,-2,4,-4]){
        const x=CAMP.x+dx*steps-dy*lateral,y=CAMP.y+dy*steps+dx*lateral;
        if(x>6&&y>6&&x<N-7&&y<N-7&&!blocked(x,y)&&placementGroundSafe(x,y,.8)){march={x,y};break;}
      }
    }
    if(march&&migrateCamp(march)){
      say(t('Israel marches a day toward {name}.',{name:t(next.name)}));showQuest(next);return false;
    }
  }
  say(t('The pillar moves on to {name}. Follow the cloud.', { name: t(next.name) }));
  showQuest(next);
  // The player may still walk to a landmark in reach of its nearby camp.
  return dist(CAMP,next)<=25;
}

function closeStation(){
  $('stationOverlay').classList.remove('open');
  const s = state.focusStation || currentStation();
  if(!state.trial&&s?.prologue){closeCampaignPrologue(s);return;}
  state.mode = 'playing';
  onStationLeft(s);
  advanceStation();
}

/* Map travel may offer a nearby placement for encounters already unlocked;
   arrival alone cannot reveal a foe before the canonical story day. */
function onStationLeft(s){
  if (!s) return;
  syncNamedEncounterCamps(s);
  updateHud(true);
}

function openMarket(){
  state.mode = 'market';
  updateMarket();
  $('marketOverlay').classList.add('open');
}
function updateMarket(){
  $('marketInfo').textContent = foodSentence('Manna in basket: {m} · Silver: {s} · Faith: {f}%','Provisions in basket: {m} · Silver: {s} · Faith: {f}%', { m: state.manna, s: state.silver, f: Math.round(state.faith) });
  $('mSell').disabled = state.manna < 5;
  const sellLabel=$('mSell').querySelector('span[data-i18n]'); if(sellLabel){sellLabel.dataset.i18n=mannaEnabled()?'Sell 5 manna':'Sell 5 provisions';sellLabel.textContent=t(sellLabel.dataset.i18n);}
  $('mWater').disabled = state.silver < 8;
  $('mTithe').disabled = state.silver < 10 || state.faith >= 100;
  $('sellPrice').textContent = t('(+{n} silver)', { n: 5*2 });
}
function closeMarket(){
  $('marketOverlay').classList.remove('open');
  state.mode = 'playing';
  updateHud(true);
}

function openPause(){
  if (state.mode === 'playing'){
    state.mode = 'paused';
    saveGame();
    $('pauseOverlay').classList.add('open');
  } else if (state.mode === 'paused'){
    if($('restartOverlay')?.classList.contains('open')){cancelRestartConfirmation();return;}
    closePause();
  }
}
function closePause(){
  $('pauseOverlay').classList.remove('open');
  if (state.mode === 'paused') state.mode = 'playing';
}

function openAbout(view='journey'){
  if (state.mode !== 'playing') return;
  state.mode = 'about';
  if(view==='journey'){
    renderJourneyMap();
    renderJourneyStations();
    renderJourneyTasks();
    selectAboutTab('journey');
  }else{
    renderTribeStats();
    selectAboutTab('all');
  }
  $('aboutOverlay').classList.add('open');
}

/* Reveal the historical itinerary in chronological groups. Unknown dates
   in Numbers 33 are not invented: the unnamed-year wilderness stops appear
   together when the narrative returns to Kadesh in the final year. This
   is a map disclosure limit only, not credit for actual game visits. */
function journeyAtlasLimit(snapshot=state){
  if(snapshot.trial)return 42;
  let limit=0;
  const canonical=JOURNEY_STATION_EVENTS.filter(pair=>pair[0]!=='shore');
  for(const [i,[id]] of canonical.entries()){
    if(snapshot.day<stationUnlockDay({id,canonicalOrder:i+1}))break;
    limit=i+1;
  }
  return limit;
}
function journeyAtlasRows(){
  const geo=window.MannaJourneyGeography;
  const mode=geo.normalize(typeof mapRouteMode==='undefined'?'midian':mapRouteMode);
  const next=typeof currentStation==='function'?currentStation():null;
  const halts=window.MANNA_ROUTE?.halts||[];
  return geo.itinerary(mode).slice(0,journeyAtlasLimit()).map(row=>{
    const matches=halts.filter(h=>geo.station(h.id,mode)?.atlasOrder===row.atlasOrder);
    const i=STATIONS.findIndex(st=>st.canonicalOrder===row.atlasOrder || (state.trial&&geo.station(st.id,mode)?.atlasOrder===row.atlasOrder));
    const historical=!state.trial&&row.atlasOrder<=4;
    const reached=i>=0&&(state.visited.has(i)||Number(state.stationVisits?.[STATIONS[i].id]?.d)>0);
    const historyId=historical?['rameses','succoth','etham','pihahirot'][row.atlasOrder-1]:null;
    return {...row,stationIndex:i,halt:matches[0]||null,reached,historical,historyId,
      next:!reached&&i>=0&&STATIONS[i]===next,tracked:i>=0};
  });
}
function journeyAtlasStatus(row){
  return row.reached?'Visited':row.next?'Next stop':row.historical?'Prologue':row.tracked?'In the story':'Itinerary only';
}
const JOURNEY_ATLAS_BOUNDS={west:29.7,east:37.15,north:32.85,south:26.5,aspect:.87};
const JOURNEY_ATLAS_MAX_ZOOM=8;
let journeyAtlasView={zoom:1,x:.5,y:.5};
function journeyAtlasProjection(w,h,u,bounds=JOURNEY_ATLAS_BOUNDS,view={zoom:1,x:.5,y:.5}){
  const {west,east,north,south,aspect}=bounds;
  const A=Math.min((w-36*u)/((east-west)*aspect),(h-46*u)/(north-south))*view.zoom;
  const ox=(w-(east-west)*aspect*A)/2+(.5-view.x)*w*view.zoom,oy=(h-(north-south)*A)/2+(.5-view.y)*h*view.zoom;
  return (lat,lon)=>({x:ox+(lon-west)*aspect*A,y:oy+(north-lat)*A});
}
function journeyCameraAt(lat,lon,zoom,w,h){
  const u=Math.min(w/600,h/480),p=journeyAtlasProjection(w,h,u)(lat,lon),edge=.5/zoom;
  return {zoom,x:Math.max(edge,Math.min(1-edge,p.x/w)),y:Math.max(edge,Math.min(1-edge,p.y/h))};
}
function renderJourneyMap(c = $('aboutMapCanvas'), inset = 0, selected = null, options = null){
  if(!c) return [];
  const rows=options?.rows||journeyAtlasRows(), mg=c.getContext('2d');
  if(!options?.station&&c.id!=='mapCanvas'&&c.width<1200){c.width=1280;c.height=780;}
  const w=c.width,h=c.height, u=options?.station&&rows.length<=4?Math.max(.78,Math.min(w/600,h/480)):Math.min(w/600,h/480);
  const view=c.id==='mapCanvas'?journeyAtlasView:{zoom:1,x:.5,y:.5};
  mg.setTransform(1,0,0,1,0,0);
  // The reference chart uses Natural Earth physical geography, not the
  // synthetic playable terrain. Modern shorelines are illustrative, not a
  // claim to reconstruct the Bronze Age shoreline or locate biblical halts.
  let {west,east,north,south,aspect}=JOURNEY_ATLAS_BOUNDS;
  if(options?.station&&rows.length<=4){west=Math.min(30,...rows.map(r=>r.lon-.55));east=Math.max(33,...rows.map(r=>r.lon+.85));north=Math.max(31.8,...rows.map(r=>r.lat+.6));south=Math.min(29.5,...rows.map(r=>r.lat-.65));}
  const pt=journeyAtlasProjection(w,h,u,{west,east,north,south,aspect},view);
  const poly=(points,fill,stroke,width=1)=>{
    mg.beginPath();points.forEach(([lat,lon],i)=>{const p=pt(lat,lon);i?mg.lineTo(p.x,p.y):mg.moveTo(p.x,p.y);});
    if(fill){mg.closePath();mg.fillStyle=fill;mg.fill();}
    if(stroke){mg.strokeStyle=stroke;mg.lineWidth=width*u;mg.lineJoin='round';mg.lineCap='round';mg.stroke();}
  };
  mg.fillStyle='#e6d3af';mg.fillRect(0,0,w,h);
  // Borderless geographic extract, bundled locally for offline play.
  const base=window.MannaJourneyGeography.basemap;
  mg.fillStyle='#c3d4cf';mg.fillRect(0,0,w,h);
  for(const ring of base.land)poly(ring,'#ead9b8','#a08a6c',.95);
  for(const ring of base.lakes)poly(ring,'#b9d0cd','#839b8e',.9);
  for(const line of base.rivers)poly(line,null,'#789e98',1.8);
  // Nile Delta distributaries are a schematic annotation, not ancient
  // surveyed waterways. Do not draw the modern canal or Lake Nasser.
  poly([[30.1,31.24],[30.47,31.03],[30.83,30.86],[31.13,30.54],[31.44,30.36]],null,'#789e98',1.5);
  poly([[30.1,31.24],[30.5,31.39],[30.82,31.43],[31.13,31.62],[31.43,31.81]],null,'#789e98',1.5);
  const label=(lat,lon,key,size=12,color='#765e45',italic=false)=>{
    const p=pt(lat,lon);mg.font=(italic?'italic ':'')+'600 '+size*u+'px Georgia, "Manna Hebrew", "Manna Arabic", serif';
    const text=t(key),half=mg.measureText(text).width/2;
    if(p.x-half<6*u||p.x+half>w-6*u||p.y<size*u/2||p.y>h-size*u/2)return;
    mg.textAlign='center';mg.textBaseline='middle';mg.strokeStyle='rgba(244,232,205,.70)';mg.lineWidth=2.4*u;mg.lineJoin='round';mg.strokeText(text,p.x,p.y);mg.fillStyle=color;mg.fillText(text,p.x,p.y);
  };
  // Muted mountain symbols and desert/oasis washes echo the example atlas.
  const ranges=[[28.5,33.92],[28.87,34.08],[29.23,33.75],[28.45,35.6],[28.88,35.69],[29.28,35.52],[30.06,35.65],[30.4,35.75],[31.1,35.86],[31.9,35.92]];
  for(const [lat,lon] of ranges){
    const p=pt(lat,lon),r=12*u;
    mg.fillStyle='#c7ac8a';mg.beginPath();mg.moveTo(p.x-r,p.y+r*.45);mg.lineTo(p.x,p.y-r);mg.lineTo(p.x+r,p.y+r*.45);mg.closePath();mg.fill();
    mg.fillStyle='#a48769';mg.beginPath();mg.moveTo(p.x,p.y-r);mg.lineTo(p.x+r,p.y+r*.45);mg.lineTo(p.x,p.y+r*.45);mg.closePath();mg.fill();
  }
  for(let i=0;i<16;i++){
    const p=pt(30.65+(isoHash(i,55)-.5)*.75,31.37+(isoHash(i,23)-.5)*1.1);
    mg.fillStyle='rgba(92,128,81,.32)';mg.beginPath();mg.arc(p.x,p.y,(3+isoHash(i,18)*5)*u,0,Math.PI*2);mg.fill();
  }
  label(32.05,32.05,'Mediterranean Sea',14,'#426c68',true);
  label(28.65,31.10,'Egypt',19,'#765e45');label(29.1,33.3,'Sinai Peninsula',12);
  label(30.95,31.14,'Nile Delta',11,'#527d77',true);label(29.45,30.6,'Nile',11,'#527d77',true);
  label(28.6,32.65,'Gulf of Suez',10,'#426c68',true);label(28.0,34.79,'Gulf of Aqaba',10,'#426c68',true);
  label(27.29,34.52,'Red Sea',18,'#426c68',true);
  // At closer scales use local water labels and subtle schematic field
  // marks near the Delta, not invented ancient city or coast coordinates.
  if(view.zoom>=2){
    label(29.06,32.58,'Gulf of Suez',12,'#426c68',true);
    label(28.65,34.58,'Gulf of Aqaba',12,'#426c68',true);
    for(let i=0;i<14;i++){
      const p=pt(30.54+isoHash(i,56)*.52,30.86+isoHash(i,78)*.66);
      const a=(3+isoHash(i,27)*3)*u;
      mg.fillStyle='rgba(112,142,82,.22)';mg.fillRect(p.x-a,p.y-a/2,a*2,a);
      mg.strokeStyle='rgba(92,120,74,.28)';mg.lineWidth=.6*u;
      for(let j=-1;j<=1;j++){mg.beginPath();mg.moveTo(p.x-a,p.y+j*a/3);mg.lineTo(p.x+a,p.y+j*a/3);mg.stroke();}
    }
  }
  label(32.5,34.75,'Canaan',15);label(31.25,36.32,'Moab',12);label(28.12,36.3,'Midian',14);
  label(30.05,36.28,'Edom',12);label(30.9,33.48,'Wilderness of Shur',10);label(29.91,33.12,'Wilderness of Paran',11);
  // Fine warm paper and subdued relief, without obscuring route ink.
  const glow=mg.createRadialGradient(w*.48,h*.42,0,w*.48,h*.42,Math.max(w,h)*.72);
  glow.addColorStop(0,'rgba(255,247,220,.2)');glow.addColorStop(1,'rgba(106,77,46,.12)');
  mg.fillStyle=glow;mg.fillRect(0,0,w,h);
  for(let j=0;j<550;j++){mg.fillStyle=j%3?'rgba(86,63,32,.035)':'rgba(255,255,235,.12)';mg.fillRect(isoHash(j,99)*w,isoHash(j,101)*h,1.15*u,1.15*u);}
  const mode=window.MannaJourneyGeography.normalize(typeof mapRouteMode==='undefined'?'midian':mapRouteMode);
  const color=mode==='midian'?'#17655c':'#ad492b';
  // The selected reference route includes the example's approximate Midian
  // approach waypoints, but does not claim Israel actually travelled them.
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i],historical=a.historical&&b.historical&&a.reached&&b.reached,completed=a.reached&&b.reached;
    const coords=[[a.lat,a.lon],...(mode==='midian'&&b.atlasOrder===4?[[30.18,33.10],[29.62,33.85],[29.18,34.48]]:[]),[b.lat,b.lon]];
    mg.setLineDash([]);poly(coords,null,'rgba(250,240,214,.85)',5);
    mg.setLineDash(historical||completed?[]:[5*u,4*u]);poly(coords,null,historical?'#68617f':completed?color:mode==='midian'?'#4a8478':'#b77956',historical||completed?3:2.1);
  }
  mg.setLineDash([]);
  // The Dead Sea, Jordan and proposed Sinai site stay legible among
  // numbered route markers. Leader lines tie the labels to their features.
  poly([[31.48,34.93],[31.48,35.44]],null,'#638781',.85);
  label(31.48,34.75,'Dead Sea',12,'#426c68',true);
  poly([[32.08,35.88],[32.08,35.55]],null,'#638781',.85);
  label(32.08,36.04,'Jordan River',10,'#426c68',true);
  const sinai=rows.find(r=>r.atlasOrder===12);
  if(sinai){
    const loc=mode==='traditional'?[28.08,33.9]:[27.79,35.94];
    poly([[sinai.lat,sinai.lon],loc],null,'#8b6747',.85);
    label(loc[0],loc[1],'Mount Sinai',13,'#71472d');
    label(loc[0]-.15,loc[1],mode==='traditional'?'Traditional Sinai':'Saudi / Midian',9,'#805f42',true);
  }
  // Number every station. In dense areas offset pins slightly and attach
  // fine leaders to their real reference points, so adjacent stops stay clickable.
  const pins=[], r=10*u;
  // The zoom toolbar is a fixed-size DOM overlay; reserve its actual
  // rectangle at every pixel ratio so no selectable pin ends up beneath it.
  const tools=c.id==='mapCanvas'&&typeof document!=='undefined'?document.getElementById('mapZoomTools'):null;
  const cr=c.getBoundingClientRect?.(),tr=tools?.getBoundingClientRect();
  const reserved=cr?.width&&tr?.width?{x:(tr.left-cr.left)*w/cr.width,y:(tr.top-cr.top)*h/cr.height,w:tr.width*w/cr.width,h:tr.height*h/cr.height}:null;
  const hitsTools=(x,y,rr)=>reserved&&x+rr>reserved.x&&x-rr<reserved.x+reserved.w&&y+rr>reserved.y&&y-rr<reserved.y+reserved.h;
  for(const row of rows){
    const origin=pt(row.lat,row.lon);
    if(view.zoom>1&&(origin.x<r||origin.x>w-r||origin.y<r||origin.y>h-r))continue;
    let p=origin;
    const free=q=>q.x>=r+9*u&&q.x<=w-r-9*u&&q.y>=r+9*u&&q.y<=h-r-9*u&&!hitsTools(q.x,q.y,r+2*u)&&pins.every(pin=>Math.hypot(pin.x-q.x,pin.y-q.y)>=2*r+3*u);
    if(!free(p)){
      search:for(let ring=1;ring<=12;ring++){
        const radius=ring*9*u;
        for(let k=0;k<24;k++){
          const a=k*Math.PI/12;
          const q={x:origin.x+Math.cos(a)*radius,y:origin.y+Math.sin(a)*radius};
          if(free(q)){p=q;break search;}
        }
      }
    }
    pins.push({...p,r:r+2*u,kind:'atlas',i:row.atlasOrder-1,origin,row});
  }
  for(const p of pins){
    if(Math.hypot(p.x-p.origin.x,p.y-p.origin.y)>2*u){
      mg.strokeStyle='#806b4e';mg.lineWidth=.75*u;mg.beginPath();mg.moveTo(p.origin.x,p.origin.y);mg.lineTo(p.x,p.y);mg.stroke();
    }
  }
  for(const p of pins){
    const row=p.row,chosen=selected===p.i;
    const hot=typeof mapHotStop!=='undefined'&&c.id==='mapCanvas'&&mapHotStop?.kind==='atlas'&&mapHotStop.i===p.i;
    if(chosen||hot){mg.beginPath();mg.arc(p.x,p.y,r+5*u,0,Math.PI*2);mg.fillStyle=hot?'rgba(235,183,73,.65)':'rgba(176,125,43,.35)';mg.fill();}
    mg.save();mg.shadowColor='rgba(70,43,21,.32)';mg.shadowBlur=3*u;mg.shadowOffsetY=1.5*u;
    mg.fillStyle=options?.station&&row.current?'#d69e35':row.reached?'#17655c':row.next?'#d69e35':row.historical?'#68617f':row.tracked?'#f5e8cc':'#e1cda7';
    mg.strokeStyle=row.historical||row.reached?'#fff2d7':row.next?'#704a21':'#93764f';mg.lineWidth=1.4*u;
    mg.beginPath();mg.arc(p.x,p.y,r,0,Math.PI*2);mg.fill();mg.stroke();mg.restore();
    if(chosen||hot){mg.strokeStyle=hot?'#b67e26':'#512f18';mg.lineWidth=2*u;mg.beginPath();mg.arc(p.x,p.y,r+3*u,0,Math.PI*2);mg.stroke();}
    mg.fillStyle=options?.station&&row.current?'#4b321b':row.historical||row.reached?'#fff7dd':'#4b321b';mg.font='700 '+11*u+'px Georgia, serif';mg.textAlign='center';mg.textBaseline='middle';mg.fillText(String(row.atlasOrder),p.x,p.y+.25*u);
  }
  if(c.id==='mapCanvas'&&view.zoom>=2){
    // More information appears as the player approaches, never beyond the
    // same chronology-filtered route. Keep labels clear of markers and tools.
    const placed=[];
    mg.font='600 '+14*u+'px Georgia, "Manna Hebrew", "Manna Arabic", serif';
    mg.textAlign='center';mg.textBaseline='middle';
    for(const pin of [...pins].sort((a,b)=>(b.i===selected)-(a.i===selected))){
      const name=t(pin.row.name),tw=mg.measureText(name).width+10*u,th=20*u;
      const candidates=[[pin.x+r+5*u+tw/2,pin.y],[pin.x-r-5*u-tw/2,pin.y],[pin.x,pin.y+r+th/2+4*u],[pin.x,pin.y-r-th/2-4*u]];
      const fits=([x,y])=>{
        const b={x:x-tw/2,y:y-th/2,w:tw,h:th};
        if(b.x<12*u||b.y<8*u||b.x+b.w>w-12*u||b.y+b.h>h-12*u)return false;
        if(reserved&&b.x<reserved.x+reserved.w&&b.x+b.w>reserved.x&&b.y<reserved.y+reserved.h&&b.y+b.h>reserved.y)return false;
        if(pins.some(p=>p.x+r+2*u>b.x&&p.x-r-2*u<b.x+b.w&&p.y+r+2*u>b.y&&p.y-r-2*u<b.y+b.h))return false;
        if(placed.some(q=>q.x+q.w>b.x&&q.x<b.x+b.w&&q.y+q.h>b.y&&q.y<b.y+b.h))return false;
        return b;
      };
      for(const q of candidates){const b=fits(q);if(!b)continue;
        placed.push(b);pin.labelBounds=b;mg.fillStyle='rgba(249,236,204,.91)';mg.fillRect(b.x,b.y,b.w,b.h);
        mg.strokeStyle='#9b805e';mg.lineWidth=.65*u;mg.strokeRect(b.x,b.y,b.w,b.h);mg.fillStyle='#59422e';mg.fillText(name,q[0],q[1]);break;
      }
    }
  }
  mg.strokeStyle='rgba(90,60,30,.5)';mg.lineWidth=1.2*u;mg.strokeRect(5*u,5*u,w-10*u,h-10*u);
  mg.font='700 '+12*u+'px Georgia, "Manna Hebrew", "Manna Arabic", serif';mg.textAlign='center';mg.fillStyle='#69452d';
  mg.fillText(t('N'),w-22*u,17*u);
  if((c.getBoundingClientRect?.().width||w)>500){mg.font='600 '+8.5*u+'px Georgia, serif';mg.textAlign='right';mg.fillStyle='#694f39';mg.fillText('Natural Earth · 1:50m',w-10*u,h-11*u);}
  mg.beginPath();mg.moveTo(w-22*u,25*u);mg.lineTo(w-26*u,40*u);mg.lineTo(w-18*u,40*u);mg.closePath();mg.fill();
  return pins;
}
function renderJourneyStations(box = $('journeyStations'), interactive = false, selected = null){
  if(!box)return;
  const rows=journeyAtlasRows();
  box.innerHTML=rows.map(row=>{
    const cls=row.reached?'is-visited':row.next?'is-next':row.historical?'is-historical':'is-ahead';
    const tag=interactive?'button':'div';
    const action=interactive?` type="button" data-route-station="${row.atlasOrder-1}" aria-pressed="${selected===row.atlasOrder-1}"`:'';
    const status=row.historical&&row.reached
      ? `<span class="jm-historical-check" role="img" aria-label="${t('Historical journey completed')}" title="${t('Historical journey completed')}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 12 5 5 9-10" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`
      : `<span class="jm-status">${t(journeyAtlasStatus(row))}</span>`;
    return `<${tag} class="jm-row ${cls}"${action}><b><span class="jm-number">${row.atlasOrder}</span> ${t(row.name)}</b>${status}</${tag}>`;
  }).join('');
}

function closeAbout(){
  clearTribeAction();
  $('aboutOverlay').classList.remove('open');
  if (state.mode === 'about') state.mode = 'playing';
}
const SETTINGS_TABS = ['access','controls','audio','data','credits'];
let settingsTab = 'access';
function selectSettingsTab(id){
  if (!SETTINGS_TABS.includes(id)) id = 'access';
  const changed=settingsTab!==id;
  settingsTab = id;
  for (const t of SETTINGS_TABS){
    const btn = document.querySelector(`[data-settings-tab="${t}"]`);
    const panel = $('settingsPanel-' + t);
    if (btn) { btn.id='settingTab-'+t; btn.setAttribute('aria-controls','settingsPanel-'+t); btn.setAttribute('aria-selected',t===id?'true':'false');btn.tabIndex=t===id?0:-1; }
    if (panel) panel.setAttribute('aria-labelledby','settingTab-'+t);
    if (panel) panel.hidden = t !== id;
  }
  const caption=$('settingsTabTitle'),selected=document.querySelector(`[data-settings-tab="${id}"]`);
  if(caption&&selected){
    const key=selected.dataset.i18nAria;
    caption.dataset.i18n=key;caption.textContent=t(key);
  }
  if(changed){const body=$('settingsOverlay').querySelector('.panel-body');if(body)body.scrollTop=0;}
}
function openSettings(){
  if (state.trial) return;
  state.settingsReturn = state.mode === 'menu' ? 'menu' : 'playing';
  state.mode = 'settings';
  $('pauseOverlay').classList.remove('open');
  updateSettingsUI();
  updateStoryBackupButton();
  keymapListening = null;
  renderKeymapUI();
  selectSettingsTab(settingsTab || 'access');
  $('settingsOverlay').classList.add('open');
}
function closeSettings(){
  keymapListening = null;
  $('settingsOverlay').classList.remove('open');
  if (state.mode === 'settings') state.mode = state.settingsReturn || 'playing';
}
function openControls(){
  if (state.trial) return;
  state.controlsReturn = ['menu','paused','settings','playing','camp'].includes(state.mode) ? state.mode : 'playing';
  state.mode = 'controls';
  $('pauseOverlay').classList.remove('open');
  $('settingsOverlay').classList.remove('open');
  $('controlsOverlay').classList.add('open');
}
function closeControls(){
  $('controlsOverlay').classList.remove('open');
  if (state.mode === 'controls'){
    const back = state.controlsReturn || 'playing';
    state.mode = back;
    if (back === 'settings') $('settingsOverlay').classList.add('open');
    else if (back === 'paused') $('pauseOverlay').classList.add('open');
  }
}
function openCredits(){
  if (state.mode !== 'playing' && state.mode !== 'menu' && state.mode !== 'paused' && state.mode !== 'settings') return;
  state.creditsReturn = state.mode;
  state.mode = 'credits';
  updateMusicToggle();
  $('settingsOverlay').classList.remove('open');
  $('creditsOverlay').classList.add('open');
}
function closeCredits(){
  $('creditsOverlay').classList.remove('open');
  if (state.mode === 'credits'){
    const back = state.creditsReturn || 'playing';
    state.mode = back;
    if (back === 'settings') $('settingsOverlay').classList.add('open');
  }
}

function openMap(purpose = 'journey'){
  if (state.mode !== 'playing') return;
  if(purpose==='journey')state.tutorialMapSeen=true;
  if (purpose === 'attack' && preparePracticeRaiderCamps()) saveGame();
  if (typeof playSfx === 'function') playSfx('ui');
  // Re-opening with the same purpose keeps the reader's place; changing
  // purpose (map button -> Attack) jumps to the matching folder.
  const keepSelection = mapPurpose === purpose && mapSelection &&
    (purpose === 'journey' ? mapRegion === 'route' : mapRegion === 'wilderness');
  mapPurpose = purpose;
  state.mode = 'map';
  mapPassageInquiry = null;
  mapFoeInquiry = null;
  mapLoreOpen = null;
  $('mapOverlay').classList.add('open');
  resetMapDisclosures();
  if (!keepSelection && mapPurpose !== 'attack'){ selectMapRegion('route'); return; }
  if (!keepSelection && mapPurpose === 'attack'){
    selectMapRegion('wilderness');
    const camp = foeCamps[0];
    mapSelection = camp ? {kind:'foe', i:0, id:camp.id} : null;
    renderMapNavigation(); renderMapInfo(); drawMap();
    return;
  }
  renderMapNavigation(); renderMapInfo(); drawMap();
}
function closeMap(){
  $('mapOverlay').classList.remove('open');
  if (state.mode === 'map') state.mode = 'playing';
  updateHud(true);
}

/* Report the actual ending condition and observed evidence, rather than
   guessing which earlier choices caused a loss from final scores alone. */
const WELLBEING_LABELS = {
  campWater:'Empty camp water stores',hunger:'Personal hunger',thirst:'Personal dehydration',
  cold:'Dangerously low warmth',exhaustion:'Moving while exhausted',night:'Time outside campfire warmth at night',
  illness:'Illness in the camp',foodShort:'Insufficient food at dusk',waterShort:'Insufficient water at dusk',
  hoarding:'Spoiled hoarded manna',rebellion:'Tribal rebellion',raid:'Injury during an encounter',discipline:'Cost of camp discipline'
};
const FAILURE_TRACK_LABELS={health:'Camp health',food:'Food security',water:'Water security',faith:'Camp faith',order:'Camp order'};
function journeyFailureReport(snapshot, detail={}){
  const value=(v)=>Number.isFinite(v)?Math.round(clamp(v,0,100)):null;
  const pct=(label,v)=>[label,value(v)===null?'—':value(v)+'%'];
  const vitalRows=[pct('Health',snapshot.health),pct('Hunger',snapshot.hunger),pct('Thirst',snapshot.hydration),pct('Warmth',snapshot.warmth),pct('Energy',snapshot.stamina),pct('Faith',snapshot.faith)];
  const kind=detail.kind||'unknown';
  let why='', evidence=[], advice=[], rows=[];
  if(kind==='wellbeing'){
    why=t('Moses’s personal health reached zero. The camp may still have supplies or faith, but he can no longer continue.');
    rows=vitalRows;
    const totals={};
    for(const row of normalizeWellbeingHistory(snapshot.wellbeingHistory,snapshot.day)){
      for(const [cause,n] of Object.entries(row.losses)) totals[cause]=(totals[cause]||0)+n;
    }
    const ranked=Object.entries(totals).sort((a,b)=>b[1]-a[1]);
    if(ranked.length){
      evidence.push(t('Recorded health losses over the last seven game days, before any recovery:'));
      for(const [cause,n] of ranked)evidence.push(t('{cause}: {n} health points lost.',{cause:t(WELLBEING_LABELS[cause]),n:n<0.1?'<0.1':Number(n.toFixed(1))}));
    }else evidence.push(t('No recent health-loss record is available for this save. The final readings below show the condition at failure, not its complete cause.'));
    const causes=new Set(ranked.map(([cause])=>cause));
    if(causes.has('campWater')||causes.has('thirst')||causes.has('waterShort')||snapshot.hydration<20||snapshot.campWater<=0)advice.push(t('Assign water crews at morning muster, refill the waterskin and drink before thirst reaches zero.'));
    if(causes.has('hunger')||causes.has('foodShort')||snapshot.hunger<20)advice.push(t('Check Projected stores, reserve enough food for dusk and eat before hunger reaches zero.'));
    if(causes.has('cold')||causes.has('night')||snapshot.warmth<20)advice.push(t('Return to the campfire before nightfall and warm up. Staying away from the fire at night steadily drains health.'));
    if(causes.has('exhaustion')||snapshot.stamina<20)advice.push(t('Rest when energy is low; avoid moving while exhausted.'));
    if(causes.has('illness')||causes.has('hoarding')||snapshot.sick>0)advice.push(t('Avoid hoarding manna outside Sabbath preparation and keep the camp supplied to reduce illness.'));
    if(causes.has('raid')||causes.has('rebellion'))advice.push(t('Build protection, assign a watch and resolve tribal grievances before they grow.'));
    if(!advice.length||causes.has('discipline'))advice.push(t('Keep an eye on Moses’s health and the survival gauges; recover at camp before undertaking another journey.'));
  }else if(kind==='weekly'){
    why=t('The camp’s {track} condition reached zero at the weekly resolution, independently of Moses’s personal health.',{track:t(FAILURE_TRACK_LABELS[detail.track]||'Health')});
    rows=Object.entries(FAILURE_TRACK_LABELS).map(([key,label])=>pct(label,snapshot.weekly?.tracks?.[key]));
    evidence=(detail.report?.notes||[]).slice();
    const before=detail.report?.before?.[detail.track],after=detail.report?.after?.[detail.track];
    if(Number.isFinite(before)&&Number.isFinite(after))evidence.unshift(t('{track} fell from {before}% to {after}% this week.',{track:t(FAILURE_TRACK_LABELS[detail.track]),before,after}));
    const e=detail.events||{};
    if(e.daysShort)advice.push(t('Use the morning muster forecast to plan enough food and water for all tribes, including the Sabbath reserve.'));
    if(e.thirsty||detail.track==='water')advice.push(t('Assign water crews, replenish the camp stores and move to a fresh water source when the local supply runs out.'));
    if(e.sick||detail.track==='health')advice.push(t('Keep food and water security above critical levels and avoid hoarded manna that spreads illness.'));
    if(e.tribeRebellions||e.judgementsPoor||detail.track==='order'||detail.track==='faith')advice.push(t('Resolve petitions fairly, address tribal unrest and maintain faith through prayer and reliable supplies.'));
    if(e.stolen||e.battles>e.battlesWon)advice.push(t('Strengthen the camp watch and defenses to reduce losses during raids.'));
    if(!advice.length)advice.push(t('Review the weekly condition reports and act before any condition reaches zero.'));
  }else if(kind==='faith'||kind==='unrest'){
    why=t(kind==='faith'?'Moses’s faith reached zero, so the journey could not continue.':'The camp’s unrest indicator reached its maximum after persistent low faith.');
    rows=[pct('Faith',snapshot.faith),pct('Unrest',snapshot.calf)];
    if(Number.isFinite(snapshot.monthTracking?.daysShort))evidence.push(t('{n} recorded days without sufficient supplies this week.',{n:snapshot.monthTracking.daysShort}));
    if(snapshot.campWater<=0)evidence.push(t('The camp had no water left.'));
    if(snapshot.sick>0)evidence.push(t('{n} sick in the camp.',{n:snapshot.sick}));
    advice.push(t('Resolve petitions fairly, address tribal unrest and maintain faith through prayer and reliable supplies.'));
    advice.push(t('Use the morning muster forecast to plan enough food and water for all tribes, including the Sabbath reserve.'));
  }else if(kind==='time'){
    why=t('The forty-year calendar ended before the final story was completed.');
    const missing=MannaStory.events.filter(event=>!snapshot.story?.completed?.[event.id]?.acknowledged);
    evidence.push(t('{n} story events remained unacknowledged.',{n:missing.length}));
    advice.push(t('Follow the current Journey objective, acknowledge story events and reach the final stage before the calendar ends.'));
  }else{
    why=t('The journey could not continue. These were the final survival readings.');
    rows=vitalRows;
    advice.push(t('Review the weekly condition reports and act before any condition reaches zero.'));
  }
  return {why,rows,evidence,advice};
}
function renderJourneyFailure(win,detail,snapshot=state){
  const panel=$('endDetails');
  panel.hidden=!!win;
  if(win){panel.innerHTML='';return;}
  const report=journeyFailureReport(snapshot,detail);
  const lines=items=>items.map(item=>'<li>'+escapeHtml(item)+'</li>').join('');
  panel.innerHTML='<p class="end-explanation">'+escapeHtml(report.why)+'</p>'+
    (report.rows.length?'<div class="end-vitals">'+report.rows.map(([label,v])=>'<div><span>'+escapeHtml(t(label))+'</span><b class="'+(v==='0%'?'end-critical':'')+'">'+escapeHtml(v)+'</b></div>').join('')+'</div>':'')+
    (report.evidence.length?'<section><h3>'+escapeHtml(t('What contributed'))+'</h3><ul>'+lines(report.evidence)+'</ul></section>':'')+
    '<section><h3>'+escapeHtml(t('How to improve next time'))+'</h3><ul>'+lines(report.advice)+'</ul></section>';
}
function endGame(win, reason, detail={}){
  if (state.mode === 'end') return;
  state.mode = 'end';
  state.endShown = true;
  $('endKicker').textContent = win ? t('story.finalReference') : t('The wilderness');
  $('endTitle').textContent = win ? t('story.promisedLand') : t('The journey ends');
  $('endReason').textContent = t(reason);
  renderJourneyFailure(win,detail);
  const reached = journeyReachedCount();
  $('endStats').innerHTML = `
    <div><b>${yearOfMonth(Math.min(state.day,TOTAL_DAYS))}</b>${t('Year')}</div>
    <div><b>${monthOfYear(Math.min(state.day,TOTAL_DAYS))}/12</b>${t('Month')}</div>
    <div><b>${reached}/${journeyStationTotal()}</b>${t('Stations')}</div>
    <div><b>${Math.round(state.faith)}%</b>${t('Faith')}</div>
    <div><b>${state.score}</b>${t('Renown')}</div>`;
  $('endOverlay').classList.add('open');
  $('menuOverlay').classList.remove('open');
  $('campOverlay').classList.remove('open');
  $('reportOverlay').classList.remove('open');
  $('eventOverlay').classList.remove('open');
  $('eventOverlay').classList.remove('open');
  $('raidOverlay').classList.remove('open');
  $('settingsOverlay').classList.remove('open');
  $('tutorialPanel').hidden = true;
  state.tutorialStep = -1;
  globalThis.MannaAudio?.cue?.(win?'complete':'defeat');
  playSfx(win ? 'coins' : 'over', 0.5);
  const archived=typeof beginEndingReview==='function'?beginEndingReview(win,reason,detail):true;
  // Keep recovery possible if the review could not be written to storage.
  if(archived)try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_BACKUP_KEY); } catch (_) {}
}

