/* ------------------------- wilderness trials ------------------------- */

function cloneValue(value){
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function captureTrialSnapshot(){
  return {
    state: cloneValue(state),
    structures: structures.map(s => ({ ...s })),
    raiders: raiders.map(r => ({ ...r })),
    manna: manna.map(m => ({ ...m })),
    people: people.map(p => ({ ...p })),
    woodNodes: woodNodes.map(n => ({ ...n })),
    rockNodes: rockNodes.map(n => ({ ...n })),
    felled: [...felled],
    camX, camY
  };
}

function restoreTrialSnapshot(snap){
  if (!snap) return;
  Object.assign(state, snap.state);
  state.explored = new Set(snap.state.explored || []);
  state.visited = new Set(snap.state.visited || []);
  state.keys = {}; state.trial = null; state.layoutEdit = null; state.layoutUndo = []; state.layoutRedo = [];
  structures = snap.structures.map(s => ({ ...s }));
  raiders = snap.raiders.map(r => ({ ...r }));
  manna = snap.manna.map(m => ({ ...m }));
  tentFires = [];
  people = snap.people.map(p => ({ ...p }));
  woodNodes = snap.woodNodes.map(n => ({ ...n }));
  rockNodes = (snap.rockNodes || []).map(n => ({ ...n }));
  if ((snap.felled || []).join() !== [...felled].join()) markRebuild();
  felled = new Set(snap.felled || []);
  camX = snap.camX; camY = snap.camY;
  state.mode = 'playing';
  state.raidDefense = null; state.buildMode = null; state.defenseDraft = null; state.defenseSelection=null; state.recentDefense=null; state.clickMode = 'walk'; state.mouseWorld = null;
  $('trialPanel').hidden = true;
  $('buildBanner').hidden = true;
  $('raidOverlay').classList.remove('open');
  $('trialResultOverlay').classList.remove('open');
  updateHud(true);
}

function renderTrialPanel(){
  const tr = state.trial;
  const panel = $('trialPanel');
  if (!tr){ panel.hidden = true; return; }
  const step = tr.def.steps[tr.step];
  panel.hidden = false;
  $('trialTitle').textContent = t(tr.def.title);
  $('trialStepNum').textContent = Math.min(tr.step + 1, tr.def.steps.length);
  $('trialStepTotal').textContent = tr.def.steps.length;
  $('trialText').textContent = step ? t(step.text) : t('Trial complete.');
}

function openTrials(){
  if (state.trial) return;
  $('pauseOverlay').classList.remove('open');
  $('menuOverlay').classList.remove('open');
  document.body.classList.remove('menu-open');
  $('trialList').innerHTML = TRIALS.map((def, i) =>
    `<button class="trial-card" data-trial="${i}"><b>${t(def.title)}</b><span>${t(def.text)}</span><em>${t(def.tag)}</em></button>`
  ).join('');
  state.mode = 'trials';
  $('trialsOverlay').classList.add('open');
}
function closeTrials(){
  $('trialsOverlay').classList.remove('open');
  if (state.mode === 'trials') state.mode = state.started ? 'playing' : 'menu';
  if (state.mode === 'menu'){
    $('menuOverlay').classList.add('open');
    document.body.classList.add('menu-open');
  }
}
function startTrial(index){
  const def = TRIALS[index];
  if (!def) return;
  if (state.mode === 'menu') startGame();
  else if (state.mode === 'paused') closePause();
  const snapshot = captureTrialSnapshot();
  const setup = def.setup;
  state.mode = 'playing';
  state.trial = { def, step:0, snapshot, counsels:0, base:{ raidLog:state.raidLog.length, manna:state.manna, structures:structures.length } };
  state.day = setup.day; state.hour = setup.hour; state.stationIndex = setup.stationIndex;
  state.visited = new Set(STATIONS.slice(0, setup.stationIndex).map((s2,i) => i));
  state.health = setup.health; state.wellbeingHistory = []; state.hunger = setup.hunger; state.hydration = setup.hydration;
  state.warmth = setup.warmth; state.stamina = setup.stamina; state.faith = setup.faith;
  state.manna = setup.manna; state.departureProvisions = 0; state.campWater = setup.campWater; state.wood = setup.wood; state.wool = setup.wool ?? 0; state.silver = setup.silver;
  state.waterskin = 0; state.sick = 0; state.rot = 0; state.calf = 0;
  state.raidSpawned = false; state.raidDefense = null; state.buildMode = null; state.defenseDraft = null; state.defenseSelection=null; state.recentDefense=null; state.clickMode = 'walk'; state.layoutEdit = null; state.layoutUndo = []; state.layoutRedo = [];
  state.tutorialStep = -1; $('tutorialPanel').hidden = true;
  structures = setup.structures.map(s => ({ kind:s.kind, x:s.x, y:s.y, s:1 }));
  raiders = []; manna = []; particles = []; pops = []; flights = [];
  state.player = { x:CAMP.x, y:CAMP.y, tx:null, ty:null, moving:false };
  placePlayerAtCamp();
  people.forEach(p => {
    p.x = p.hx; p.y = p.hy; p.wx = p.hx; p.wy = p.hy; p.t = 0;
    p.carry = 0; p.hoard = 0; p.woodCarry = 0; p.task = 'idle'; p.target = null;
    p.trait = p.baseTrait || p.trait; p.work = 0; p.stuck = 0; p.counselCd = 0; p.sick = false;
  });
  state.sick = 0;
  beginMonthTracking(); beginYearTracking();
  state.explored = new Set(); camX = 0; camY = 0;
  revealAround(CAMP.x, CAMP.y, 6);
  $('trialsOverlay').classList.remove('open');
  $('shareOverlay').classList.remove('open');
  $('campOverlay').classList.remove('open');
  $('trialResultOverlay').classList.remove('open');
  document.body.classList.remove('menu-open');
  if (def.spawnRaid) spawnRaid();
  renderTrialPanel();
  say(`${t('Trial')}: ${t(def.title)}. ${t(def.steps[0].text)}`);
  updateHud(true);
}

function updateTrial(){
  const tr = state.trial;
  if (!tr) return false;
  const step = tr.def.steps[tr.step];
  if (!step) return false;
  if (step.check(tr)){
    tr.step++;
    if (tr.step >= tr.def.steps.length){ finishTrial(true); return true; }
    renderTrialPanel(); playSfx('coins', 0.2); say(`${t('Trial step complete.')} ${t(tr.def.steps[tr.step].text)}`);
  }
  return false;
}

function finishTrial(success){
  const tr = state.trial;
  if (!tr) return;
  const title = t(tr.def.title);
  restoreTrialSnapshot(tr.snapshot);
  $('trialResultKicker').textContent = t(success ? 'Trial complete' : 'Trial left');
  $('trialResultTitle').textContent = t(success ? title : 'The journey waits');
  $('trialResultText').textContent = success
    ? t('You completed {title}. The lesson is yours; the real camp is exactly as you left it.', { title })
    : t('You left {title}. The real camp is exactly as you left it.', { title });
  $('trialResultOverlay').classList.add('open');
  playSfx(success ? 'coins' : 'click', 0.35);
}

function leaveTrial(silent){
  const tr = state.trial;
  if (!tr) return;
  restoreTrialSnapshot(tr.snapshot);
  if (!silent) say(t('Trial left. The journey is unchanged.'));
  $('trialResultOverlay').classList.remove('open');
}

function tutorialTarget(){
  if (state.tutorialStep < 0) return null;
  const step = state.tutorialStep;
  if (step === 0){
    let best = null, bd = 1e9;
    for (const m of manna){ const d = Math.hypot(m.x-state.player.x, m.y-state.player.y); if (d < bd){ bd = d; best = m; } }
    return best || { x:CAMP.x, y:CAMP.y };
  }
  if (step === 1){
    let best = null, bd = 1e9;
    for (const t of waterTiles){ const d = Math.hypot(t.x-state.player.x, t.y-state.player.y); if (d < bd){ bd = d; best = t; } }
    return best || { x:CAMP.x, y:CAMP.y };
  }
  if (step === 2){
    let best = null, bd = 1e9;
    for (const c of people){ if (c.trait !== 'murmurer' && c.trait !== 'lazy') continue; const d = Math.hypot(c.x-state.player.x, c.y-state.player.y); if (d < bd){ bd = d; best = c; } }
    return best || { x:CAMP.x, y:CAMP.y };
  }
  if (step === 3 || step === 5) return currentStation();
  if (step === 4) return { x:CAMP.x, y:CAMP.y };
  return null;
}

function drawTutorialHint(t){
  if (state.tutorialStep < 0) return;
  const target = tutorialTarget();
  if (!target) return;
  const p = W2S(target.x, target.y);
  if (p.x < -50 || p.x > W+50 || p.y < -50 || p.y > H+50) return;
  const pulse = 0.5 + 0.5*Math.sin(t*4);
  g.save();
  g.strokeStyle = `rgba(242,204,107,${0.45 + 0.35*pulse})`;
  g.lineWidth = 2;
  g.beginPath(); g.ellipse(p.x, p.y+1, 18 + pulse*4, 8 + pulse*2, 0, 0, Math.PI*2); g.stroke();
  g.fillStyle = '#f2cc6b';
  g.beginPath();
  g.moveTo(p.x, p.y-28); g.lineTo(p.x+5, p.y-36); g.lineTo(p.x-5, p.y-36); g.closePath(); g.fill();
  g.restore();
}

function buildFixList(){
  const fixes = [];
  const req = stationRequirements();
  const waterNeed = Math.max(18, req.water);
  if (state.campWater < waterNeed) fixes.push(t("Refill camp water ({now}/{need}) by assigning water crews at muster.",{now:Math.round(state.campWater),need:waterNeed}));
  const quota = dailyQuota();
  if (state.manna < quota) fixes.push(foodSentence("Gather {n} more manna before dusk (daily quota {quota}).","Provisions are {n} short of the daily quota ({quota}).",{n:quota-state.manna,quota}));
  if (state.faith < Math.max(50, req.faith)) fixes.push(t("Restore faith to {n}% — counsel murmurers, tithe, or pray at the campfire.",{n:Math.max(50,req.faith)}));
  if (state.sick > 0) fixes.push(t("Tend {n} sick citizens — warm them at the campfire.",{n:state.sick}));
  const hoard = totalHoard();
  if (hoard > 0) fixes.push(t("Discipline or counsel {n} hoarded manna before it rots at midnight.",{n:hoard}));
  if (state.wood < costOf('tower').wood) fixes.push(t("Gather acacia wood for defenses. A watchtower costs {cost}.",{cost:costLabel('tower')}));
  if (!structures.some(s => s.kind === 'tower')) fixes.push(t("Build sentry posts or a watchtower before the next night raid (Camp → Build)."));
  if (currentStation() && !canEnterStation()) fixes.push(foodSentence("The next station needs {m} manna, {w} water and {f}% faith.","The next station needs {m} provisions, {w} water and {f}% faith.",{m:req.manna,w:req.water,f:req.faith}));
  const restless = TRIBES.filter(t => (state.tribeStats[t.name]?.unrest || 0) >= 55);
  if (restless.length) fixes.push(t("Restless tribes: {list} — give them camp or watch crews and keep the camp fed.",{list:restless.map(tr=>`${tr.name} ${Math.round(state.tribeStats[tr.name].unrest)}%`).join(', ')}));
  if (!fixes.length) fixes.push(t("The camp is stable. Keep following the pillar and gathering surplus."));
  return fixes.slice(0, 7);
}

/* What each offender says when their matter comes before the elders. The
   line is picked deterministically from the person's index, so the same
   person always speaks the same words across re-renders. */
const TRIAL_LINES = {
  murmurer: [
    '“Why must our people labour while others rest? The burden is not shared equally.”',
    '“The wells are far and the flasks are few. Were we brought out to die of thirst?”',
    '“We ate nothing but manna again today. Where is the meat of Egypt?”',
    '“The march never ends. When do the people ever rest?”'
  ],
  hoard: [
    '“I kept back a little against the morrow. Is that a crime before the Lord?”',
    '“My children were hungry, so I hid more than my share. Who would not?”',
    '“The worms found my store. I confess it — but the fear was honest.”'
  ],
  idle: [
    '“My hands are stiff from the march. Give me one day more to rest.”',
    '“The work was counted and I was not. Let another bear it.”',
    '“I stood apart today. Tomorrow I will stand with the crews again.”'
  ]
};
function trialLine(o){
  const set = o.hoard > 0 ? TRIAL_LINES.hoard : o.trait === 'murmurer' ? TRIAL_LINES.murmurer : TRIAL_LINES.idle;  return t(set[o.index % set.length]);
}
/* One discipline case as a narrative event card. The four responses keep the
   same data attributes as the old buttons, so disciplineOffender still acts. */
/* Verdicts answered at the morning muster: each stays on screen with its
   outcome until the player taps the card to dismiss it. Cleared when the
   day begins. */
let musterCaseVerdicts = [];
function dismissMusterCaseVerdict(index){
  musterCaseVerdicts = musterCaseVerdicts.filter(v => v.index !== index);
}
function clearMusterCaseVerdicts(){
  musterCaseVerdicts = [];
}
function campDisciplineIcon(kind){
  const paths={
    punish:'<path d="M12 3v17M5 6h14M6 6l-4 8h8L6 6m12 0-4 8h8l-4-8M8 21h8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    assign:'<path d="M5 4h14v16H5z" fill="currentColor" opacity=".2"/><path d="M8 9l2 2 5-5M8 15h8M8 18h8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    counsel:'<path d="M3 4h18v12h-8l-5 5v-5H3z" fill="currentColor" opacity=".22"/><path d="M3 4h18v12h-8l-5 5v-5H3zM7 9h10M7 12h6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    forgive:'<path d="M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6z" fill="currentColor" opacity=".24"/><path d="M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    faith:'<path d="M12 3c1 5 6 7 5 12a5 5 0 0 1-10 0c0-3 3-5 5-12z" fill="currentColor" opacity=".8"/>',
    health:'<path d="M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6z" fill="currentColor" opacity=".24"/><path d="M6 12h4l2-4 2 7 2-3h2" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    order:'<path d="m12 2 8 3v7c0 5-5 8-8 10-3-2-8-5-8-10V5z" fill="currentColor" opacity=".28"/><path d="m7 12 3 3 7-7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    stamina:'<path d="m13 2-9 12h7l-1 8 10-13h-7z" fill="currentColor" opacity=".75"/>'
  };
  return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(paths[kind]||paths.order)+'</svg>';
}
function campDisciplineEffectsHTML(effects){
  if(!effects)return '';
  const labels={faith:'Faith',health:'Moses’ health',order:'Order',stamina:'Moses’ stamina'};
  const rows=Object.keys(labels).filter(k=>Number.isFinite(effects[k])&&effects[k]!==0).map(k=>{
    const delta=effects[k];return '<span class="'+(delta>0?'story-up':'story-down')+'">'+campDisciplineIcon(k)+escapeHtml(t(labels[k])+' '+(delta>0?'+':'')+delta)+'</span>';
  });
  return '<div class="trial-effects">'+(rows.join('')||'<span>'+t('No recorded changes')+'</span>')+'</div>';
}
/* The settled case as a verdict card: same face as the question, but the
   response buttons give way to what Moses decided. */
function trialVerdictHTML(v){
  const color = TRAITS[v.trait] ? TRAITS[v.trait].color : '#cbb894';
  return `<div class="trial-event trial-verdict dismissible-notice" data-verdict="${v.index}" title="${t('Tap to dismiss')}">` +
      `<div class="trial-event-head"><span class="trial-kicker">${t('The matter is settled')}</span>` +
        `<span class="trial-where">${t('The camp of {tribe} · morning', { tribe: v.tribe })}</span></div>` +
      `<div class="trial-person">${tribeBadge(v.tribe, 20)}<span><b style="color:${color}">${v.name}</b> ${t('— verdict')}</span></div>` +
      `<div class="trial-verdict-line">${t(v.result)}</div>` +
      campDisciplineEffectsHTML(v.effects) +
      `<button type="button" class="notice-close" aria-label="${escapeHtml(t('Close'))}">×</button>` +
    `</div>`;
}
function trialEventHTML(o){
  const kind = o.hoard > 0 ? t('was found hoarding manna') : o.trait === 'murmurer' ? t('has raised a complaint') : t('has stood apart from the labour');
  const color = TRAITS[o.trait] ? TRAITS[o.trait].color : '#cbb894';
  return `<div class="trial-event">` +
      `<div class="trial-event-head"><span class="trial-kicker">${t('A matter before the elders')}</span>` +
        `<span class="trial-where">${t('The camp of {tribe} · morning', { tribe: o.tribe })}</span></div>` +
      `<div class="trial-person">${tribeBadge(o.tribe, 20)}<span><b style="color:${color}">${o.name}</b> ${kind}</span></div>` +
      `<blockquote class="trial-quote">${trialLine(o)}</blockquote>` +
      `<div class="trial-ask">${t('How will you respond?')}</div>` +
      `<div class="trial-responses">` +
        `<button class="trial-resp punish" data-offender="${o.index}" data-action="punish" title="${t('Punish: restores order, costs a little health')}"><b>${t('Punish')}</b><i>${t('Restore order through discipline.')}</i><em>${t('Faith rises; Moses loses a little health')}</em></button>` +
        `<button class="trial-resp counsel" data-offender="${o.index}" data-action="counsel" title="${t('Counsel: may reform them, may fail')}"><b>${t('Counsel')}</b><i>${t('Hear the complaint and offer guidance.')}</i><em>${t('Costs energy; may restore faith or be refused')}</em></button>` +
        `<button class="trial-resp assign" data-offender="${o.index}" data-action="assign" title="${t('Assign: puts a laggard to work')}"><b>${t('Assign')}</b><i>${t('Give the tribe additional responsibilities.')}</i><em>${t('Resolves the immediate problem; costs energy')}</em></button>` +
        `<button class="trial-resp forgive" data-offender="${o.index}" data-action="forgive" title="${t('Forgive: mercy, but the offence may return')}"><b>${t('Forgive')}</b><i>${t('Show mercy and restore harmony.')}</i><em>${t('Health recovers slightly; faith may fall and the matter may return')}</em></button>` +
      `</div></div>`;
}
function buildOffenders(limit){
  const list = [];
  people.forEach((p, i) => {
    if (p.hoard > 0 || p.trait === 'murmurer' || (p.trait === 'lazy' && p.gatheredMonth === 0)){
      list.push({
        index: i,
        name: p.name || p.tribe,
        tribe: p.tribe,
        trait: p.trait,
        hoard: p.hoard || 0
      });
    }
  });
  return list.slice(0, limit == null ? 8 : limit);
}

function buildMonthReport(){
  const tracking = state.monthTracking || { population: totalPopulation(), livestock: totalLivestock(), faith: state.faith, health: state.health, stations: (state.trial ? state.stationIndex : journeyReachedCount()), mannaGathered: 0, waterDrawn: 0, woodGathered: 0, raids: 0, raidersDefeated: 0, stolen: 0, attacks: 0, defenseWins: 0, defenseLosses: 0, flocksLost: 0, daysFed: 0, daysShort: 0 };
  const popNow = totalPopulation();
  const liveNow = totalLivestock();
  const popDiff = popNow - tracking.population;
  const liveDiff = liveNow - tracking.livestock;
  const stations = Math.max(0, (state.trial ? state.stationIndex : journeyReachedCount()) - (tracking.stations || 0));
  const successes = [];
  const failures = [];

  const daysFed = tracking.daysFed || 0;
  const daysShort = tracking.daysShort || 0;
  if (daysFed >= DAYS_PER_MONTH) successes.push(t("The camp was fed and watered on all {n} days.",{n:DAYS_PER_MONTH}));
  else {
    if (daysFed) successes.push(t("The camp was fed on {fed}/{n} days.",{fed:daysFed,n:DAYS_PER_MONTH}));
    failures.push(t("Provisions ran short on {short}/{n} days.",{short:daysShort,n:DAYS_PER_MONTH}));
    if (state.lastFoodShort) failures.push(t("{n} households went hungry at the last dusk.",{n:state.lastFoodShort}));
    if (state.lastWaterShort) failures.push(t("The camp was short {n} water at the last dusk.",{n:state.lastWaterShort}));
  }
  if (tracking.mannaGathered) successes.push(t("Manna gathered: {n}.",{n:tracking.mannaGathered}));
  if (tracking.waterDrawn) successes.push(t("Water carried to camp: {n}.",{n:tracking.waterDrawn}));
  if (tracking.woodGathered) successes.push(t("Acacia wood gathered: {n}.",{n:tracking.woodGathered}));
  if (tracking.stoneGathered) successes.push(t("Stone collected: {n}.",{n:tracking.stoneGathered}));
  if (tracking.migrations) successes.push(t("The camp packed up and moved to fresh ground {n} times.",{n:tracking.migrations}));
  if (tracking.battles){
    if (tracking.battlesWon) successes.push(t("Battles won against the foes of Israel: {n}.",{n:tracking.battlesWon}));
    if (tracking.battlesLost) failures.push(t("Battles lost: {n}.",{n:tracking.battlesLost}));
  }
  if (tracking.attacks || tracking.raids){
    if (tracking.attacks) successes.push(t("Raiders attacked on {n} nights.",{n:tracking.attacks}));
    if (tracking.raidersDefeated) successes.push(t("Raiders defeated: {n}.",{n:tracking.raidersDefeated}));
    if (tracking.defenseWins) successes.push(t("Defenses won: {n}.",{n:tracking.defenseWins}));
    if (tracking.defenseLosses) failures.push(t("Defenses lost: {n}.",{n:tracking.defenseLosses}));
    if (tracking.stolen) failures.push(t("{n} manna stolen by raiders.",{n:tracking.stolen}));
    if (tracking.flocksLost) failures.push(t("{n} flocks lost or stolen.",{n:tracking.flocksLost}));
  }
  if(tracking.campCareJudgements)failures.push(t('{n} simulated plagues followed persistent neglect of Camp duties.',{n:tracking.campCareJudgements}));
  if (tracking.tribeRebellions) failures.push(t("{n} tribal rebellions broke out.",{n:tracking.tribeRebellions}));
  if (state.monthTracking && Array.isArray(state.monthTracking.fatigued) && state.monthTracking.fatigued.length){
    const names = state.monthTracking.fatigued.join(', ');
    failures.push(t("Worn out without rotation: {names}. Give camp or watch crews, then rest.",{names}));
  }
  if (stations) successes.push(t("Stations reached: {n}.",{n:stations}));
  if (popDiff > 0) successes.push(t("Population grew by {pop}; flocks {flocks}.",{pop:popDiff.toLocaleString(),flocks:(liveDiff>=0?'+':'')+liveDiff.toLocaleString()}));
  else if (popDiff < 0) failures.push(t("Population fell by {pop}; flocks {flocks}.",{pop:Math.abs(popDiff).toLocaleString(),flocks:liveDiff}));
  if (state.sick > 0) failures.push(t("{n} citizens are sick.",{n:state.sick}));
  const hoard = totalHoard();
  if (hoard > 0) failures.push(t("{n} manna was hoarded; worms and disease follow.",{n:hoard}));
  const faithDiff = state.faith - tracking.faith;
  if (faithDiff < -1) failures.push(t("Faith fell from {old}% to {now}%.",{old:Math.round(tracking.faith),now:Math.round(state.faith)}));
  else if (faithDiff > 1) successes.push(t("Faith rose to {n}%.",{n:Math.round(state.faith)}));
  if (state.health < tracking.health - 2) failures.push(t("Wellbeing fell from {old} to {now}.",{old:Math.round(tracking.health),now:Math.round(state.health)}));
  /* The five camp condition tracks after this week's resolution. */
  const tk = state.weekly && window.MannaWeekly ? MannaWeekly.serialize(state.weekly).tracks : null;
  if (tk){
    const lab = { health:'Health', food:'Food', water:'Water', faith:'Faith', order:'Order' };
    successes.push(t("Camp condition — {list}.",{list:Object.entries(tk).map(([k,v])=>`${t(lab[k])} ${Math.round(v)}`).join(' · ')}));
    for (const [key, value] of Object.entries(tk)){
      if (value <= 20) failures.push(t("{label} is at {n} — the camp cannot bear another failing week.",{label:t(lab[key]),n:Math.round(value)}));
      else if (value < 40) failures.push(t("{label} sits low at {n}.",{label:t(lab[key]),n:Math.round(value)}));
    }
  }
  const restless = TRIBES.filter(t => (state.tribeStats[t.name]?.unrest || 0) >= 55);
  if (restless.length) failures.push(t("Restless tribes: {list}.",{list:restless.map(tr=>`${tr.name} (${Math.round(state.tribeStats[tr.name].unrest)}%)`).join(', ')}));
  else if (TRIBES.every(t => (state.tribeStats[t.name]?.unrest || 0) < 25)) successes.push(t("All twelve tribes are content with their work."));

  if (!successes.length) successes.push(t("The camp endured the month, but nothing notable was achieved."));
  if (!failures.length) failures.push(t("No major failures this month."));

  let annual = '';
  if (monthOfYear() === 12 && state.yearTracking){
    const y = state.yearTracking;
    annual = t("Year {year} complete: {m} manna gathered · {w} water carried · {fed}/12 months fed · {defeated}/{raids} raiders defeated · {stolen} manna stolen · {flocks} flocks lost · {rebellions} tribal rebellions.",{year:yearOfMonth(),m:y.mannaGathered,w:y.waterDrawn,fed:y.monthsFed,defeated:y.raidersDefeated,raids:y.raids,stolen:y.stolen,flocks:y.flocksLost||0,rebellions:y.tribeRebellions||0});
  }

  return {
    year: yearOfMonth(),
    month: monthOfYear(),
    nextYear: yearOfMonth(state.day + 1),
    nextMonth: monthOfYear(state.day + 1),
    successes, failures,
    fixes: buildFixList(),
    tracks: tk ? { ...tk } : null,
    offenders: state.monthOffenders || buildOffenders(),
    annual,
    summary: {
      population: popNow,
      livestock: liveNow,
      faith: state.faith,
      campWater: state.campWater,
      manna: state.manna,
      stations: (state.trial ? state.stationIndex : journeyReachedCount()),
      tracks: tk ? { ...tk } : null
    }
  };
}

function renderReportOffenders(report){
  const el = $('reportOffenders');
  if (!el) return;
  if (!report.offenders.length){
    el.innerHTML = `<div class="report-empty">${t('No open offenses this month.')}</div>`;
    return;
  }
  el.innerHTML = report.offenders.map(o => {
    const trait = TRAITS[o.trait] || TRAITS.ordinary;
    const why = o.hoard > 0 ? t('hoarded {n} manna', { n: o.hoard }) : o.trait === 'murmurer' ? t('murmuring against Moses') : t('refusing work');
    const head = `<div class="report-person">${tribeBadge(o.tribe, 30)}<div class="report-person-text"><div><b style="color:${trait.color}">${escapeHtml(o.name)}</b> <span>${t('of {tribe}', { tribe: t(o.tribe) })}</span></div><em>${why}</em></div></div>`;
    if (o.resolved){
      return `<div class="report-offender resolved">${head}<div class="report-result"><b>${t(o.result)}</b>${campDisciplineEffectsHTML(o.effects)}</div></div>`;
    }
    const second = o.trait === 'lazy'
      ? `<button class="calm" data-offender="${o.index}" data-action="assign" title="${t('Assign to work')}">${campDisciplineIcon('assign')}<span>${t('Assign')}</span></button>`
      : `<button class="calm" data-offender="${o.index}" data-action="counsel" title="${t('Counsel them; may reform')}">${campDisciplineIcon('counsel')}<span>${t('Counsel')}</span></button>`;
    return `<div class="report-offender">${head}<div class="report-offender-actions">` +
      `<button class="danger" data-offender="${o.index}" data-action="punish" title="${t('Punish publicly: order rises, wellbeing falls')}">${campDisciplineIcon('punish')}<span>${t('Punish')}</span></button>` +
      second +
      `<button class="mercy" data-offender="${o.index}" data-action="forgive" title="${t('Forgive: mercy, but the offence may return')}">${campDisciplineIcon('forgive')}<span>${t('Forgive')}</span></button>` +
      `</div></div>`;
  }).join('');
}

const REPORT_TABS = ['successes','failures','fixes','discipline'];
function selectReportTab(name, focus){
  if (!REPORT_TABS.includes(name)) name = 'successes';
  for (const id of REPORT_TABS){
    const tab = $(`reportTab-${id}`);
    const panel = $(`reportPanel-${id}`);
    if (!tab || !panel) continue;
    const on = id === name;
    tab.setAttribute('aria-selected', on ? 'true' : 'false');
    tab.tabIndex = on ? 0 : -1;
    panel.classList.toggle('active', on);
    panel.hidden = !on;
  }
  if (focus){
    const tab = $(`reportTab-${name}`);
    if (tab) tab.focus();
  }
}

// Shared roving-focus behaviour for the report and guide tablists.
function wireTablist(container, datasetKey, ids, select){
  if (!container) return;
  container.addEventListener('click', e => {
    const tab = e.target.closest('button[role="tab"]');
    if (tab && !tab.disabled && tab.dataset[datasetKey]) select(tab.dataset[datasetKey], false);
  });
  container.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)) return;
    const tab = e.target.closest('button[role="tab"]');
    if (!tab || !tab.dataset[datasetKey]) return;
    const i = Math.max(0, ids.indexOf(tab.dataset[datasetKey]));
    const last = ids.length - 1;
    let next;
    if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = i === last ? 0 : i + 1;
    else next = i === 0 ? last : i - 1;
    e.preventDefault();
    select(ids[next], true);
  });
}

function disciplineOffender(index, action, fromMuster = false){
  const c = people[index];
  if (!c) return;
  const reportCases = state.lastReport?.offenders;
  const o = (fromMuster || !reportCases ? buildOffenders(Infinity) : reportCases)
    .find(x => x.index === index);
  if (!o || o.resolved) return;
  if(!['punish','counsel','assign','forgive'].includes(action))return;
  const before={faith:state.faith,health:state.health,stamina:state.stamina};
  const orderBefore=state.weekly?.tracks?.order;
  let result = '',orderDelta=0;
  if (action === 'punish'){
    c.hoard = 0;
    c.trait = 'ordinary';
    c.counselCd = 20;
    state.faith = clamp(state.faith + 1.5, 0, 100);
    loseWellbeing('discipline',0.5);
    state.score += 5;
    result = 'Punished — order restored.';orderDelta=1.5;
  } else if (action === 'counsel'){
    if(Number.isFinite(state.stamina))state.stamina=clamp(state.stamina-2,0,100);
    c.counselCd = 20;
    if (Math.random() < 0.65){
      c.hoard = 0;
      c.trait = 'faithful';
      state.faith = clamp(state.faith + 1.2, 0, 100);
      state.score += 3;
      result = 'Counseled — they repented.';orderDelta=2;
    } else {
      state.faith = clamp(state.faith - 0.5, 0, 100);
      result = 'Counsel refused — they remain defiant.';orderDelta=-.5;
    }
  } else if (action === 'assign'){
    if(Number.isFinite(state.stamina))state.stamina=clamp(state.stamina-1,0,100);
    c.hoard = 0;
    c.trait = 'ordinary';
    c.gatheredMonth = 0;
    c.target = null;
    c.task = 'idle';
    c.t = 0;
    state.faith = clamp(state.faith + 0.3, 0, 100);
    result = 'Assigned to work.';orderDelta=1;
  } else if (action === 'forgive'){
    state.health = clamp(state.health + 0.5, 0, 100);
    state.faith = clamp(state.faith - 0.4, 0, 100);
    result = 'Forgiven — mercy shown.';orderDelta=-.5;
  }
  const effects=Object.fromEntries(Object.keys(before).filter(k=>Number.isFinite(before[k])&&Number.isFinite(state[k])).map(k=>[k,Math.round((state[k]-before[k])*10)/10]));
  if(Number.isFinite(orderBefore)){
    state.weekly.tracks.order=clamp(orderBefore+orderDelta,0,100);
    effects.order=Math.round((state.weekly.tracks.order-orderBefore)*10)/10;
  }
  o.resolved = action;
  o.result = result;
  o.effects = effects;
  if (fromMuster){
    const reported = reportCases?.find(entry => !entry.resolved && entry.index === index &&
      entry.name === o.name && entry.tribe === o.tribe && entry.trait === o.trait && entry.hoard === o.hoard);
    if (reported) Object.assign(reported, { resolved:action, result, effects });
    // Keep the verdict on screen: the answered case becomes a verdict card
    // in the tribe's panel until the player taps it away.
    musterCaseVerdicts = musterCaseVerdicts.filter(v => v.index !== index);
    musterCaseVerdicts.push({ index, name: o.name, tribe: o.tribe, trait: o.trait, hoard: o.hoard, result, effects });
    renderRoleMuster();
  }
  say(`${c.name || c.tribe} ${t("of {tribe}",{tribe:c.tribe})}: ${t(result)}`);
  // The muster can judge before any monthly report exists, so only refresh
  // the report panel when there is one (the old code referenced an undefined
  // `report` here and threw, leaving the muster UI frozen).
  if (state.lastReport) renderReportOffenders(state.lastReport);
  updateHud(true);
}

function showReport(report){
  state.lastReport = report;
  state.mode = 'report';
  $('reportKicker').textContent = t('Year {y} · {month}', { y: report.year, month: t('Month {m}',{m:report.month})+' · '+t(MONTH_NAMES[report.month-1]) });
  $('reportTitle').textContent = report.month === 12 ? t('Year {y} Complete', { y: report.year }) : t('Month {m} Report', { m: report.month });
  // Put full labels and values on separate, responsive cards rather than
  // compressed abbreviations in a single chip.
  const summary=report.summary, trk=summary.tracks;
  const stat=(label,value,icon)=>`<div class="report-stat"><i aria-hidden="true">${icon}</i><div><small>${label}</small><b>${value}</b></div></div>`;
  const labels={health:'Health',food:'Food',water:'Water',faith:'Faith',order:'Order'};
  const icons={health:dsIcon('wellbeing'),food:dsIcon('fed'),water:dsIcon('water'),faith:dsIcon('faith'),order:needIcon('defend')};
  const metrics=[
    stat(t('Souls'),summary.population.toLocaleString(),dsIcon('souls')),
    stat(t('Flocks'),summary.livestock.toLocaleString(),dsIcon('flocks')),
    stat(t('Faith'),Math.round(summary.faith)+'%',dsIcon('faith')),
    stat(t('Camp water'),Math.round(summary.campWater),dsIcon('water')),
    stat(foodLabel(),summary.manna,needIcon('manna')),
    stat(t('Stations'),summary.stations+'/'+journeyStationTotal(),dsIcon('encampment'))
  ];
  const tracks=trk?Object.entries(labels).filter(([key])=>Number.isFinite(trk[key])).map(([key,label])=>{
    const value=Math.round(clamp(trk[key],0,100)),color=value<=20?'#ff6a52':value<40?'#ff9a5a':value<70?'#e8c15a':'#a8c46e';
    return `<div class="report-condition-card" style="--condition-color:${color}"><div><i aria-hidden="true">${icons[key]}</i><span>${t(label)}</span><b>${value}</b></div><progress max="100" value="${value}" aria-label="${t(label)}"></progress></div>`;
  }).join(''):'';
  $('reportSummary').innerHTML='<div class="report-stat-grid">'+metrics.join('')+'</div>'+(tracks?'<div class="report-condition" aria-label="'+t('Condition')+'"><div class="report-condition-title">'+t('Condition')+'</div><div class="report-condition-grid">'+tracks+'</div></div>':'');
  $('reportAnnual').textContent = report.annual || '';
  $('reportAnnual').hidden = !report.annual;
  const reportList=(rows,path)=>rows.map(text=>`<li><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${path}" stroke="currentColor" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></i><span>${escapeHtml(text)}</span></li>`).join('');
  $('reportSuccess').innerHTML=reportList(report.successes,'m5 12 4 4L19 6');
  $('reportFailures').innerHTML=reportList(report.failures,'M12 5v9m0 5h.01');
  $('reportFixes').innerHTML=reportList(report.fixes,'M4 12h15m-6-6 6 6-6 6');
  renderReportOffenders(report);
  $('reportCount-successes').textContent = report.successes.length;
  $('reportCount-failures').textContent = report.failures.length;
  $('reportCount-fixes').textContent = report.fixes.length;
  $('reportCount-discipline').textContent = report.offenders.length;
  selectReportTab('successes');
  $('reportContinue').textContent = t('Continue to Year {y}, {m}', { y: report.nextYear, m: t('Month {m}',{m:report.nextMonth})+' ('+t(MONTH_NAMES[report.nextMonth-1])+')' });
  $('reportOverlay').classList.add('open');
  if (state.tutorialStep === 5) advanceTutorial();
}

function closeReport(){
  if (state.mode !== 'report') return;
  $('reportOverlay').classList.remove('open');
  state.mode = 'playing';
  // endDay has already opened the new tracking window. The court owns the
  // next modal; only closeGateCourt may start the scheduled raid afterward.
  updateHud(true);
  if (campaignCourtAvailable()) void openGateCourt();
  else maybeSiegeMonth();
}

/* ---- Court at the City Gate --------------------------------------------
   At the end of every month the judges convene: petitions are heard under
   the Mosaic Law (the City Gate module). Righteous rulings lift covenant
   standing, which feeds back as faith, renown, harvest and order. */
let gateApi = null, gateBootPromise = null, gateTemplates = [];
function campaignCourtAvailable(snapshot=state){
  return !!snapshot.trial || journeyEventReady('jethro', snapshot);
}
function formalCensusReady(snapshot=state){
  return !!snapshot.trial || journeyEventReady('first-census', snapshot);
}
function censusPopulationLabel(snapshot=state){
  return formalCensusReady(snapshot) ? 'Souls counted' : 'Estimated souls';
}
function censusPopulationText(value, snapshot=state){
  return (formalCensusReady(snapshot) ? '' : '≈') + value.toLocaleString();
}
/* Conservative source-block interpretation, not a claim of precise dates
   for each law. A multi-reference template is held until ALL its sources are
   in the narrative; the standalone Codex and study bench remain unrestricted. */
function courtCitationMilestone(ref){
  const m=String(ref).match(/^\s*(Genesis|Gen|Exodus|Exod|Leviticus|Lev|Numbers|Num|Deuteronomy|Deut)\.?\s+(\d+)/i);
  if(!m) return null;
  const book=m[1].toLowerCase(), chapter=Number(m[2]);
  if(book.startsWith('gen')) return '';
  if(book.startsWith('exod')){
    if(chapter<=12)return 'exodus-passover';
    if(chapter<=15)return 'red-sea';
    if(chapter===16)return 'manna';
    if(chapter===17)return 'rephidim-rock';
    if(chapter===18)return 'jethro';
    if(chapter===19)return 'sinai-arrival';
    if(chapter===20)return 'commandments';
    if(chapter<=24)return 'covenant';
    if(chapter<=31)return 'tabernacle-instructions';
    if(chapter===32)return 'golden-calf';
    if(chapter===33)return 'intercession';
    if(chapter===34)return 'second-tablets';
    if(chapter===35)return 'freewill-offerings';
    if(chapter<=39)return 'craftsmen';
    return 'tabernacle-raised';
  }
  if(book.startsWith('lev'))return chapter>=10?'nadab-abihu':'priesthood';
  if(book.startsWith('num')){
    if(chapter<=4)return 'first-census';
    if(chapter<=8)return 'first-census';
    if(chapter===9)return 'second-passover';
    if(chapter===10)return 'cloud-departs';
    if(chapter===11)return 'quail-plague';
    if(chapter===12)return 'miriam-aaron';
    if(chapter===13)return 'spies-report';
    if(chapter<=15)return 'forty-years';
    if(chapter===16)return 'ground-opens';
    if(chapter<=19)return 'budding-staff';
    if(chapter===20)return 'aaron-death';
    if(chapter===21)return 'og';
    if(chapter<=24)return 'balaam-blessing';
    if(chapter===25)return 'baal-peor';
    if(chapter===26)return 'second-census';
    if(chapter===27)return 'zelophehad';
    if(chapter<=30)return 'joshua-appointed';
    if(chapter===31)return 'midian';
    return 'law-restated';
  }
  if(chapter<=4)return 'moses-review';
  if(chapter<=26)return 'law-restated';
  if(chapter<=29)return 'covenant-renewal';
  if(chapter===30)return 'choose-life';
  if(chapter===31)return 'joshua-commission';
  if(chapter===32)return 'song-of-moses';
  if(chapter===33)return 'final-blessings';
  return 'mount-nebo';
}
function campaignCourtTemplateAvailable(template,snapshot=state){
  if(snapshot.trial)return true;
  if(!campaignCourtAvailable(snapshot))return false;
  const citations=(template.rules||[]).flatMap(rule=>rule.citations||[]);
  return citations.length>0 && citations.every(ref=>{
    const milestone=courtCitationMilestone(ref);
    return milestone!==null && (!milestone || journeyEventReady(milestone,snapshot));
  });
}
function campaignCourtTemplateIds(templates,snapshot=state){
  return templates.filter(t=>campaignCourtTemplateAvailable(t,snapshot)).map(t=>t.id);
}
function courtRound(){ return (yearOfMonth()-1)*12 + monthOfYear(); }
function recordUnheardPetitions(count){
  if (!count || state.trial || !campaignCourtAvailable() || state.courtNeglectDay === state.day) return;
  state.courtNeglectDay = state.day;
  state.courtNeglect = (state.courtNeglect || 0) + 1;
  const affected = TRIBES.filter(t => state.tribeStats[t.name]);
  for (const t of affected){
    const row = state.tribeStats[t.name];
    row.unrest = clamp((row.unrest || 0) + Math.min(12, count * 4), 0, 100);
  }
  if (state.courtNeglect >= 2 && affected.length){
    const tribe = affected.reduce((a,b) => state.tribeStats[a.name].unrest >= state.tribeStats[b.name].unrest ? a : b);
    state.courtNeglect = 0;
    say(t('Unheard petitions have driven a tribe to rebellion.'));
    tribeRebellion(tribe,state.tribeStats[tribe.name]);
  } else say(t('Unheard petitions raise unrest. Leave petitions unheard on another day and a tribe may rebel.'));
}

function applyCourtPracticalEffects(effects){
  if(!effects||typeof effects!=='object')return;
  const safe=key=>Number.isFinite(effects[key])?clamp(effects[key],-3,3):0;
  if(Number.isFinite(state.stamina))state.stamina=clamp(state.stamina+safe('stamina'),0,100);
  for(const tribe of TRIBES){
    const row=state.tribeStats?.[tribe.name];if(!row)continue;
    if(safe('morale'))row.unrest=clamp((row.unrest||0)-safe('morale'),0,100);
    if(safe('health'))row.health=clamp((row.health??state.health??100)+safe('health'),0,100);
  }
}
function applyGateResult(r){
  const missed = (r.cases || []).filter(c => c.timedOut).length;
  if (missed) recordUnheardPetitions(missed);
  else state.courtNeglect = 0;
  const mods = (r.band && r.band.modifiers) || {};
  state.faith = clamp(state.faith + (r.standingDelta || 0) * 0.6, 0, 100);
  state.score += r.renownGained || 0;
  if (r.band){
    state.gateBand = r.band.id;
    state.harvestMod = 1 + (mods.harvest || 0);
    state.silver = Math.max(0, state.silver + Math.round((mods.treasury || 0) * 60));
    for (const t of TRIBES){
      const row = state.tribeStats && state.tribeStats[t.name];
      if (row) row.unrest = clamp((row.unrest || 0) * (1 + (mods.unrest || 0)), 0, 100);
    }
  }
  // The court speaks for the whole camp: righteous rulings ease the tribes,
  // flawed rulings stir grievance. A session judged mostly righteously lifts
  // every tribe's goodwill; mostly flawed, it sours it.
  let courtRight = 0;
  const cases = r.cases || [];
  for (const c of cases){
    courtRight += c.correct ? 1 : 0;
    for (const t of TRIBES){
      const row = state.tribeStats && state.tribeStats[t.name];
      if (!row) continue;
      row.unrest = clamp((row.unrest || 0) + (c.correct ? -5 : 6), 0, 100);
    }
    applyCourtPracticalEffects(c.campEffects);
  }
  /* Righteous and flawed rulings feed the weekly campaign resolver: fair
     judgement supports order; unjust judgement breeds unrest (SOT §8). */
  if (state.monthTracking && cases.length){
    if (courtRight) state.monthTracking.gateGood = (state.monthTracking.gateGood || 0) + courtRight;
    if (cases.length - courtRight) state.monthTracking.gatePoor = (state.monthTracking.gatePoor || 0) + (cases.length - courtRight);
  }
  let courtMsg = '';
  if (cases.length){
    const lean = courtRight > cases.length - courtRight ? 1 : courtRight < cases.length - courtRight ? -1 : 0;
    if (lean){
      for (const t of TRIBES){
        const row = state.tribeStats && state.tribeStats[t.name];
        if (row) row.goodwill = clamp((row.goodwill || 0) + lean, 0, 10);
      }
    }
    courtMsg = courtRight > cases.length - courtRight
      ? ' Righteous rulings ease unrest across the tribes; goodwill rises.'
      : courtRight === cases.length - courtRight
        ? ' The tribes hear both justice and grievance; goodwill holds.'
        : ' The flawed rulings stir unrest; the tribes\u2019 goodwill sours.';
  }
  const verdict = r.correctCount >= r.total ? t('All {n} petitions judged righteously', { n: r.total })
    : t('{a} of {b} petitions judged righteously', { a: r.correctCount, b: r.total });
  if(cases.length)globalThis.MannaAudio?.cue?.('judgement');
  say(t('{verdict} at the gate — {band}.{msg}', { verdict, band: r.band ? t(r.band.label) : t('the elders deliberate'), msg: courtMsg }));
  updateHud(true);
}
/* The elders' court grows stricter as the years pass — the wilderness sets
   the pace, not the player: years 1–2 sit gently (casual), 3–4 hear the
   scholar's bench, 5–6 the elder's gate with its timed harder petitions,
   and from year 7 on every petition is judged at the shofet's pace. */
function courtDifficulty(round){
  const y = Math.floor((Math.max(1, round) - 1) / 12) + 1;
  if (y <= 2) return 'casual';
  if (y <= 4) return 'scholar';
  if (y <= 6) return 'elder';
  return 'shofet';
}

async function openGateCourt(){
  if (!campaignCourtAvailable()){ say(t('The court awaits the appointment of judges.')); return false; }
  state.mode = 'gate';
  $('gateOverlay').classList.add('open');
  updateHud(true);
  if (window.CityGate && !gateApi){
    const gateRoot = document.getElementById('cityGateRoot');
    /* Compact walkthrough court: one step on screen at a time (assemble →
       petition → verdict → adjourn); nothing else, so it all fits without
       scrolling. Drives the same engine as the full bench. */
    gateBootPromise ||= CityGate.Generator.withTorahRegister(window.CityGateData)
      .catch(error => { console.warn(error); return window.CityGateData; })
      .then(data => { gateTemplates = data.templates; return CityGate.Walkthrough.boot(gateRoot, {
      data,
      casesPerSession: 2,
      difficultyFor: courtDifficulty,
      footerActions: $('gateActions'),
      onStep(step){ $('gateClose').textContent = t(step === 3 ? 'Return to camp' : 'Leave hearing'); },
      onSessionComplete: applyGateResult,
      onContinue(){ closeGateCourt(); }
    }); });
    try { gateApi = await gateBootPromise; }
    catch (e){ console.warn('City Gate failed to load', e); }
  }
  if (gateApi && state.mode === 'gate'){
    const allowedTemplateIds = campaignCourtTemplateIds(gateTemplates);
    if (!allowedTemplateIds.length){
      say(t('No applicable law cases are available yet.'));
      closeGateCourt(true); return false;
    }
    try {
      const preferredTemplateIds=allowedTemplateIds.filter(id=>id.startsWith('torah-battle-exemption-'));
      gateApi.startSession({ round: courtRound(), ...(state.trial ? {} : {allowedTemplateIds,preferredTemplateIds}) });
    }
    catch (e){ console.warn('court session failed', e); closeGateCourt(true); return false; }
  }
}
function closeGateCourt(skipNeglect=false){
  if (state.mode === 'gate' && gateApi){
    const sitting = gateApi.engine.state.session;
    if (sitting && skipNeglect !== true) recordUnheardPetitions(sitting.cases.length - sitting.results.filter(result => !result.timedOut).length);
    gateApi.suspend();
  }
  state.gatePending = false;
  $('gateOverlay').classList.remove('open');
  if (state.mode === 'gate') state.mode = 'playing';
  saveGame();
  updateHud(true);
  updateStageMenu();
  maybeSiegeMonth();
}


function tribeRebellion(tribe, row){
  const fury = Math.round(row.unrest || 0);
  const steal = Math.min(state.manna, 2 + Math.floor(fury / 25));
  state.manna -= steal;
  const waterLost = Math.min(state.campWater, 3 + Math.floor(fury / 30));
  state.campWater = clamp(state.campWater - waterLost, 0, 100);
  state.faith = clamp(state.faith - 4, 0, 100);
  loseWellbeing('rebellion',2);
  row.unrest = Math.max(0, fury - 28);
  row.lastRebellion = state.day;
  const lit = igniteTents(1, t('A tent is set alight as {tribe} vents its anger.',{tribe:t(tribe.name)}));
  say(`${t(tribe.name)} ${t("rebels!")} ${steal} ${t("manna")}${waterLost ? ` ${t('and')} ${waterLost} ${t("camp water")}` : ''} ${t("are lost")}${lit ? t(", and a tent burns") : ''}${t('. Assign camp or watch crews before resentment boils over again.')}`);
  playSfx('hurt', 0.35);
  haptic([18, 35, 18]);
  if (state.monthTracking) state.monthTracking.tribeRebellions = (state.monthTracking.tribeRebellions || 0) + 1;
}

function resolveTribeDay(){
  const newlyStrained = [];
  for (const t of TRIBES){
    const row = state.tribeStats[t.name];
    if (!row) continue;
    const lack = (state.lastFoodShort > 0 ? 1 : 0) + (state.lastWaterShort > 0 ? 1 : 0);
    const severe=!state.trial&&lack===2&&state.manna<=0&&state.campWater<=0;
    row.health = clamp((row.health ?? 100) + (lack ? -(severe?6:1.5) * lack : state.campFed ? 0.8 : 0), 0, 100);
    if(severe&&row.health<50&&row.population>0)row.population=Math.max(0,row.population-Math.ceil(row.population*.01));
    const alloc = state.tribeRoles[t.name] || emptyTribeRoles()[t.name];
    const assigned = roleAllocationTotal(alloc);
    const hard = (alloc.manna || 0) + (alloc.water || 0) + (alloc.wood || 0) + (alloc.stone || 0);
    const camp = alloc.camp || 0;
    const watch = alloc.watch || 0;
    let delta;
    /* Rotation and fatigue: crews kept on hard gathering work without a
       rotation or rest grow weary — wellbeing, satisfaction and order all
       feel it. Camp or watch duty breaks the streak (workforce plan §7). */
    if (campTravelDay()||musterDayInfo().sabbath) row.hardStreak=0;
    else if (assigned>0&&hard >= assigned) row.hardStreak = (row.hardStreak || 0) + 1;
    else row.hardStreak = 0;
    const fatigue = Math.max(0, (row.hardStreak || 0) - 2);
    if (!assigned){
      delta = 2.6;
    } else {
      delta = -0.85 - camp * 0.7 - watch * 0.35 + Math.min(3,fatigue * 0.45);
      if (hard >= assigned) delta += 1.0;
    }
    if (fatigue >= 4 && state.monthTracking){
      const worn = state.monthTracking.fatigued || (state.monthTracking.fatigued = []);
      if (!worn.includes(t.name)) worn.push(t.name);
    }
    delta -= (row.goodwill || 0) * 0.12;
    if (campaignCourtAvailable() && state.judgesYear === yearOfMonth()) delta -= 0.25;
    if (!state.campFed) delta += 1.1;
    if (state.campWater <= 0) delta += 1.4;
    if (state.faith < 50) delta += (50 - state.faith) / 32;
    if (state.sick > 0) delta += Math.min(1.0, state.sick * 0.08);
    delta += (Math.random() - 0.5) * 0.35;
    const wasStrained = tribeGrowthStrained(row);
    row.unrest = clamp((row.unrest || 0) + delta, 0, 100);
    if (!wasStrained && tribeGrowthStrained(row)) newlyStrained.push(t.name);
    if (row.unrest >= 68 && state.day - (row.lastRebellion || 0) >= 3){
      const chance = 0.10 + (row.unrest - 68) / 90;
      if (Math.random() < chance) tribeRebellion(t, row);
    }
  }
  if (newlyStrained.length) say(t('Tribe warning: unrest threatens growth for {list}. Open The Journey to see available aid.', { list: newlyStrained.join(', ') }));
}

/* Record an actual, date-eligible first camp visit. Legacy numerical orders
   are storage IDs (Kadesh=34, Hor=24), not chronological progression. A
   first visit must use its own scene and finite supply regardless of those
   IDs. Keep the old high-water field for saves; it never gates adoption. */
function recordCampHaltVisit(halt){
  if (!halt || !haltChronologyAllows(halt)) return false;
  const visits=state.haltVisits ||= {};
  if (visits[halt.id]) return false;
  visits[halt.id]={d:state.day};
  const supplementary=halt.order>35;
  if(!supplementary)state.lastHaltOrder=Math.max(state.lastHaltOrder||0,halt.order);
  state.haltScene=halt;
  state.campSupply=null;
  say(t('The camp rests at {name}.',{name:t(halt.name)}));
  return true;
}
// Repeated neglect creates a simulated spiritual crisis, without inventing
// another historical Golden Calf event. Penalties use today's confirmed
// crew receipt rather than edits to tomorrow's assignments.
function resolveCampCare(){
  const target=campCareRequirement(),receipt=state.crewHarvest;
  if(!target||receipt?.day!==state.day||!Number.isFinite(receipt.counts?.camp))return 0;
  const care=normalizeCampCare(state.campCare,state.day);
  if(care.lastDay===state.day)return 0;
  care.lastDay=state.day;care.judgement=false;care.healthLost=0;
  const assigned=Math.max(0,receipt.counts.camp);
  if(assigned>=target){
    if(care.streak)say(t('Camp care restored. The people regain order and confidence.'));
    care.streak=0;state.campCare=care;return 0;
  }
  care.streak++;
  const deficit=(target-assigned)/target;
  const unrest=1+Math.ceil(deficit*3),faithLost=1+Math.ceil(deficit*2);
  for(const row of Object.values(state.tribeStats||{}))row.unrest=clamp((row.unrest||0)+unrest,0,100);
  state.faith=clamp(state.faith-faithLost,0,100);
  if(state.monthTracking)state.monthTracking.campNeglectDays=(state.monthTracking.campNeglectDays||0)+1;
  say(t('Camp care neglected: {assigned}/{target} crews. Unrest rises and faith falls.',{assigned,target}));
  if(care.streak%3===0){
    const loss=3+Math.ceil(deficit*5);
    for(const row of Object.values(state.tribeStats||{})){
      const before=clamp(row.health??100,0,100);
      row.health=Math.max(0,before-loss);care.healthLost=Math.max(care.healthLost,before-row.health);
    }
    care.judgement=true;
    state.faith=clamp(state.faith-3,0,100);
    sickenCitizens(Math.ceil(deficit*3));
    loseWellbeing('discipline',2);
    if(state.monthTracking)state.monthTracking.campCareJudgements=(state.monthTracking.campCareJudgements||0)+1;
    say(t('Divine judgement (game simulation): prolonged disobedience brings a plague. Tribal health falls by up to {n} points.',{n:Math.round(care.healthLost*10)/10}));
    playSfx('hurt',.3);
  }
  state.campCare=care;
  return 2+Math.ceil(deficit*6);
}
function endDay(){
  const monthEnd = state.day % DAYS_PER_MONTH === 0;
  // Arriving at a halt of the march: adopt its scene — the location JSON
  // (name, biome, camp qualities) is the source of truth for this ground.
  recordCampHaltVisit(haltNearCamp());
  // The day's summary: every attack fought today and its outcome, kept for
  // the chronicle's record of the days (structured, rendered via t()).
  state.dayLog = state.dayLog || [];
  state.dayLog.unshift({ day: state.day, attacks: state.dayAttacks || [] });
  state.dayLog = state.dayLog.slice(0, 240);   // ~8 months of daily records
  state.dayAttacks = [];
  const daysShort = state.monthTracking ? (state.monthTracking.daysShort || 0) : 0;
  // Track how many days of this week-month the camp was fed.
  if (state.monthTracking){
    if (state.campFed) state.monthTracking.daysFed = (state.monthTracking.daysFed || 0) + 1;
    else state.monthTracking.daysShort = (state.monthTracking.daysShort || 0) + 1;
  }
  // Capture discipline issues before midnight clears hoards.
  if (monthEnd) state.monthOffenders = buildOffenders();
  // Midnight: hoarded manna rots, plague spreads, and idolatry grows.
  const hoarded = totalHoard();
  if (mannaEnabled() && hoarded > 0){
    state.rot += hoarded;
    sickenCitizens(Math.floor(hoarded/3));
    state.faith = clamp(state.faith - hoarded*0.45, 0, 100);
    loseWellbeing('hoarding',hoarded*0.5);
    people.forEach(p => { p.hoard = 0; });
    say(t('Hoarded manna bred worms ({n}). Disease spreads through the camp.', { n: hoarded }));
    playSfx('hurt', 0.3);
  }
  if (state.rot > 0) state.rot = Math.max(0, state.rot - 2);
  resolveTribeDay();
  const neglectPressure=resolveCampCare();

  if (state.faith < 50 && Math.random() < 0.36){
    const n = 1 + Math.floor(Math.random()*3);
    sickenCitizens(n);
    state.faith = clamp(state.faith - 3, 0, 100);
    say(t('A plague strikes the camp. {n} more fall ill.', { n }));
    playSfx('hurt', 0.3);
  }
  if (state.faith < 25){
    state.calf = clamp(state.calf + 12 + traitCounts().murmurer*2 + neglectPressure, 0, 100);
    say(t('story.unrestWarning'));
  } else {
    state.calf = clamp(state.calf+(neglectPressure||-6),0,100);
  }
  if (state.calf >= 100){
    endGame(false, 'story.unrestFailure', {kind:'unrest'});
    return;
  }
  if (state.sick > 0){
    loseWellbeing('illness',state.sick*0.5);
    if (Math.random() < 0.4) healSickCitizens(1);
  }

  // Manna does not keep overnight, except the Sabbath preparation.
  const preserveForSabbath = musterDayInfo().sixth;
  if (mannaEnabled() && state.manna > (state.departureProvisions||0)){
    if (preserveForSabbath) say(t('Manna is preserved for the Sabbath.'));
    else { const spoiled=spoilBasketFood(); say(t('{n} manna spoiled overnight.',{n:spoiled})); }
  }

  // Growth is reckoned once, at the end of the seven-day month.
  let report = null;
  if (monthEnd){
    const daysFed = state.monthTracking ? (state.monthTracking.daysFed || 0) : 0;
    const healthy = daysFed >= DAYS_PER_MONTH && state.faith >= 50 && state.campWater > 0;
    const struggling = daysFed <= Math.floor(DAYS_PER_MONTH/2) || state.campWater <= 0 || state.faith < 25;
    const stalled = [];
    for (const t of TRIBES){
      const row = state.tribeStats[t.name];
      if (!row) continue;
      const strained = advanceTribeProjects(row);
      if (strained) stalled.push(t.name);
      if (struggling){
        row.population = Math.max(0, Math.round(row.population * 0.997));
        row.livestock = Math.max(0, Math.round(row.livestock * 0.97));
      } else if (!strained){
        const rate = tribeGrowthRates(t, row, healthy, false);
        row.population = Math.round(row.population * (1 + rate.population));
        row.livestock = Math.round(row.livestock * (1 + rate.livestock));
      }
      row.goodwill = Math.max(0, (row.goodwill || 0) - 1);
    }
    if (stalled.length) say(t('Unrest or heavy levies hold back growth among: {list}.', { list: stalled.join(', ') }));
    if (healthy && stalled.length < TRIBES.length) say(t('The tribes increase ({a} souls); flocks multiply ({b}).', { a: totalPopulation().toLocaleString(), b: totalLivestock().toLocaleString() }));
    else if (struggling) say(t('The tribes dwindle ({a} souls); flocks scatter ({b}).', { a: totalPopulation().toLocaleString(), b: totalLivestock().toLocaleString() }));

    // Accumulate the year summary before building this month's report.
    if (state.monthTracking && state.yearTracking){
      const t = state.monthTracking;
      state.yearTracking.mannaGathered += t.mannaGathered;
      state.yearTracking.waterDrawn += t.waterDrawn;
      state.yearTracking.woodGathered += t.woodGathered;
      state.yearTracking.migrations = (state.yearTracking.migrations||0) + (t.migrations||0);
      state.yearTracking.battles = (state.yearTracking.battles||0) + (t.battles||0);
      state.yearTracking.battlesWon = (state.yearTracking.battlesWon||0) + (t.battlesWon||0);
      state.yearTracking.raids += t.raids;
      state.yearTracking.raidersDefeated += t.raidersDefeated;
      state.yearTracking.stolen += t.stolen;
      state.yearTracking.flocksLost = (state.yearTracking.flocksLost || 0) + (t.flocksLost || 0);
      state.yearTracking.tribeRebellions = (state.yearTracking.tribeRebellions || 0) + (t.tribeRebellions || 0);
      state.yearTracking.stations += Math.max(0, (state.trial ? state.stationIndex : journeyReachedCount()) - t.stations);
      state.yearTracking.months++;
      if ((t.daysFed || 0) >= DAYS_PER_MONTH) state.yearTracking.monthsFed++;
    }
    // Weekly campaign resolution: the week is one camp management turn.
    // Condition tracks (health, food, water, faith, order) move for explained
    // reasons; any track reaching zero ends the campaign.
    if (window.MannaWeekly && state.weekly){
      const wt = state.monthTracking || {};
      const weekEvents = MannaWeekly.normalizeWeekEvents({
        daysShort: daysShort,
        thirsty: state.campWater <= 0,
        sick: state.sick || 0,
        tribeRebellions: wt.tribeRebellions || 0,
        raids: wt.raids || 0,
        raidersDefeated: wt.raidersDefeated || 0,
        stolen: (wt.stolen || 0) + (wt.flocksLost || 0),
        raidLossShare: weeklyRaidLossShare(wt),
        battles: wt.battles || 0,
        battlesWon: wt.battlesWon || 0,
        judgementsGood: wt.gateGood || 0,
        judgementsPoor: wt.gatePoor || 0,
      });
      const wres = MannaWeekly.resolveWeek(state.weekly, weekEvents, {translate:t});
      state.weekly = wres.state;
      if (wres.gameOver){
        const trackName = wres.gameOver.track;
        endGame(false, t('The week ends in failure because {reason}.',{reason:t(trackName === 'food' ? 'the people starved' : trackName === 'water' ? 'the camp died of thirst' : trackName === 'health' ? 'the people are broken' : trackName === 'faith' ? 'the people lost all faith' : 'the camp fell into open unrest')}), {kind:'weekly',track:trackName,report:wres.report,events:weekEvents});
        return;
      } else if (daysShort > 0 || wt.tribeRebellions > 0){
        say(wres.report.notes.join(' '));
      }
    }
    // Campaign raids are scheduled at night independently of the report.
    // Standalone trials retain their original monthly battle trigger.
    if(state.trial)state.pendingSiegeRaid = true;
    report = buildMonthReport();
    if(typeof recordJourneyReviewMonth==='function')recordJourneyReviewMonth();
    // If the ground around the camp is spent, Israel packs up before the new
    // week-month begins and pitches the camp on fresh ground.
    if (state.trial) checkMigration(); // Campaign relocation is a player decision.
    // Start the next week-month immediately so a save made while the report
    // is open resumes with a clean tracking window.
    beginMonthTracking();
    if (monthOfYear(state.day + 1) === 1) beginYearTracking();
  }

  state.day += 1;
  state.dayTracking = { manna:0, water:0, wood:0, stone:0 };
  const dayHit = state.trial ? marchCampDaily() : null;
  if (dayHit && dayHit.ok && state.mode === 'playing') {
    // A day's march completed: the city gate court sits at day's end, before
    // the camp settles into the new week-month.
    try { openGateCourt(); return; } catch (e) { console.warn('Gate court failed to open', e); }
  }
  state.duskDone = false;
  state.nightDone = false;
  state.mannaSpawned = false;
  state.raidSpawned = false;
  state.campFed = false;
  state.lastFoodShort = 0;
  state.lastWaterShort = 0;
  state.stationWarnCd = 0;
  clearRaiders();
  raiders = [];
  rockNodes.forEach(n => { n.claimedBy = null; });
  people.forEach(p => { p.target = null; p.task = 'idle'; p.t = 0.2 + Math.random(); });
  if (state.day > TOTAL_DAYS){
    const won=MannaStory.finished(state.story)&&campaignRouteComplete();
    endGame(won, won ? 'story.won' : 'story.noFinish', {kind:'time'});
    return;
  }
  saveGame();
  if (monthEnd){
    state.score += 20;
    say(t(currentStation() ? 'Year {y}, Month {m} ({d}/12) begins. The pillar leads to {next}.' : 'Year {y}, Month {m} ({d}/12) begins. Today’s task: {next}.', { y: yearOfMonth(), m: monthName(), d: monthOfYear(), next: t(currentStation()?.name || journeyCampTask().title) }));
    playSfx('day', 0.25);
    showReport(report);
  }
}

