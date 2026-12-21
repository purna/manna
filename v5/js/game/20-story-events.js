/* The campaign owns one story modal at a time. Text never lives here. */
let storyBusy = false;
let storyChoice = null;
let storyChronicleReturn = null;
function storyText(id, key){ return t('story.' + id + '.' + key); }
function storyDate(day){
  return t('story.date', {y:Math.floor((day-1)/84)+1, m:Math.floor((day-1)/7)%12+1, d:(day-1)%7+1});
}
function storyNode(tag, text, parent, cls){
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  parent.append(el); return el;
}
function storyIcon(kind, parent){
  const paths = {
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
function storyPanel(title, kicker, intro){
  $('eventTitle').textContent = title;
  storyIcon('scroll',$('eventTitle'));
  $('eventKicker').textContent = kicker;
  $('eventText').textContent = intro || '';
  $('eventList').replaceChildren();
  $('eventList').classList.remove('split');
  $('eventChoices').replaceChildren();
  $('eventChoices').classList.remove('story-choice-grid');
  $('eventOverlay').classList.add('open');
  $('eventTitle').tabIndex = -1;
  $('eventTitle').focus({preventScroll:true});
}
function storyEffects(parent, record){
  if (!record.effects){
    storyNode('p', t(record.source === 'legacy' ? 'story.legacy' : 'story.recap'), parent);
    return;
  }
  storyNode('h3', t('story.consequence'), parent);
  storyNode('p', t('story.average'), parent, 'story-muted');
  const row = storyNode('div', null, parent, 'story-effects');
  for (const [key, delta] of Object.entries(record.effects)){
    if (!Number.isFinite(delta) || !['morale','health','faith','water','hydration'].includes(key)) continue;
    const chip = storyNode('span', null, row, 'story-effect');
    storyIcon(key === 'hydration' ? 'water' : key,chip);
    storyNode('span', t('story.'+key), chip);
    storyNode('b', (delta > 0 ? '+' : '') + delta, chip, delta > 0 ? 'story-up' : delta < 0 ? 'story-down' : '');
  }
}
function storyRender(error){
  const ev = MannaStory.byId.get(state.story.pendingId);
  if (!ev) return;
  const record = state.story.completed[ev.id];
  storyPanel(storyText(ev.id,'title'), storyDate(ev.day)+' · '+storyText(ev.id,'reference'), storyText(ev.id,'intro'));
  const body = $('eventList'), actions = $('eventChoices');
  if (error) storyNode('li', t('story.savedError'), body, 'story-down');
  if (record){
    const item = storyNode('li', null, body);
    storyNode('h3', t('story.recorded'), item);
    storyNode('p', storyText(ev.id,'reveal'), item);
    storyNode('p', t('story.decision')+': '+storyText(ev.id,record.choiceId), item);
    storyEffects(item, record);
    storyButton('story.continue','story:continue',actions,'primary');
  } else {
    const item = storyNode('li', null, body);
    storyNode('h3', t('story.prompt'), item);
    const choices = storyNode('div',null,item,'story-choice-grid');
    for (const choice of ev.choices){
      const btn = storyButton('story.'+ev.id+'.'+choice.id,'story:select:'+choice.id,choices,'story-option');
      btn.setAttribute('aria-pressed', String(choice.id === storyChoice));
      btn.classList.toggle('selected',choice.id === storyChoice);
    }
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
  if (state.day === TOTAL_DAYS && MannaStory.finished(state.story)){
    endGame(true,t('story.won')); return;
  }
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
  if (state.faith <= 0 || state.health <= 0){ checkEnd(); return state.mode === 'end'; }
  if (!MannaStory.next(state.story,state.day)){
    // Completed old saves that already visited Moab cannot end early.
    if (state.day === TOTAL_DAYS && MannaStory.finished(state.story)){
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
      if (state.mode === 'camp') $('campOverlay').classList.add('open');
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
      storyChoice = selection; storyRender();
      $('eventList').querySelector('button.selected')?.focus({preventScroll:true});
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
  if (!['camp','playing'].includes(state.mode) || !I18N.eventsReady || state.trial) return;
  storyChronicleReturn = state.mode;
  if (state.mode === 'camp') $('campOverlay').classList.remove('open');
  state.mode = 'story-chronicle';
  renderStoryChronicle();
}
function renderStoryChronicle(){
  storyPanel(t('story.chronicle'), '', '');
  const body = $('eventList');
  for (const ev of MannaStory.events){
    const record = state.story?.completed[ev.id];
    if (!record) continue;
    const item = storyNode('li',null,body,'story-chronicle-item');
    const details = storyNode('details',null,item);
    storyNode('summary',storyDate(ev.day)+' · '+storyText(ev.id,'title'),details);
    storyNode('p',storyText(ev.id,'reference'),details,'story-muted');
    storyNode('p',storyText(ev.id,'reveal'),details);
    if (record.choiceId) storyNode('p',t('story.decision')+': '+storyText(ev.id,record.choiceId),details);
    storyEffects(details,record);
  }
  if (!body.childElementCount) storyNode('li',t('story.empty'),body);
  storyButton('story.close','story:close-chronicle',$('eventChoices'),'primary');
}
$('campStoryChronicle').addEventListener('click',openStoryChronicle);
I18N.onChange(() => {
  if (state.mode === 'event' && !storyBusy) storyRender();
  else if (state.mode === 'story-chronicle') renderStoryChronicle();
  $('campStoryChronicle').textContent = t('story.chronicle');
});
I18N.ready.then(() => { $('campStoryChronicle').textContent = t('story.chronicle'); });
