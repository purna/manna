/* ------------------------------ helpers ------------------------------ */

function blocked(x,y){
  const i = Math.floor(x), j = Math.floor(y);
  if (i<1||i>N-2||j<1||j>N-2) return true;
  if (rampG[i] && rampG[i][j]) return false;   // the Sinai ramp is walkable
  if(gtype[i][j]===2||ter[i][j]>=2)return true;
  const k=kind[i][j];
  if(k===K_TAB){
    // K_TAB reserves the whole court from construction throughout the
    // campaign; before dedication it is open assembly ground, not a wall.
    const stage=sanctuaryVisualStage();
    if(stage==='raised')return true;
    const {x0,z0}=tbRect();
    const shelter=i>=x0&&i<=x0+2&&j>=z0+1&&j<=z0+2;
    const materials=stage==='preparation'&&i>=x0+6&&(j===z0||j>=z0+3);
    return shelter||materials;
  }
  return !!k;
}
/* No entity may leap a two-level cliff, ramp tiles included. */
function canStep(e, nx, ny){
  if (blocked(nx,ny)) return false;
  const a = Math.floor(e.x), b = Math.floor(e.y), c = Math.floor(nx), d = Math.floor(ny);
  if (!inMap(a,b) || !inMap(c,d)) return false;
  return Math.abs(ter[a][b] - ter[c][d]) < 2;
}
/* Moses starts on a clear pitch just beyond the reserved central court.
   The assembly aisle is walkable before dedication; the raised sanctuary
   remains restricted.
   findWalk() steps out to the nearest free tile if the spot is taken. */
function placePlayerAtCamp(){
  const p = state.player;
  const [sx, sz] = findWalk(CAMP.x, CAMP.y + 2);
  p.x = sx + .5; p.y = sz + .5;
  p.tx = null; p.ty = null; p.moving = false;
}

function say(msg){
  if (!msg) return;
  if (state.log[state.log.length-1] === msg) return;
  state.log.push(t(msg));
  if (state.log.length > 4) state.log.shift();
  renderLog();
}
function renderLog(){
  $('log').innerHTML = state.log.map(line => `<div>${escapeHtml(line)}</div>`).join('');
}

/* A quest is an errand the pillar names for Moses, so the journey is never
   aimless: destination, trial and bearing, read aloud once, dismissable. */
function showQuest(s){
  if (state.mode === 'trial' || (!s && state.trial)) return;
  const task = s ? null : journeyCampTask();
  let old = document.getElementById('questBanner');
  if (old) old.remove();
  const el = document.createElement('div');
  el.id = 'questBanner';
  el.className = 'quest-banner dismissible-notice';
  el.setAttribute('role', 'status');
  const heading = s ? t('Go up to {name}', { name: t(s.name) }) : t(task.title);
  const text = s ? t(s.trial || s.text || '') : t(task.text);
  let where = s ? t('follow the pillar') : t('Work within the camp');
  if (s?.x !== undefined){
    const dirs = ['N','NE','E','SE','S','SW','W','NW'];
    const bearing = Math.atan2(s.x - state.player.x, -(s.y - state.player.y)) - settledYaw();
    const degrees = (bearing * 180 / Math.PI + 360) % 360;
    const cardinal = dirs[Math.round(degrees/45) % 8];
    where = `${fmtDist(dist(state.player, s))} ${t(cardinal)} · ${t('the compass follows the pillar')}`;
  }
  el.innerHTML = `<small>${t(s ? 'A quest is given to Moses · the pillar points the way' : 'Moses’ task for the camp')}</small><strong>${escapeHtml(heading)}</strong><p>${escapeHtml(text)}</p><span>${where}</span><button type="button" class="notice-close" aria-label="${escapeHtml(t('Close'))}">×</button>`;
  document.body.appendChild(el);
  let gone = false;
  const dismiss = () => { if (gone) return; gone = true; el.classList.add('fade'); setTimeout(() => el.remove(), 900); };
  el.addEventListener('click', dismiss);
  setTimeout(dismiss, 11000);
}

let activeAboutTab = 'journey';
const ABOUT_TRIBES = TRIBES.map((_, i) => `tribe-${i}`);
const ABOUT_TABS = ['all', ...ABOUT_TRIBES];

function selectAboutTab(name, focus){
  if (name !== 'journey' && !ABOUT_TABS.includes(name)) name = 'all';
  const changed = name !== activeAboutTab;
  activeAboutTab = name;
  const journey = name === 'journey';
  $('aboutOverlay').classList.toggle('journey-only', journey);
  $('aboutOverlay').classList.toggle('tribe-dossier',name.startsWith('tribe-'));
  $('journeyStoryChronicle').hidden = !journey || !!state.trial;
  $('aboutKicker').textContent = t(journey ? 'The Journey' : 'The Twelve Tribes');
  const mobilePicker = $('aboutMobileTab');
  if (mobilePicker) mobilePicker.value = journey ? "all" : name;
  if (changed){
    clearTribeAction();
    const overlay=$('aboutOverlay');
    overlay.querySelector('.panel-body').scrollTop=0;
    overlay.querySelector('.about-content').scrollTop=0;
    overlay.querySelector('.about-sheet').scrollTop=0;
    overlay.querySelectorAll?.('.tribe-disclosure[open]').forEach(d=>d.open=false);
  }
  const heading=$('aboutHeading');
  if(heading) heading.textContent=name.startsWith('tribe-')
    ? t('Tribe of {tribe}',{tribe:t(TRIBES[Number(name.slice(6))].name)})
    : t(name==='all'?'All tribes':'Follow the Pillar');
  for (const id of ['journey', ...ABOUT_TABS]){
    const tab = $('aboutTab-' + id);
    const panel = $('aboutPanel-' + id);
    if (!panel) continue;
    const on = id === name;
    if (tab){ tab.setAttribute('aria-selected', on ? 'true' : 'false'); tab.tabIndex = on ? 0 : -1; }
    panel.classList.toggle('active', on);
    panel.hidden = !on;
    panel.setAttribute('aria-hidden',String(!on));
  }
  if (focus){
    const tab = $('aboutTab-' + name);
    if(name.startsWith('tribe-')&&mobilePicker)mobilePicker.focus({preventScroll:true});
    else if (tab) tab.focus({preventScroll:true});
  }
}

function aidTribe(name, kind){
  const row = state.tribeStats[name];
  if (!row) return;
  if (kind === 'provisions'){
    if (state.manna < 5) return;
    state.manna -= 5;
    row.unrest = clamp((row.unrest || 0) - 10, 0, 100);
    row.goodwill = Math.min(10, (row.goodwill || 0) + 1);
    say(t('Provisions shared with {name}. Resentment eases.', { name }));
    playSfx('coins', 0.2);
  } else if (kind === 'flocks'){
    if ((row.silver || 0) < 12) return;
    row.silver -= 12;
    row.livestock = Math.max(0, Math.round((row.livestock || 0))) + 2;
    row.goodwill = Math.min(10, (row.goodwill || 0) + 1);
    say(t('{name} pays 12 silver from its own treasury. Two flocks join their herds.', { name }));
    playSfx('coins', 0.25);
  } else if (kind === 'blessing'){
    if (!priesthoodReady() || state.leviBlessDay === state.day) return;
    state.leviBlessDay = state.day;
    row.unrest = clamp((row.unrest || 0) - 12, 0, 100);
    row.goodwill = Math.min(10, (row.goodwill || 0) + 2);
    state.faith = clamp(state.faith + 1, 0, 100);
    say(t('Levi blesses {name}. The tribe is comforted.', { name }));
    playSfx('coins', 0.3);
  } else return;
  updateHud(true);
  renderTribeStats();
  return true;
}

/* Representatives are named kinsmen walking with the column (the `people`
   roster). The tribe dossier can send one home or fund another to join —
   both paid and settled from the tribe's own silver. */
function recallRepresentative(tribeName, personName){
  const idx = people.findIndex(p => p.tribe === tribeName && p.name === personName);
  if (idx < 0) return;
  const p = people[idx];
  people.splice(idx, 1);
  const row = state.tribeStats[tribeName];
  if (row && p.trait === 'faithful') row.unrest = clamp((row.unrest || 0) + 2, 0, 100);
  say(t('{name} leaves the column and returns to the tents of {tribe}.', { name: p.name, tribe: tribeName }));
  updateHud(true);
  renderTribeStats();
  return true;
}
function summonRepresentative(tribeName){
  const row = state.tribeStats[tribeName];
  if (!row || (row.silver || 0) < 6) return;
  row.silver -= 6;
  const a = Math.random()*Math.PI*2, r = 2 + Math.random()*3;
  const x = CAMP.x + Math.cos(a)*r, y = CAMP.y + Math.sin(a)*r;
  const used = new Set(people.map(q => q.name));
  const robes = ['#d8c9a8','#b9805a','#a9a07a','#c7b08a','#8f7a5c','#7f8fae','#b07a72'];
  const pool = ['ordinary','ordinary','faithful','greedy','lazy','murmurer'];
  const trait = pool[Math.floor(Math.random()*pool.length)];
  const nm = HEBREW_NAMES.find(n => !used.has(n)) || t('Kinsman of {tribe}',{tribe:t(tribeName)});
  people.push({ name:nm, x, y, hx:x, hy:y, wx:x, wy:y, t:Math.random()*3,
    col:robes[Math.floor(Math.random()*robes.length)], phase:Math.random()*6.28,
    trait, baseTrait:trait, tribe:tribeName,
    carry:0, hoard:0, woodCarry:0, task:'idle', target:null, work:0, stuck:0,
    counselCd:0, sick:false, murmurCd:2+Math.random()*6, deposited:false, gatheredMonth:0 });
  say(t('{name} joins the column, sent by {tribe} to stand before Moses.', { name: nm, tribe: tribeName }));
  updateHud(true);
  renderTribeStats();
  return true;
}

// A single confirmation belongs to the currently displayed dossier. The
// forecast uses the same caps and costs as the actions; nothing is spent until
// confirmation. Receipts compare actual state before and after settlement.
let pendingTribeAction=null;
function selectedTribeName(){
  return activeAboutTab.startsWith('tribe-') ? TRIBES[Number(activeAboutTab.slice(6))]?.name : null;
}
function tribeActionSnapshot(name){
  const row=state.tribeStats[name];
  return {basket:state.manna, silver:row.silver||0, flocks:row.livestock||0,
    unrest:row.unrest||0, goodwill:row.goodwill||0, faith:state.faith,
    members:people.filter(p=>p.tribe===name).map(p=>({name:p.name,trait:p.trait}))};
}
function tribeActionPlan(name,kind,personName){
  const row=state.tribeStats[name];
  if(!row) return null;
  const before=tribeActionSnapshot(name), after={...before}, fields=[];
  let label='', detail='';
  if(kind==='provisions'){
    if(before.basket<5)return null;
    label='Share provisions';
    detail=foodSentence('Give five manna from your own basket, not the camp stores.','Give five provisions from your own basket, not the camp stores.');
    after.basket-=5;after.unrest=Math.max(0,before.unrest-10);after.goodwill=Math.min(10,before.goodwill+1);
    fields.push('basket','unrest','goodwill');
  }else if(kind==='flocks'){
    if(before.silver<12)return null;
    label='Buy flocks';detail=t('Spend this tribe’s silver, not Moses’ or another tribe’s treasury. Two flocks join their herds.');
    after.silver-=12;after.flocks=Math.max(0,Math.round(before.flocks))+2;after.goodwill=Math.min(10,before.goodwill+1);
    fields.push('silver','flocks','goodwill');
  }else if(kind==='blessing'){
    if(!priesthoodReady()||state.leviBlessDay===state.day)return null;
    label="Levi's blessing";detail=t('Free, once per day across all tribes. The blessing comforts this tribe and strengthens Israel’s faith.');
    after.unrest=Math.max(0,before.unrest-12);after.goodwill=Math.min(10,before.goodwill+2);after.faith=Math.min(100,before.faith+1);
    fields.push('unrest','goodwill','faith');
  }else if(kind==='recall'){
    const person=before.members.find(p=>p.name===personName);if(!person)return null;
    label='Send home';
    detail=t(person.trait==='faithful'?'Losing this representative’s support raises unrest.':'This representative will leave the active camp. Tribal population and silver are unchanged.');
    after.members=before.members.filter(p=>p!==person);after.unrest=Math.min(100,before.unrest+(person.trait==='faithful'?2:0));
    fields.push('members','unrest');
  }else if(kind==='summon'){
    if(before.silver<6)return null;
    label='Recruit';detail=t('Spend six silver from this tribe’s treasury. A new representative joins the camp.');
    after.silver-=6;after.members=[...before.members,{}];fields.push('silver','members');
  }else return null;
  return {name,kind,personName,label,detail,before,after,fields};
}
function tribeActionChangeRows(plan,after){
  const labels={basket:foodSentence('Your manna basket','Your provisions basket'),silver:t('Tribe silver'),flocks:t('Flocks'),unrest:t('Unrest'),goodwill:t('Goodwill'),faith:t('Faith'),members:t('Representatives in camp')};
  const val=(obj,key)=>key==='members'?obj.members.length:obj[key];
  return plan.fields.map(key=>{
    const a=val(plan.before,key),b=val(after,key),unit=['unrest','faith'].includes(key)?'%':'';
    return '<div><span>'+escapeHtml(labels[key])+'</span><b>'+escapeHtml(a+unit+' → '+b+unit)+'</b></div>';
  }).join('');
}
function clearTribeAction(){
  pendingTribeAction=null;
  const box=$('tribeActionReview');
  if(box){box.hidden=true;box.innerHTML='';box.classList.toggle('dismissible-notice',false);}
}
function showTribeAction(name,kind,personName){
  if(state.mode!=='about'||selectedTribeName()!==name)return;
  const plan=tribeActionPlan(name,kind,personName);
  if(!plan)return;
  pendingTribeAction=plan;
  const box=$('tribeActionReview');box.hidden=false;box.classList.toggle('dismissible-notice',false);
  box.innerHTML='<h3>'+escapeHtml(t('Confirm for {tribe}',{tribe:t(name)}))+' · '+escapeHtml(t(plan.label))+(personName?' · '+escapeHtml(personName):'')+'</h3>'+
    '<p>'+escapeHtml(plan.detail)+'</p><div class="tribe-action-changes">'+tribeActionChangeRows(plan,plan.after)+'</div>'+
    '<div class="tribe-action-buttons"><button type="button" data-tribe-review="cancel">'+escapeHtml(t('Cancel'))+'</button><button type="button" class="primary" data-tribe-review="confirm">'+escapeHtml(t('Confirm'))+'</button></div>';
  box.querySelector('[data-tribe-review="cancel"]').focus({preventScroll:true});
}
function tribeReceiptCloseHTML(){
  return '<button type="button" class="notice-close" data-tribe-review="cancel" aria-label="'+escapeHtml(t('Close'))+'">×</button>';
}
function finishTribeAction(){
  const pending=pendingTribeAction;
  if(!pending||state.mode!=='about'||selectedTribeName()!==pending.name){clearTribeAction();return;}
  pendingTribeAction=null; // an intentional single settlement, even on double taps
  const plan=tribeActionPlan(pending.name,pending.kind,pending.personName),box=$('tribeActionReview');
  if(!plan){
    box.classList.toggle('dismissible-notice',true);
    box.innerHTML='<p role="alert">'+escapeHtml(t('This action is no longer available. Review the current resources and try again.'))+'</p>'+tribeReceiptCloseHTML();box.querySelector('button').focus({preventScroll:true});return;
  }
  const ok=plan.kind==='recall'?recallRepresentative(plan.name,plan.personName):
    plan.kind==='summon'?summonRepresentative(plan.name):aidTribe(plan.name,plan.kind);
  if(!ok){clearTribeAction();return;}
  const after=tribeActionSnapshot(plan.name);
  let note='';
  if(plan.kind==='summon'){
    const member=after.members.find(p=>!plan.before.members.some(q=>q.name===p.name))||after.members.at(-1);
    if(member)note=t('{name} joined the camp.',{name:member.name});
  }else if(plan.kind==='recall')note=t('{name} returned to the tents.',{name:plan.personName});
  else if(plan.kind==='provisions')note=t('The tribe received food from your basket.');
  else if(plan.kind==='flocks')note=t('The purchased flocks are now part of the tribe’s herd.');
  else note=t('The blessing was received. Another will be available tomorrow.');
  saveGame();
  box.hidden=false;box.classList.toggle('dismissible-notice',true);
  box.innerHTML='<h3 role="status">'+escapeHtml(t('Action completed for {tribe}',{tribe:t(plan.name)}))+' · '+escapeHtml(t(plan.label))+'</h3>'+
    '<p>'+escapeHtml(note)+'</p><div class="tribe-action-changes">'+tribeActionChangeRows(plan,after)+'</div>'+
    tribeReceiptCloseHTML();
  box.querySelector('button').focus({preventScroll:true});
}

function renderTribeStats(){
  const rail = $('aboutTribeTabs');
  const panels = $('aboutTribePanels');
  if (!rail || !panels) return;
  const opened=new Set([...panels.querySelectorAll('.tribe-disclosure[open]')].map(d=>d.closest('[data-dossier-tribe]').dataset.dossierTribe+':'+d.dataset.section));
  const totalPop = totalPopulation();
  const totalLive = totalLivestock();
  const healthy = state.campFed && state.faith >= 50 && state.campWater > 0;
  const setbacks = [];
  if (state.lastFoodShort > 0) setbacks.push(t('the last meal ran short of manna'));
  if (state.lastWaterShort > 0 || state.campWater <= 0) setbacks.push(t('camp water is short'));
  if (state.faith < 25) setbacks.push(t('faith is below 25%'));
  const struggling = setbacks.length > 0;
  const strainedTribes = TRIBES.filter(t => tribeGrowthStrained(state.tribeStats[t.name] || {}));
  const warning = $('aboutTribeWarning');
  warning.hidden = !struggling && !strainedTribes.length;
  warning.textContent = [
    struggling ? `${t("All tribes are at risk:")} ${setbacks.join('; ')}${t('. Plan enough manna and water for dusk.')}` : '',
    strainedTribes.length ? `${t("Growth may stall for")} ${strainedTribes.map(tr=>t(tr.name)).join(', ')}${t('. Check their unrest and material levies.')}` : ''
  ].filter(Boolean).join(' ');
  const status = struggling
    ? { label:'Struggling', color:'#ff8a6a', text:t('Camp conditions put growth at risk: {list}.',{list:setbacks.join('; ')}) }
    : healthy
      ? { label:'Thriving', color:'#9dbb74', text:'Fed, watered and faithful: this tribe and its flocks increase month by month.' }
      : { label:'Steady', color:'#f2cc6b', text:'The tribe endures, but growth stays slow while the camp is uneasy.' };
  const byTribe = {};
  TRIBES.forEach(t => { byTribe[t.name] = []; });
  for (const p of people){ if (byTribe[p.tribe]) byTribe[p.tribe].push(p); }

  // "All tribes" summary: every tribe on one page.
  const caseCounts = {};
  for (const o of buildOffenders(9999)) caseCounts[o.tribe] = (caseCounts[o.tribe] || 0) + 1;
  const allRows = $('aboutAllRows');
  if (allRows){
    allRows.innerHTML = TRIBES.map((tribe, i) => {
      const st = state.tribeStats[tribe.name] || { population:tribe.population, livestock:0, unrest:0, goodwill:0 };
      const unrest = Math.round(st.unrest || 0);
      return `<div class="about-all-row" data-all-tribe="${tribe.name}" role="button" tabindex="0" title="${t('Open the {tribe} dossier', { tribe: t(tribe.name) })}">` +
        `<span>${tribeBadge(tribe.name, 16)}</span>` +
        `<span class="all-name">${t(tribe.name)} <i>${t(tribeCampDisplay(tribe))}</i></span>` +
        `<span><small class="about-all-mobile-label">${t("Souls")}</small><b>${censusPopulationText(st.population)}</b></span>` +
        `<span><small class="about-all-mobile-label">${t("Flocks")}</small><b>${st.livestock.toLocaleString()}</b></span>` +
        `<span class="all-unrest"><small class="about-all-mobile-label">${t("Unrest")}</small><i class="unrest-bar" style="--uc:${unrestColor(unrest)}"><u style="width:${unrest}%"></u></i><b style="color:${unrestColor(unrest)}">${unrest}%</b></span>` +
        `<span><small class="about-all-mobile-label">${t("Goodwill")}</small><b>${st.goodwill || 0}/10</b></span>` +
        `<span class="all-work"><small class="about-all-mobile-label">${t("Work")}</small>${roleSummaryForTribe(tribe.name)}</span>` +
        `<span><small class="about-all-mobile-label">${t("Cases")}</small>${caseCounts[tribe.name] ? `<span class="ov-cases" title="${caseCounts[tribe.name]} case${caseCounts[tribe.name] > 1 ? 's' : ''} before the judges">${caseCounts[tribe.name]}</span>` : '—'}</span>` +
      `</div>`;
    }).join('');
    $('aboutAllTotals').innerHTML =
      `${t("Souls of Israel")} <b>${censusPopulationText(totalPop)}</b> ${t("· Flocks")} <b>${totalLive.toLocaleString()}</b> ${t("· Represented")} <b>${people.length}</b>`;
  }
  const mobilePicker = $('aboutMobileTab');
  if (mobilePicker) {
    mobilePicker.replaceChildren(...ABOUT_TABS.map(id => new Option(t(id === 'all' ? 'All tribes' : TRIBES[Number(id.slice(6))].name), id)));
    mobilePicker.value = activeAboutTab === 'journey' ? 'all' : activeAboutTab;
  }
  rail.innerHTML = TRIBES.map((tribe, i) => {
    const st = state.tribeStats[tribe.name] || { population:tribe.population, livestock:0 };
    return `<button class="about-tab about-tribe-tab" role="tab" id="aboutTab-tribe-${i}" aria-controls="aboutPanel-tribe-${i}" aria-selected="false" tabindex="-1" data-about-tab="tribe-${i}">` +
      `${tribeBadge(tribe.name, 16)}` +
      `<span class="about-tribe-tab-name">${t(tribe.name)}</span>` +
      (struggling || strainedTribes.includes(tribe) ? `<span class="about-tribe-risk">${t('At risk')}</span>` : '') +
      `<span class="about-tribe-tab-pop">${censusPopulationText(st.population)}</span>` +
    `</button>`;
  }).join('');

  panels.innerHTML = TRIBES.map((tribe, i) => {
    const st = state.tribeStats[tribe.name] || { population:tribe.population, livestock:0 };
    const strained = tribeGrowthStrained(st);
    const tribeStatus = strained && !struggling
      ? { label:t('Growth stalled'), color:'#ff8a6a', text:st.unrest >= 55
          ? t(priesthoodReady() ? 'Unrest is at least 55%. Share provisions, seek Levi’s blessing, or assign camp crews to reduce it.' : 'Unrest is at least 55%. Share provisions or assign camp crews to reduce it.')
          : t('Three or more heavy levies this month have stalled growth. Leave more materials with the tribe in Morning Muster.') }
      : status;
    const rate = tribeGrowthRates(tribe, st, healthy, struggling);
    const populationTrend = Number((rate.population * 100).toFixed(2));
    const flockTrend = Number((rate.livestock * 100).toFixed(2));
    const members = byTribe[tribe.name];
    const motif = TRIBE_EMBLEMS[tribe.name]?.motif;
    const showMotif = motif && motif.toLowerCase() !== tribe.epithet.toLowerCase();
    const share = totalPop ? (st.population / totalPop) * 100 : 0;
    const flockShare = totalLive ? (st.livestock / totalLive) * 100 : 0;
    const perFlock = st.livestock ? Math.round(st.population / st.livestock) : 0;
    // Choose a person by name only; the action review shows any actual
    // effects on the tribe without labelling the representative.
    const first=members[0];
    const roster=members.length>1
      ? `<fieldset class="rep-picker"><legend>${t('Select a person to send home')}</legend><div class="rep-name-grid">${members.map((p,n)=>`<label class="rep-name-card"><input type="radio" name="rep-${i}" data-rep-picker value="${escapeHtml(p.name)}" ${n===0?'checked':''}><span>${escapeHtml(p.name)}</span></label>`).join('')}</div></fieldset>`
      : first
        ? `<div class="tribe-person"><b>${escapeHtml(first.name)}</b></div>`
        : `<div class="report-empty">${t('No representative from this tribe walks with the camp.')}</div>`;
    const canSummon = (st.silver || 0) >= 6;
    const disclosure=(section,label,badge='')=>`<details class="tribe-disclosure" data-section="${section}" ${opened.has(tribe.name+':'+section)?'open':''}><summary><span>${t(label)}</span>${badge?`<b class="tribe-disclosure-count">${escapeHtml(badge)}</b>`:''}</summary><div class="tribe-disclosure-body">`;
    const closeDisclosure='</div></details>';
    const provisionCost='5 '+foodSentence('manna','provisions');
    const provisionShort=state.manna<5? `<small class="aid-shortfall">${t('Need {n} more',{n:5-state.manna})} ${foodSentence('manna','provisions')}</small>` : '';
    const flockShort=(st.silver||0)<12?`<small class="aid-shortfall">${t('Need {n} more',{n:12-(st.silver||0)})} ${t('silver')}</small>`:'';
    return `<section class="about-panel" data-dossier-tribe="${tribe.name}" role="tabpanel" id="aboutPanel-tribe-${i}" aria-labelledby="aboutTab-tribe-${i}" tabindex="0" hidden>` +
      `<div class="tribe-report tribe-summary">` +
        `<div class="tribe-report-head tribe-summary-head">${tribeBadge(tribe.name,48)}<div><h3>${t(tribeEpithetDisplay(tribe))}</h3><span>${t(tribeCampDisplay(tribe))}</span></div></div>` +
        `<div class="tribe-report-status" style="border-color:${tribeStatus.color}55;color:${tribeStatus.color}">` +
          `<b>${t(tribeStatus.label)}</b><span>${t(tribeStatus.text)}</span>` +
        `</div>` +
        `<div class="tribe-report-stats tribe-primary-stats">` +
          `<div><i class="dsr-icon" aria-hidden="true">${dsIcon('souls')}</i><span>${t(censusPopulationLabel())}</span><b>${censusPopulationText(st.population)}</b></div>` +
          `<div><i class="dsr-icon" aria-hidden="true">${dsIcon('flocks')}</i><span>${t("Flocks")}</span><b>${st.livestock.toLocaleString()}</b></div>` +
          `<div><i class="dsr-icon" aria-hidden="true">${dsIcon('unrest')}</i><span>${t('Unrest')}</span><b style="color:${unrestColor(st.unrest || 0)}">${Math.round(st.unrest || 0)}%</b></div>` +
          `<div><i class="dsr-icon" aria-hidden="true">${dsIcon('silver')}</i><span title="${t('Silver carried out of Egypt, plus this tribe’s share of raid spoils')}">${t("Tribe silver")}</span><b>${(st.silver || 0).toLocaleString()}</b></div>` +
        `</div>` +

        `<section class="tribe-aid-primary"><h4>${t('Aid {tribe}',{tribe:t(tribe.name)})}</h4>` +
        `<div class="aid-list tribe-aid-actions">` +
          `<button type="button" data-tribe-aid="${tribe.name}" data-aid="provisions" ${state.manna>=5?'':'disabled'}><b>${t('Share provisions')}</b><small>${provisionCost}</small>${provisionShort}</button>` +
          `<button type="button" data-tribe-aid="${tribe.name}" data-aid="flocks" ${(st.silver||0)>=12?'':'disabled'}><b>${t('Buy flocks')}</b><small>12 ${t('silver')} · +2 ${t('flocks')}</small>${flockShort}</button>` +
          (priesthoodReady() ? `<button type="button" data-tribe-aid="${tribe.name}" data-aid="blessing" ${state.leviBlessDay===state.day?'disabled':''}><b>${t("Levi's blessing")}</b><small>${t(state.leviBlessDay===state.day?'Available tomorrow':'Once a day')}</small></button>`:'') +
          `<button type="button" data-tribe-plan="work" data-plan-tribe="${tribe.name}" ${state.trial?'disabled':''}><b>${t('Assign crews')}</b><small>${t('Camp crews help reduce unrest.')}</small></button>` +
          `<button type="button" data-tribe-plan="harvest" data-plan-tribe="${tribe.name}" ${state.trial?'disabled':''}><b>${t('Share the harvest')}</b><small>${t('Keep supplies with households.')}</small></button>` +
        `</div></section>` +
        `<div class="tribe-disclosures">` +
        disclosure('growth','Conditions for growth') +
        `<div class="tribe-conditions">` +
          `<span class="${state.campFed ? 'ok' : 'bad'}"><i class="dsr-icon" aria-hidden="true">${dsIcon('fed')}</i>${t('Fed at dusk')} <b>${t(state.campFed ? 'Yes' : 'No')}</b></span>` +
          `<span class="${state.campWater > 0 ? 'ok' : 'bad'}"><i class="dsr-icon" aria-hidden="true">${dsIcon('water')}</i>${t('Camp water')} <b>${Math.round(state.campWater)}</b></span>` +
          `<span class="${state.faith >= 50 ? 'ok' : 'bad'}"><i class="dsr-icon" aria-hidden="true">${dsIcon('faith')}</i>${t('Faith')} <b>${Math.round(state.faith)}%</b></span>` +
          `<span class="${state.health >= 50 ? 'ok' : 'bad'}"><i class="dsr-icon" aria-hidden="true">${dsIcon('wellbeing')}</i>${t('Wellbeing')} <b>${Math.round(state.health)}</b></span>` +
        `</div>` +
        `<p class="tribe-growth">${t("Under current conditions, the estimated trend is")} ` +
          `<b>${populationTrend > 0 ? '+' : ''}${populationTrend}%</b> (${populationTrend > 0 ? '+' : ''}${Math.round(st.population * populationTrend / 100).toLocaleString()} ${t("souls) ·")} ` +
          `${t("flocks")} <b>${flockTrend > 0 ? '+' : ''}${flockTrend}%</b> (${flockTrend > 0 ? '+' : ''}${Math.round(st.livestock * flockTrend / 100).toLocaleString()}).` +
        `</p>` +
        closeDisclosure +
        disclosure('aid','Aid details') +

          `<p><b>${t('Share provisions')}</b> · ${foodSentence('From your manna basket —','From your provisions basket —')} ${state.manna} ${foodSentence("gathered today","stored")}. ${foodSentence('5 manna → their people. Unrest −10 · goodwill +1','5 provisions → their people. Unrest −10 · goodwill +1')}</p>` +
          `<p><b>${t('Buy flocks')}</b> · ${t('Treasury of {tribe}: {n} silver (Egypt’s spoils and raid shares)',{tribe:t(tribe.name),n:st.silver||0})}. ${t('12 silver → +2 flocks for their herds. Goodwill +1')}</p>` +
          (priesthoodReady()?`<p><b>${t("Levi's blessing")}</b> · ${t("Paid by Levi's house — costs you nothing")}. ${t('Unrest −12 · goodwill +2 · faith +1')}. ${t('Once a day')}</p>`:`<p>${t('Priestly aid becomes available after consecration.')}</p>`) +
          `<p>${t('Camp crews help reduce unrest.')} ${t('Choose what goes to the camp. Households use their food and water today and save building materials.')}</p>` +
        closeDisclosure +
        disclosure('representatives','Representatives in camp',String(members.length)) +
        `<p class="rep-note">${t('Speak with representatives in camp to strengthen faith. Choose a name to send home, or recruit another.')}</p>` +
        `<div class="tribe-people">${roster}</div>` +
        `<div class="rep-actions" role="group" aria-label="${escapeHtml(t('Representatives in camp'))}">` +
          `<button type="button" class="rep-btn rep-recall" data-rep-recall="${tribe.name}" data-rep-name="${escapeHtml(first?.name||'')}" aria-label="${escapeHtml(first?t('Send {name} home',{name:first.name}):t('Send home'))}" ${first?'':'disabled'}>${t('Send home')}</button>` +
          `<button type="button" class="rep-btn rep-summon" data-rep-summon="${tribe.name}" ${canSummon?'':'disabled'}>${t('Recruit · 6 silver')}</button></div>` +
        (canSummon ? '' : `<span class="aid-shortfall">${t("The treasury holds")} ${st.silver || 0} ${t("— raid spoils fill it")}</span>`) +
        `<details class="rep-explanation"><summary>${t('How representatives work')}</summary><p>${t('Approach a representative and press E or tap Offer counsel. Successful counsel strengthens the person’s commitment and Israel’s faith. Losing their support may increase unrest by up to 2 points. A new representative costs 6 tribal silver; their response to counsel is not guaranteed.')}</p></details>` +
        closeDisclosure +
        disclosure('statistics','Tribe statistics') +
        `<div class="tribe-report-stats tribe-extra-stats">` +
          `<div><i class="dsr-icon" aria-hidden="true">${dsIcon('share')}</i><span>${t("Share of Israel")}</span><b>${share.toFixed(1)}%</b></div>` +
          `<div><i class="dsr-icon" aria-hidden="true">${dsIcon('perFlock')}</i><span>${t("Souls per flock")}</span><b>${perFlock ? perFlock.toLocaleString() : '—'}</b></div>` +
          `<div><i class="dsr-icon" aria-hidden="true">${dsIcon('goodwill')}</i><span>${t("Goodwill")}</span><b>${st.goodwill || 0}/10</b></div>` +
        `</div>` +
        `<div class="tribe-report-meta"><span><i class="dsr-icon" aria-hidden="true">${dsIcon('encampment')}</i>${t("Encampment")} <b>${t(tribeCampDisplay(tribe))}</b></span><span><i class="dsr-icon" aria-hidden="true">${dsIcon('flocks')}</i>${t("Share of flocks")} <b>${flockShare.toFixed(1)}%</b></span><span><i class="dsr-icon" aria-hidden="true">${dsIcon('work')}</i>${t("Today's work")} <b>${roleSummaryForTribe(tribe.name)}</b></span></div>` +
        tribeBattleCollectionsHTML(tribe.name) +
        closeDisclosure +

        disclosure('story','Tribe story and Scripture') +
          (showMotif ? `<p class="tribe-motif">${t(tribe.name === 'Levi' && !priesthoodReady() ? 'Later emblem: priestly breastplate' : motif)}</p>` : '') +
          `<p>${t(tribeNoteDisplay(tribe))}</p>` +
        `<blockquote class="tribe-verse">“${t(tribe.verse)}”<span>${t(tribe.verseRef)} · ${I18N.locale==='es'?'Reina-Valera':I18N.locale==='he' && /[\u0590-\u05ff]/.test(t(tribe.verse))?'תנ״ך':I18N.locale==='ar' && /[\u0600-\u06ff]/.test(t(tribe.verse))?'فاندايك':'KJV'}</span></blockquote>` +
        closeDisclosure +
        `</div>` +
      `</div>` +
    `</section>`;
  }).join('');

  $('aboutTribeTotals').innerHTML = `${t("Souls of Israel")} <b>${censusPopulationText(totalPop)}</b><br>${t("Flocks")} <b>${totalLive.toLocaleString()}</b>`;
  selectAboutTab(activeAboutTab);
}
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function loadAppSettings(){
  mapRouteMode = 'midian'; // old/missing/corrupt settings use the Midian default
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    mapRouteMode = MannaJourneyGeography.normalize(saved.mapRouteMode);
    if(typeof setJourneyTouchMode==='function')setJourneyTouchMode(saved.journeyTouchMode);
    if (typeof saved.music === 'boolean') state.musicOn = saved.music;
    if (typeof MannaAudio!=='undefined'&&MannaAudio){MannaAudio.load(saved.audioMix);MannaAudio.renderSettings?.();}
    if (typeof saved.sfx === 'boolean') state.sfxOn = saved.sfx;
    if (typeof saved.haptics === 'boolean') state.haptics = saved.haptics;
    if (typeof saved.reducedMotion === 'boolean') state.reducedMotion = saved.reducedMotion;
    if (typeof saved.muted === 'boolean') state.muted = saved.muted;
    if (['system','full','quiet','off'].includes(saved.motionPreference)) motionPreference = saved.motionPreference;
    else if (['full','quiet','off'].includes(saved.motionMode)) motionPreference = saved.motionMode;
    else if (typeof saved.reducedMotion === 'boolean') motionPreference = saved.reducedMotion ? 'quiet' : 'full';
    if (saved.perfMode === 'auto' || saved.perfMode === 'on' || saved.perfMode === 'off') perfMode = saved.perfMode;
  } catch (_) {}
  // legacy flag kept in sync for old checks; state.reducedMotion = quiet or off
  state.reducedMotion = motionMode !== 'full';
  perfActive = perfMode === 'on';
  applyReducedMotion();
  applyPerfMode();
  updateMusicToggle();
  updateSettingsUI();
  paintTopIcons();
}
function saveAppSettings(){
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({
      music:state.musicOn, sfx:state.sfxOn, haptics:state.haptics,
      audioMix:typeof MannaAudio!=='undefined'&&MannaAudio?MannaAudio.preferences():undefined,
      reducedMotion:state.reducedMotion, motionMode, motionPreference, perfMode, muted:state.muted,
      mapRouteMode, journeyTouchMode:typeof journeyTouchMode==='undefined'?'tap':journeyTouchMode
    }));
  } catch (_) {}
}
function setMapRouteMode(value){
  mapRouteMode = MannaJourneyGeography.normalize(value);
  if(typeof resetJourneyAtlasCamera==='function')resetJourneyAtlasCamera();
  updateSettingsUI();
  saveAppSettings();
}
function applyReducedMotion(){
  motionMode = motionPreference === 'system' ? (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'quiet' : 'full') : motionPreference;
  state.reducedMotion = motionMode !== 'full';
  document.body.classList.toggle('reduced-motion', state.reducedMotion);
  document.body.classList.toggle('animations-off', motionMode === 'off');
}
function applyPerfMode(){
  const pr = perfActive ? 1 : Math.min(2, window.devicePixelRatio || 1);
  if (perfActive !== !!R3._perfOn){ R3._perfOn = perfActive; R3.setPixelRatio(pr); }
  resize(); // rebuilds both canvases at the right resolution
  if(typeof applyTerrainDetail==='function')applyTerrainDetail(perfActive);
  sunL.castShadow = !perfActive;
  sunL.shadow.mapSize.set(perfActive ? 512 : 2048, perfActive ? 512 : 2048);
  if (sunL.shadow.map) { sunL.shadow.map.dispose(); sunL.shadow.map = null; }
  R3.shadowMap.enabled = !perfActive;
  R3.shadowMap.needsUpdate = true;
  updateSettingsUI();
}
function setMotionMode(mode){
  motionPreference = ['system','full','quiet','off'].includes(mode) ? mode : 'system'; applyReducedMotion(); saveAppSettings(); updateSettingsUI();
}
function cyclePerfMode(){
  perfMode = perfMode === 'auto' ? 'on' : perfMode === 'on' ? 'off' : 'auto';
  if (perfMode !== 'auto') perfActive = perfMode === 'on';
  perfLowStreak = perfHighStreak = 0; applyPerfMode(); saveAppSettings();
}
/* Auto engages after two slow samples but restores expensive effects only
   after ten consecutive strong samples. Avoid toggling every other second
   on borderline hardware; manual On/Off remains immediate. */
function performanceQualityStep(active,fps,low=0,high=0){
  if(!active){low=fps<24?low+1:0;return low>=2?{active:true,low:0,high:0}:{active:false,low,high:0};}
  high=fps>=45?high+1:0;return high>=10?{active:false,low:0,high:0}:{active:true,low:0,high};
}
function perfFrame(dt){
  perfFpsAcc += dt; perfFpsFrames++; perfFpsTimer += dt;
  if (perfFpsTimer >= 1){
    perfFpsShown = Math.round(perfFpsFrames / Math.max(0.001, perfFpsTimer));
    perfFpsTimer = 0; perfFpsFrames = 0; perfFpsAcc = 0;
    const fpsEl = $('perfFps');
    if (fpsEl){
      const note = perfActive ? (perfMode === 'auto' ? ' · on (auto)' : ' · on') : '';
      fpsEl.textContent = `${perfFpsShown} fps${note}`;
      fpsEl.style.color = perfFpsShown < 24 ? '#f87171' : perfActive ? '#f6c453' : '#f6e9d0';
    }
    if (perfMode === 'auto'){
      const decision=performanceQualityStep(perfActive,perfFpsShown,perfLowStreak,perfHighStreak);
      perfLowStreak=decision.low;perfHighStreak=decision.high;
      if(perfActive!==decision.active){
        perfActive=decision.active;applyPerfMode();
        if(perfActive)say(t('High performance on — keeping the frame rate smooth.'));
      }
    }
  }
}
const ICON_SPEAKER = SVG(`<path d="M4 9.5v5h4l5 4.5V5L8 9.5z" fill="#2b1a0c"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" stroke="#2b1a0c" stroke-width="1.7" fill="none" stroke-linecap="round"/>`);
const ICON_MUTED = SVG(`<path d="M4 9.5v5h4l5 4.5V5L8 9.5z" fill="#2b1a0c"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="#e0584a" stroke-width="2" stroke-linecap="round"/>`);
const ICON_GEAR = SVG(`<path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z" fill="#2b1a0c" stroke="#2b1a0c" stroke-width="1.4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1" stroke="#2b1a0c" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="12" r="1.6" fill="#2b1a0c"/>`);

function updateSettingsUI(){
  const pairs = [
    ['setMusic', state.musicOn ? 'On' : 'Off'],
    ['setSfx', state.sfxOn !== false ? 'On' : 'Off'],
    ['setHaptics', state.haptics ? 'On' : 'Off'],
    ['setPerf', perfMode === 'auto' ? (perfActive ? 'Auto · on' : 'Auto') : perfMode === 'on' ? 'On' : 'Off'],
  ];
  for (const [id, label] of pairs){
    const el = $(id);
    if (el) { el.textContent = t(label); if (['setMusic','setSfx','setHaptics'].includes(id)) el.setAttribute('aria-pressed',String(label==='On')); }
  }
  for (const id of ['setLang']) {
    const language = $(id);
    if (language) language.value = I18N.locale;
  }
  const motion=$('setMotion');if(motion)motion.value=motionPreference;
  const touch=$('setJourneyTouchMode');if(touch&&typeof journeyTouchMode!=='undefined')touch.value=journeyTouchMode;
  const pace=$('setGamePace');if(pace)pace.value=String(state.speed);
  const route = $('setRouteMode');
  if (route) route.value = mapRouteMode;
  const full = $('setFullscreen');
  if (full) full.textContent = t(document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen');
  const mute = $('btnMute');
  if (mute) mute.innerHTML = state.muted ? ICON_MUTED : ICON_SPEAKER;
  const gear = $('btnSettings');
  if (gear && !gear.querySelector('svg')) gear.insertAdjacentHTML('afterbegin', ICON_GEAR);
}
function paintTopIcons(){
  /* Labels live in the HTML; the painter only supplies the hand-drawn SVG. */
  const icons = {
    btnPause: SVG(`<rect x="6" y="4.5" width="4" height="15" rx="1.2" fill="#2b1a0c"/><rect x="14" y="4.5" width="4" height="15" rx="1.2" fill="#2b1a0c"/>`),
    /* Folded wilderness map: zig-zag sheet, fold lines, dashed route, an X. */
    btnMap: SVG(`<g fill="none" stroke="#2b1a0c" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">
      <path d="M3 4.8l6 1.9 6-1.9 6 1.9v13.6l-6-1.9-6 1.9-6-1.9z"/>
      <path d="M9 6.7v13.6M15 4.8v13.6" stroke-width="1.5"/>
      <path d="M5.4 8.3c.4-1.5 2.3-1.8 3.1-.4.9 1.5 1.1 3.4 2.6 4.4 1.3.9 2.9.6 3.9 1.5" stroke-width="1.5" stroke-dasharray="2.3 2.2"/>
      <path d="M17.6 15.9l2.2 2.2M19.8 15.9l-2.2 2.2" stroke-width="1.7"/>
    </g>`),
    btnAbout: SVG(`<circle cx="12" cy="12" r="9.2" fill="none" stroke="#2b1a0c" stroke-width="1.8"/><circle cx="12" cy="7.6" r="1.5" fill="#2b1a0c"/><rect x="10.9" y="10.4" width="2.2" height="7" rx="1" fill="#2b1a0c"/>`),
    btnSettings: ICON_GEAR
  };
  for (const [id, svg] of Object.entries(icons)){
    const el = $(id);
    if (el && !el.querySelector('svg')) el.insertAdjacentHTML('afterbegin', svg);
  }
  const mute = $('btnMute');
  if (mute && !mute.querySelector('svg')) mute.insertAdjacentHTML('afterbegin', state.muted ? ICON_MUTED : ICON_SPEAKER);
}

function playSfx(name,vol=.45){
  if(state.muted||state.sfxOn===false)return;
  if(typeof MannaAudio!=='undefined'&&MannaAudio)MannaAudio.effect(name,SFX[name],vol);
}

function haptic(ms){
  if (!state.haptics || !navigator.vibrate) return;
  try { navigator.vibrate(ms); } catch (_) {}
}

let screenWakeOn = false;
let screenWakeSentinel = null;
function releaseScreenWake(){
  screenWakeOn = false;
  const sentinel = screenWakeSentinel;
  screenWakeSentinel = null;
  if (sentinel && !sentinel.released) sentinel.release().catch(() => {});
}
async function syncScreenWake(){
  const want = !document.hidden && (state.mode === 'raid' || !!state.trial || state.mode === 'station' || raiders.length > 0);
  if (want === screenWakeOn) return;
  screenWakeOn = want;
  if (!want){ releaseScreenWake(); return; }
  if (!navigator.wakeLock || typeof navigator.wakeLock.request !== 'function') return;
  try {
    const sentinel = await navigator.wakeLock.request('screen');
    if (!screenWakeOn || document.hidden){ sentinel.release().catch(() => {}); return; }
    screenWakeSentinel = sentinel;
    sentinel.addEventListener('release', () => { if (screenWakeSentinel === sentinel) screenWakeSentinel = null; });
  } catch (_) {}
}

function setMuted(muted){
  state.muted = muted;
  if (typeof MannaReading !== 'undefined') MannaReading.refresh();
  applyMusic();
  updateSettingsUI();
  saveAppSettings();
  const pauseBtn = $('pauseMute');
  if (pauseBtn) pauseBtn.textContent = t(muted ? 'Unmute audio' : 'Mute audio');
}

function applyMusic(){
  if(typeof MannaAudio!=='undefined'&&MannaAudio)MannaAudio.step(0,true);
}

function updateMusicToggle(){
  for (const id of ['musicToggle','creditsMusicToggle']){
    const btn = $(id);
    if (btn) btn.textContent = t(state.musicOn ? 'Music: On' : 'Music: Off');
  }
  updateSettingsUI();
}

function startMusic(){
  // Actual playback starts only from a trusted pointer/key activation.
  if(typeof MannaAudio!=='undefined'&&MannaAudio)MannaAudio.step(.016);
  updateMusicToggle();
}

function revealAround(x,y,r){
  const x0 = Math.max(0,Math.floor(x-r)), x1 = Math.min(N-1,Math.ceil(x+r));
  const y0 = Math.max(0,Math.floor(y-r)), y1 = Math.min(N-1,Math.ceil(y+r));
  for (let i=x0;i<=x1;i++) for (let j=y0;j<=y1;j++)
    if (Math.hypot(i-x,j-y) <= r) state.explored.add(i*1000+j);
}

function findFreeNear(cx,cy,r){
  for (let i=0;i<24;i++){
    const a = rnd()*Math.PI*2, d = 2 + rnd()*r;
    const x = cx + Math.cos(a)*d, y = cy + Math.sin(a)*d;
    if (!blocked(x,y)) return {x,y};
  }
  return null;
}

