/* The campaign owns one story modal at a time. Text never lives here. */
let storyBusy = false;
let storyChoice = null;
let storyChronicleReturn = null;
function storyText(id, key){ return t('story.' + id + '.' + key); }
const storyYearOf = day => Math.min(TOTAL_YEARS, Math.floor((day-1)/(MONTHS_PER_YEAR*DAYS_PER_MONTH))+1);
/* One localised entry per recorded day: quiet days say so; attack days name
   each attack and its outcome (and what was lost). Structured data only —
   the text is built here in the reader's language. Returns the day's lines:
   the first carries the date, any further attacks are continuations. */
function daySummaryLines(rec){
  const atk = rec.attacks || [];
  const date = storyDate(rec.day);
  const attackLine = a =>
    t('{label} — {fate}', { label: t(a.label), fate: a.success ? t('the defense held') : t('the defense was overwhelmed') }) +
    ((a.stolen || a.silver || a.flocks)
      ? ' · ' + t('{m} manna · {s} silver stolen · {f} flocks lost', { m: a.stolen, s: a.silver, f: a.flocks })
      : '');
  if (!atk.length) return [date + ' · ' + t('No attacks — the camp held fast.')];
  return atk.map((a,i) => (i ? '' : date + ' · ') + attackLine(a));
}
function storyDate(day){
  return t('story.date', {y:storyYearOf(day), m:monthOfYear(day), d:(day-1)%DAYS_PER_MONTH+1});
}
function storyNode(tag, text, parent, cls){
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  parent.append(el); return el;
}
function storyIcon(kind, parent){
  const paths = {
    lamp:["M5 15h14l-2 5H7z M12 3q5 5 0 9q-5-4 0-9z","M9 16h6M12 12v3"],
    basket:["M3 9h18l-3 12H6z","M7 9l5-6 5 6M8 12l1 6M12 12v6M16 12l-1 6"],
    shield:["M12 2l9 4v6q0 6-9 10-9-4-9-10V6z","M12 5v13M7 10h10"],
    scales:["M11 3h2v17h6v2H5v-2h6z M2 13h8l-2 4H4z M14 13h8l-2 4h-4z","M3 13l3-7 3 7M15 13l3-7 3 7M5 6h14"],
    mountain:["M1 21L10 4l5 10 3-5 5 12z","M7 10l3 3 3-3M15 14l2 2 2-2"],
    tablets:["M2 7a4 4 0 0 1 8 0v14H2z M14 7a4 4 0 0 1 8 0v14h-8z","M4 10h4M4 14h4M4 18h4M16 10h4M16 14h4M16 18h4"],
    calf:["M3 5l5 2h8l5-2-3 6v5l-3 4H9l-3-4v-5z","M9 11h1M14 11h1M9 17h6M3 5l4 2M21 5l-4 2"],
    broken:["M2 7a4 4 0 0 1 8 0v6l-4 1 4 4v3H2z M14 7a4 4 0 0 1 8 0v14h-8v-6l4-2-4-4z","M4 10h4M4 18h2M16 10h4M17 19h3"],
    hands:["M2 12l4-3 5 5 1-2 1 2 5-5 4 3-3 7H5z","M4 13l5 4M20 13l-5 4M12 3v5M6 5l3 3M18 5l-3 3"],
    sun:["M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14z","M12 1v2M12 21v2M1 12h2M21 12h2M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2"],
    tent:["M2 21L12 3l10 18z","M12 10l-5 11h10zM2 21h20"],
    tools:["M4 3l6 2-1 5-5 1-2-4z M8 10l3-3 11 12-3 3z M17 2l5 5-3 3-5-5z M13 10l2 2-9 10-4-4z","M5 6l3 2M17 5l2 2"],
    ark:["M3 9h18v10H3z M2 7h20v2H2z M5 5l4-3 3 5 3-5 4 3v2H5z","M1 15h22M7 10v9M17 10v9"],
    incense:["M5 15h14l-3 6H8z M10 12q-4-4 0-6t0-4h3q3 3 0 6t1 4z","M4 15h16M9 18h6"],
    people:["M12 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6z M6 21v-6a6 6 0 0 1 12 0v6z M2 7a2 2 0 1 1 4 0 2 2 0 0 1-4 0z M18 7a2 2 0 1 1 4 0 2 2 0 0 1-4 0z M1 19v-6a3 3 0 0 1 5-2v8z M18 11a3 3 0 0 1 5 2v6h-5z","M12 13v6"],
    cloud:["M4 17a4 4 0 0 1 0-8q1-5 6-5 5 0 6 5a4 4 0 0 1 4 8z","M8 20h8M9 13h6"],
    flame:["M12 2c2 5 6 7 7 12a7 7 0 0 1-14 0c0-4 3-7 7-12z","M12 10c3 4 4 6 0 9-4-3-3-5 0-9z"],
    grapes:["M8 5h8l-4 4z M5 9a4 4 0 1 1 4 4 4 4 0 0 1-4-4z M15 9a4 4 0 1 1-4 4 4 4 0 0 1 4-4z M12 13a4 4 0 1 1 0 8 4 4 0 0 1 0-8z","M12 5V2l4 1"],
    hourglass:["M5 2h14v3l-5 7 5 7v3H5v-3l5-7-5-7z","M8 4h8M8 20h8M10 9h4"],
    staff:["M10 2h3v20h-3z M13 7q7-5 8-2-1 5-8 5z M10 12q-7-6-8-3 0 5 8 6z","M15 7l4-2M8 12l-4-2"],
    route:["M2 4a3 3 0 1 1 6 0q0 2-3 5-3-3-3-5z M16 15a3 3 0 1 1 6 0q0 2-3 5-3-3-3-5z","M5 10h7q4 0 4 3v1M9 20h8"],
    serpent:["M11 2h2v20h-2z M5 3q9-4 13 1t-2 7l-6 2q-4 2 0 3l6 1v3l-7-1q-8-3-2-8l7-3q5-3-3-3L7 7z","M8 4h1M16 20h-2"],
    music:["M9 4l12-2v14h-3V7l-6 1v12H9z M6 16a3 3 0 1 1 0 6 3 3 0 0 1 0-6z M15 12a3 3 0 1 1 0 6 3 3 0 0 1 0-6z","M12 5l6-1"],
    morale:['M12 21s-9-5.5-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.5-9 12-9 12Z','M6 12h3l2-4 2 7 2-3h3'],
    health:['M5 3h14v18H5z','M12 7v10M7 12h10'],
    faith:['M12 2l8 9-8 11-8-11z','M12 6v12M8 11h8'],
    water:['M12 2C9 7 4 12 4 16a8 8 0 0 0 16 0c0-4-5-9-8-14Z','M8 16a4 4 0 0 0 4 4'],
    scroll:['M5 4h14v16H5z','M8 8h8M8 12h8M8 16h5']
  };
  const [shape,detail] = paths[kind] || paths.scroll;
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('story-icon');
  for(const [d,fill,stroke,width] of [[shape,'currentColor','currentColor','1'],[detail,'none','var(--story-icon-detail, #f4dfab)','1.7']]){
    const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',d);path.setAttribute('fill',fill);
    path.setAttribute('stroke',stroke);path.setAttribute('stroke-width',width);path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');svg.append(path);
  }
  parent.prepend(svg);
}
function storyButton(label, action, parent, cls){
  const btn = storyNode('button', t(label), parent, cls);
  btn.type = 'button'; btn.dataset.eventAction = action;
  return btn;
}
function storyPanel(title, kicker, intro, icon = 'scroll'){
  $('eventTitle').textContent = title;
  storyIcon(icon,$('eventTitle'));
  $('eventKicker').textContent = kicker;
  $('eventText').textContent = intro || '';
  $('eventText').hidden = !intro;
  $('eventList').replaceChildren();
  $('eventList').classList.remove('split');
  $('eventChoices').replaceChildren();
  $('eventChoices').classList.remove('story-choice-grid');
  $('eventOverlay').classList.toggle('chronicle-open',state.mode === 'story-chronicle');
  $('eventOverlay').classList.add('open');
  $('eventTitle').tabIndex = -1;
  $('eventOverlay').querySelector('.panel-body').scrollTop = 0;
  $('eventTitle').focus({preventScroll:true});
}
/* Keep the historical reveal separate from the simulated reason for the
   choice. Retired choice IDs still describe exactly the past decision. */
function storyChoiceExplanation(parent, ev, record){
  if (!record?.choiceId || !record.effects) return;
  const key = 'story.'+ev.id+'.'+record.choiceId+'.consequence';
  const explanation = t(key);
  if (explanation === key) return;
  const card = storyNode('div',null,parent,'story-choice-consequence');
  storyNode('h3',t('story.explanation'),card);
  storyNode('p',explanation,card);
  if (ev.waterRelief && (Object.hasOwn(record.effects,'water') || Object.hasOwn(record.effects,'hydration')))
    storyNode('p',t('story.waterReliefExplanation'),card);
  storyNode('p',t('story.simulationBrief'),card,'story-simulation-brief');
  const details=storyNode('details',null,card,'story-game-details');
  storyNode('summary',t('story.gameDetails'),details);
  storyNode('p',t('story.simulatedEffects'),details,'story-muted');
  storyNode('p',t('story.average'),details,'story-muted');
}
function storyEffects(parent, record){
  if (!record.effects){
    storyNode('p', t(record.source === 'legacy' ? 'story.legacy' : 'story.recap'), parent);
    return;
  }
  storyNode('h3', t('story.consequence'), parent);
  const row = storyNode('div', null, parent, 'story-effects');
  for (const [key, delta] of Object.entries(record.effects)){
    if (!Number.isFinite(delta) || !['morale','health','faith','water','hydration'].includes(key)) continue;
    const chip = storyNode('span', null, row, 'story-effect');
    storyIcon(key === 'hydration' ? 'water' : key,chip);
    storyNode('span', t('story.'+key), chip);
    storyNode('b', (delta > 0 ? '+' : '') + delta, chip, delta > 0 ? 'story-up' : delta < 0 ? 'story-down' : '');
  }
  const details=parent.querySelector('.story-choice-consequence > .story-game-details');
  if(details)parent.append(details);
  else{
    const note=storyNode('details',null,parent,'story-game-details');
    storyNode('summary',t('story.gameDetails'),note);
    storyNode('p',t('story.average'),note,'story-muted');
  }
}
/* Narrative calendar and Scripture dates are deliberately separate.
   Only the scheduled event's own references are revealed, never future ones. */
function storySourceUrl(reference,locale){
  if(locale==='he')return 'https://www.sefaria.org/'+reference.replace(' ','.').replaceAll(':','.')+'?lang=he';
  return 'https://www.biblegateway.com/passage/?search='+encodeURIComponent(reference)+'&version='+({es:'RVA',ar:'AVD'}[locale]||'KJV');
}
function storySourceDetails(parent,ev){
  if(!ev?.passages?.length)return;
  const details=storyNode('details',null,parent,'story-source-details');
  storyNode('summary',t('story.sourceHeading'),details);
  storyNode('p',t('story.timing.'+(ev.biblicalTiming||'sequence')),details,'story-source-timing');
  storyNode('p',t('story.sourceNote'),details,'story-muted');
  const links=storyNode('div',null,details,'story-source-links');
  const locale=typeof I18N==='undefined'?'en':I18N.locale;
  for(const reference of ev.passages){
    const split=reference.indexOf(' '),book=reference.slice(0,split),span=reference.slice(split+1);
    const a=storyNode('a',null,links);
    a.href=storySourceUrl(reference,locale);a.target='_blank';a.rel='noopener noreferrer';
    a.dataset.scripture=reference;a.dataset.scriptureLocale=locale;
    storyNode('span',t(book),a);
    const number=storyNode('bdi',span,a);number.setAttribute('dir','ltr');
  }
}
function storyRender(error){
  const ev = MannaStory.byId.get(state.story.pendingId);
  if (!ev) return;
  const record = state.story.completed[ev.id];
  const chapter = t('story.chapter.'+ev.chapter);
  storyPanel(storyText(ev.id,'title'), chapter+' · '+t('story.gameDateLabel')+': '+storyDate(ev.day), record ? '' : storyText(ev.id,'intro'), ev.icon);
  const body = $('eventList'), actions = $('eventChoices');
  if (error) storyNode('li', t('story.savedError'), body, 'story-down');
  if (record){
    const item = storyNode('li', null, body);
    storyNode('h3', t('story.recorded'), item);
    storyNode('p', storyText(ev.id,'reveal'), item);
    storyNode('p', t('story.decision')+': '+storyText(ev.id,record.choiceId), item);
    storyChoiceExplanation(item,ev,record);
    storyEffects(item, record);
    storySourceDetails(item,ev);
    storyButton('story.continue','story:continue',actions,'primary');
  } else {
    const item = storyNode('li', null, body);
    storyNode('h3', storyText(ev.id,'prompt'), item,'story-decision-heading');
    const choices = storyNode('div',null,item,'story-choice-grid');
    for (const choice of ev.choices){
      const btn = storyButton('story.'+ev.id+'.'+choice.id,'story:select:'+choice.id,choices,'story-option');
      if(ev.tradeoff){
        storyNode('small',storyText(ev.id,choice.id+'.tradeoff'),btn,'story-choice-tradeoff');
        const stats=storyNode('span',null,btn,'story-choice-forecast');
        for(const key of ['morale','health','faith']){
          if(!choice[key])continue;
          const chip=storyNode('span',null,stats,choice[key]>0?'story-up':'story-down');
          storyNode('span',t('story.'+key),chip);
          const value=storyNode('bdi',(choice[key]>0?'+':'')+choice[key],chip);value.setAttribute('dir','ltr');
        }
      }
      btn.setAttribute('aria-pressed', String(choice.id === storyChoice));
      btn.classList.toggle('selected',choice.id === storyChoice);
    }
    storySourceDetails(item,ev);
    const status=storyNode('p',t(storyChoice?'story.choiceSelected':'story.choose'),actions,'story-decision-status');
    status.setAttribute('role','status');
    status.classList.toggle('is-selected',!!storyChoice);
    const confirm = storyButton('story.confirm','story:confirm',actions,'primary');
    confirm.disabled = !storyChoice;
  }
}
async function storySaveNow(){
  // Use the same lock as ordinary saves; await the durable write, not merely
  // the request to acquire a lock. Other game updates are paused in event mode.
  if (navigator.locks?.request){
    try { return await navigator.locks.request('manna-iso-save', () => writeSaveData(savePayload())); }
    catch { return false; }
  }
  return writeSaveData(savePayload());
}
function storySnapshot(){
  return JSON.parse(JSON.stringify({story:state.story, tribeStats:state.tribeStats, faith:state.faith, campWater:state.campWater,
    hydration:state.hydration, events:state.events, calf:state.calf}));
}
function storyRestore(before){ Object.assign(state,before); }
function storyRelease(){
  $('eventOverlay').classList.remove('open');
  state.mode = 'playing';
  checkEnd();
  if (state.mode === 'end') return;
  if (state.day === TOTAL_DAYS && MannaStory.finished(state.story) && campaignRouteComplete()){
    endGame(true,t('story.won')); return;
  }
  syncJourneyStation();
  const target = currentStation();
  if (target) leadCampaignTargetIfReady();
  else showQuest(null);
  syncNamedEncounterCamps();
  if (state.hour >= 6 && state.hour < 12) spawnManna();
  if (state.hour >= 6 && state.roleDay !== state.day) openDailyRoles();
  updateHud(true);
}
async function storyPrepare(){
  if (storyBusy) return;
  storyBusy = true;
  try {
    await I18N.ready;
    if (!I18N.eventsReady){
      storyPanel(t('story.chronicle'), '', t('story.loadError'));
      storyButton('story.retry','story:retry-text',$('eventChoices'),'primary');
      return;
    }
    // Event texts arrive one year-file at a time: make sure the year of the
    // pending event is loaded before its prompt is drawn.
    const ev = MannaStory.byId.get(state.story.pendingId);
    if (ev && !(await I18N.ensureEventsYear(storyYearOf(ev.day)))){
      storyPanel(t('story.chronicle'), '', t('story.loadError'));
      storyButton('story.retry','story:retry-text',$('eventChoices'),'primary');
      return;
    }
    if (!(await storySaveNow())){
      storyPanel(t('story.chronicle'), '', t('story.savedError'));
      storyButton('story.retry','story:retry-save',$('eventChoices'),'primary');
      return;
    }
    storyRender();
  } finally { storyBusy = false; }
}
function maybeOpenStory(){
  if (state.mode !== 'playing' || state.trial || !state.story) return false;
  if(openCampaignPrologue())return true;
  if (state.faith <= 0 || state.health <= 0){ checkEnd(); return state.mode === 'end'; }
  if (!MannaStory.next(state.story,state.day)){
    // Completed old saves that already visited Moab cannot end early.
    if (state.day === TOTAL_DAYS && MannaStory.finished(state.story) && campaignRouteComplete()){
      endGame(true,t('story.won')); return true;
    }
    return false;
  }
  MannaStory.begin(state.story,state.day);
  storyChoice = null;
  state.mode = 'event';
  storyPanel(t('story.chronicle'), '', t('story.loading'));
  void storyPrepare();
  return true;
}
async function handleEventAction(action){
  if (storyBusy) return;
  if (state.mode === 'story-chronicle'){
    if (action === 'story:close-chronicle'){
      $('eventOverlay').classList.remove('open');
      state.mode = storyChronicleReturn || 'playing';
      if (state.mode === 'about') { $('aboutOverlay').classList.add('open'); $('journeyStoryChronicle').focus({preventScroll:true}); }
      else if (state.mode === 'camp') $('campOverlay').classList.add('open');
      storyChronicleReturn = null;
    }
    return;
  }
  if (state.mode !== 'event' || !state.story.pendingId) return;
  if (action === 'story:retry-text'){
    storyBusy = true;
    try { await I18N.reloadEvents(); } finally { storyBusy = false; }
    void storyPrepare(); return;
  }
  if (action === 'story:retry-save'){ void storyPrepare(); return; }
  const id = state.story.pendingId;
  const ev = MannaStory.byId.get(id);
  if (action.startsWith('story:select:') && state.story.phase === 'choosing'){
    const selection = action.slice('story:select:'.length);
    if (ev.choices.some(c => c.id === selection)){
      storyChoice = selection;
      for (const btn of $('eventList').querySelectorAll('button.story-option')){
        const selected = btn.dataset.eventAction === action;
        btn.setAttribute('aria-pressed',String(selected));
        btn.classList.toggle('selected',selected);
      }
      $('eventChoices').querySelector('button[data-event-action="story:confirm"]').disabled = false;
      const status=$('eventChoices').querySelector('.story-decision-status');
      if(status){status.textContent=t('story.choiceSelected');status.classList.add('is-selected');}

    }
    return;
  }
  if (action !== 'story:confirm' && action !== 'story:continue') return;
  const before = storySnapshot();
  const changed = action === 'story:confirm' ? MannaStory.choose(state,id,storyChoice) : MannaStory.acknowledge(state.story,id);
  if (!changed) return;
  storyBusy = true;
  for (const btn of $('eventOverlay').querySelectorAll('button')) btn.disabled = true;
  try {
    if (!(await storySaveNow())){ storyRestore(before); storyRender(true); return; }
    if (action === 'story:confirm'){ storyRender(); updateHud(true); }
  } finally { storyBusy = false; }
  if (action === 'story:continue') storyRelease();
}
function openStoryChronicle(){
  if (!(state.mode === 'playing' || (state.mode === 'about' && activeAboutTab === 'journey')) || !I18N.eventsReady || state.trial) return;
  storyChronicleReturn = state.mode;
  if (state.mode === 'about') $('aboutOverlay').classList.remove('open');
  state.mode = 'story-chronicle';
  renderStoryChronicle();
}
/* The narrative calendar is fixed, but the eight mapped stations are not
   assigned dated years: pickNextStation() selects the route as play unfolds.
   Keep the scheduled story and tactical timetable separate from actual visits.
   Older saves have undated station IDs; do not infer years from their order. */
function storyChronicleData(snapshot, stations = STATIONS, events = MannaStory.events, encounters = SIEGE_BATTLES){
  const day = Math.max(1, Math.min(TOTAL_DAYS, Math.floor(snapshot.day || 1)));
  const current = storyYearOf(day);
  const years = Array.from({length:current}, (_,i)=>({year:i+1, months:new Map(), visits:[], diary:[], encounters:[]}));
  const byId = new Map(stations.map(s=>[s.id,s]));
  const dated = new Set();
  for (const [id, visit] of Object.entries(snapshot.stationVisits || {})){
    if (!byId.has(id) || !Number.isInteger(visit?.d) || visit.d < 1 || visit.d > day) continue;
    years[storyYearOf(visit.d)-1].visits.push({station:byId.get(id), day:visit.d});
    dated.add(id);
  }
  const visitedIds = new Set((snapshot.routeLog || []).filter(id=>byId.has(id)));
  for (const i of snapshot.visited || []){
    if (Number.isInteger(i) && stations[i]) visitedIds.add(stations[i].id);
  }
  const undated = [...visitedIds].filter(id=>!dated.has(id)).map(id=>byId.get(id));
  for (const ev of events){
    const record = snapshot.story?.completed?.[ev.id];
    if (!record?.acknowledged || ev.day > day) continue;
    const year = years[storyYearOf(ev.day)-1], m = monthOfYear(ev.day);
    if (!year.months.has(m)) year.months.set(m, []);
    year.months.get(m).push([ev,record]);
  }
  for (const rec of snapshot.dayLog || []){
    if (!Number.isInteger(rec?.day) || rec.day < 1 || rec.day > day) continue;
    years[storyYearOf(rec.day)-1].diary.push(rec);
  }
  for (const [storyId, encounter] of Object.entries(encounters)){
    const scheduledDay = events.find(ev=>ev.id===storyId)?.day;
    if (!scheduledDay || scheduledDay>day || !snapshot.story?.completed?.[storyId]?.acknowledged) continue;
    const year = storyYearOf(scheduledDay);
    years[year-1].encounters.push({day:scheduledDay, month:monthOfYear(scheduledDay), ...encounter});
  }
  for (const year of years){
    year.visits.sort((a,b)=>a.day-b.day);
    year.diary.sort((a,b)=>a.day-b.day);
    year.encounters.sort((a,b)=>a.day-b.day);
    const scheduled = events.filter(ev=>storyYearOf(ev.day)===year.year);
    // Prevent spoilers after a time jump or in an old malformed save.
    year.showSummary = year.year < current && scheduled.every(ev=>snapshot.story?.completed?.[ev.id]?.acknowledged);
  }
  return {years, undated, current};
}

function storyYearSection(parent, year){
  const prefix = 'story.year.' + String(year.year).padStart(2,'0') + '.';
  const section = storyNode('div',null,parent,'chron-annual');
  if (year.showSummary){
    storyNode('h3',t(prefix+'title'),section);
    storyNode('p',t(prefix+'summary'),section);
    storyNode('h4',t('story.annualGeography'),section,'chron-month-head');
    storyNode('p',t(prefix+'locations'),section);
  } else {
    storyNode('p',t('story.annualCurrent'),section,'story-muted');
  }
  storyNode('h4',t('story.annualFocus'),section,'chron-month-head');
  storyNode('p',t(prefix+'focus'),section);
  const difficulty = courtDifficulty((year.year-1)*MONTHS_PER_YEAR+1);
  storyNode('p',t('story.annualCourt',{level:t('story.court.'+difficulty)}),section,'story-muted');
  storyNode('h4',t('story.annualVisited'),section,'chron-month-head');
  if (!year.visits.length) storyNode('p',t('story.annualNoVisits'),section,'story-muted');
  for (const visit of year.visits) storyNode('p',t('story.annualVisitLine',{
    date:storyDate(visit.day), place:t(visit.station.name)
  }),section);
  storyNode('h4',t('story.annualEncounters'),section,'chron-month-head');
  if (!year.encounters.length) storyNode('p',t('story.annualNoEncounters'),section,'story-muted');
  else {
    storyNode('p',t('story.annualEncounterNote'),section,'story-muted');
    for (const encounter of year.encounters) storyNode('p',t('story.annualEncounterLine',{
      m:encounter.month,d:(encounter.day-1)%DAYS_PER_MONTH+1,name:t(encounter.name)
    }),section);
  }
  storyNode('h4',t('story.annualCompleted'),section,'chron-month-head');
  if (!year.months.size) storyNode('p',t('story.annualNoEvents'),section,'story-muted');
  for (const m of [...year.months.keys()].sort((a,b)=>a-b)){
    const md = storyNode('div',null,section,'chron-month');
    storyNode('h4', t('{month} · Year {n}', {month:monthName((m-1)*DAYS_PER_MONTH+1),n:year.year}), md, 'chron-month-head');
    for (const [ev, record] of year.months.get(m)){
      const item = storyNode('div',null,md,'story-chronicle-item');
      const details = storyNode('details',null,item);
      const summary = storyNode('summary',storyDate(ev.day)+' · '+storyText(ev.id,'title'),details);
      storyIcon(ev.icon,summary);
      storyNode('p',t('story.chapter.'+ev.chapter)+' · '+storyText(ev.id,'reference'),details,'story-muted');
      storyNode('p',storyText(ev.id,'intro'),details);
      storyNode('p',storyText(ev.id,'reveal'),details);
      storySourceDetails(details,ev);
      if (record.choiceId) storyNode('p',t('story.decision')+': '+storyText(ev.id,record.choiceId),details);
      storyChoiceExplanation(details,ev,record);
      storyEffects(details,record);
    }
  }
  renderObservanceHistory(section,year.year);
  storyNode('h4',t('story.annualDailyLog'),section,'chron-month-head');
  storyNode('p',t('story.annualDailyNote'),section,'story-muted');
  if (!year.diary.length) storyNode('p',t('story.annualNoDailyLog'),section,'story-muted');
  else {
    let lastMonth;
    for (const rec of year.diary){
      const month = monthOfYear(rec.day);
      if (month !== lastMonth){
        lastMonth = month;
        storyNode('h4',t('{month} · Year {n}',{month:monthName((month-1)*DAYS_PER_MONTH+1),n:year.year}),section,'chron-month-head');
      }
      for (const line of daySummaryLines(rec)) storyNode('p',line,section,'story-muted chron-day-line');
    }
  }
}

async function renderStoryChronicle(){
  storyPanel(t('story.chronicle'), '', '');
  const body = $('eventList');
  renderObservanceCalendar(body);
  const {years,undated,current} = storyChronicleData(state);
  const lang = I18N.locale;
  for (const year of years){
    const holder = storyNode('li',null,body);
    const details = storyNode('details',null,holder,'chron-year');
    storyNode('summary',t('story.annualYear',{n:year.year}),details);
    const content = storyNode('div',null,details);
    let loaded = false, loading = false;
    const load = async ()=>{
      if (!details.open || loaded || loading) return;
      loading = true;
      content.replaceChildren();
      storyNode('p',t('story.loading'),content,'story-muted chron-annual');
      const ok = await I18N.ensureEventsYear(year.year,lang);
      loading = false;
      if (state.mode !== 'story-chronicle' || !content.isConnected || I18N.locale !== lang) return;
      content.replaceChildren();
      if (!ok){ storyNode('p',t('story.annualLoadError'),content,'story-muted chron-annual'); return; }
      storyYearSection(content,year);
      loaded = true;
    };
    details.addEventListener('toggle',load);
    details.open = year.year === current;
    if (details.open) void load();
  }
  if (undated.length){
    const item = storyNode('li',null,body,'chron-annual');
    storyNode('h4',t('story.annualUndated'),item,'chron-month-head');
    storyNode('p',t('story.annualUndatedNote'),item,'story-muted');
    storyNode('p',undated.map(st=>t(st.name)).join(' · '),item);
  }
  storyButton(storyChronicleReturn === 'about' ? 'Return' : 'story.close','story:close-chronicle',$('eventChoices'),'primary');
}
$('journeyStoryChronicle').addEventListener('click',openStoryChronicle);
I18N.onChange(() => {
  if (state.mode === 'event' && !storyBusy) storyRender();
  else if (state.mode === 'story-chronicle') renderStoryChronicle();
  $('journeyStoryChronicle').textContent = t('story.chronicle');
});
I18N.ready.then(() => { $('journeyStoryChronicle').textContent = t('story.chronicle'); });

function storyModalKey(e){
  if (!['event','story-chronicle'].includes(state.mode)) return false;
  if (e.key === 'Escape'){
    e.preventDefault();
    if (state.mode === 'story-chronicle') void handleEventAction('story:close-chronicle');
    return true;
  }
  const overlay = $('eventOverlay');
  const focusable = [...overlay.querySelectorAll('button:not(:disabled), summary, a[href]')].filter(el => el.getClientRects().length);
  if (e.key === 'Tab'){
    const n = focusable.indexOf(document.activeElement);
    if (!focusable.length){ e.preventDefault(); return true; }
    if (n < 0 || (!e.shiftKey && n === focusable.length-1) || (e.shiftKey && n === 0)){
      e.preventDefault(); focusable[e.shiftKey ? focusable.length-1 : 0].focus();
    }
  } else if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key) && e.target.matches?.('.story-option')){
    const opts = [...overlay.querySelectorAll('.story-option:not(:disabled)')];
    const n = opts.indexOf(e.target);
    if (n >= 0 && opts.length){
      e.preventDefault();
      opts[(n + (['ArrowUp','ArrowLeft'].includes(e.key) ? -1 : 1) + opts.length) % opts.length].focus();
    }
  }
  // Let native Space/Enter activate focused buttons, never gameplay shortcuts.
  return true;
}


function observanceDetails(parent,item){
  const row=storyNode('div',null,parent,'observance-row');
  storyNode('h4',t('observance.'+item.id+'.title'),row);
  storyNode('p',t('observance.'+item.id+'.date'),row,'observance-date');
  storyNode('p',t('observance.'+item.id+'.body'),row);
  const links=storyNode('div',null,row,'story-source-links');
  for(const reference of item.reference){
    const a=storyNode('a',null,links);a.href=storySourceUrl(reference,I18N.locale);a.target='_blank';a.rel='noopener noreferrer';
    const split=reference.indexOf(' '); storyNode('span',t(reference.slice(0,split)),a);
    storyNode('bdi',reference.slice(split+1),a).dir='ltr';
  }
}
function renderMusterObservances(totals){
  const holder=$('musterObservances');if(!holder)return;
  const snapshot=musterAssignmentSnapshot();
  const previous=new Map([...holder.querySelectorAll('details')].map(d=>[d.dataset.day,d.open]));
  const snapshots=snapshot.day===state.day?[snapshot]:[state,snapshot];
  holder.replaceChildren();holder.hidden=true;
  for(const date of snapshots){
    const items=MannaObservances.today(date);
    if(!items.length)continue;
    holder.hidden=false;
    const details=storyNode('details',null,holder,'observance-card');details.dataset.day=String(date.day);
    details.open=previous.get(details.dataset.day)??false;
    const summary=storyNode('summary',items.map(i=>t('observance.'+i.id+'.title')).join(' · '),details);storyIcon('scroll',summary);
    storyNode('p',t('observance.calendarNote'),details,'story-muted');
    if(date.day!==state.day)storyNode('p',t('observance.tomorrow'),details,'observance-date');
    items.forEach(item=>observanceDetails(details,item));
    const record=state.observances?.[date.day];
    if(record)storyNode('span',t('observance.result.'+record.status),summary,'observance-summary-status '+(record.status==='observed'?'observance-good':'observance-date'));
    else{
      const confirmed=date.day===state.day&&snapshot.day!==state.day;
      const counts=confirmed?(state.crewHarvest?.day===state.day?state.crewHarvest.counts:null):totals;
      const context=autoMusterPlanningContext(), projection=autoMusterProjection(state.tribeRoles,context);
      const fed=confirmed?(state.duskDone?state.campFed:true):projection.food>=context.meal&&projection.water>=context.waterTarget;
      const status=MannaObservances.plan(items,counts,campTravelDay(date),fed);
      storyNode('span',t('observance.plan.'+status),summary,'observance-summary-status '+(status==='observed'?'observance-good':'observance-date'));
    }
    storyNode('p',t('observance.simulation'),details,'story-muted');
  }
}
function renderObservanceCalendar(parent){
  if(!MannaObservances.sacredReady(state))return;
  const item=storyNode('li',null,parent);
  const details=storyNode('details',null,item,'chron-year');
  storyNode('summary',t('observance.calendarTitle'),details);
  const section=storyNode('div',null,details,'chron-annual');
  storyNode('p',t('observance.calendarNote'),section,'story-muted');
  for(const definition of MannaObservances.definitions)observanceDetails(section,definition);
  storyNode('p',t('observance.sabbath'),section);
  storyNode('p',t('observance.simulation'),section,'story-muted');
}
function renderObservanceHistory(section,year){
  if(!MannaObservances.sacredReady(state)||year<2)return;
  const history=Object.entries(state.observances||{}).filter(([day])=>storyYearOf(Number(day))===year).sort((a,b)=>Number(a[0])-Number(b[0]));
  const details=storyNode('details',null,section,'story-source-details');
  storyNode('summary',t('observance.history'),details);
  if(!history.length)storyNode('p',t('observance.noRecords'),details,'story-muted');
  for(const [day,r] of history){
    const names=r.ids.map(id=>t('observance.'+id+'.title')).join(' · ');
    storyNode('p',storyDate(Number(day))+' · '+names+' · '+t('observance.result.'+r.status)+(r.faith?' · +'+r.faith+' '+t('story.faith'):''),details);
  }
}
