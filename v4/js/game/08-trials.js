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
  state.raidDefense = null; state.buildMode = null; state.clickMode = 'walk'; state.mouseWorld = null;
  $('trialPanel').hidden = true;
  $('buildBanner').hidden = true;
  $('raidOverlay').classList.remove('open');
  $('trialResultOverlay').classList.remove('open');
  updateHud(true);
}

function renderTrialPanel(){
  const t = state.trial;
  const panel = $('trialPanel');
  if (!t){ panel.hidden = true; return; }
  const step = t.def.steps[t.step];
  panel.hidden = false;
  $('trialTitle').textContent = t.def.title;
  $('trialStepNum').textContent = Math.min(t.step + 1, t.def.steps.length);
  $('trialStepTotal').textContent = t.def.steps.length;
  $('trialText').textContent = step ? step.text : 'Trial complete.';
}

function openTrials(){
  if (state.trial) return;
  $('pauseOverlay').classList.remove('open');
  $('menuOverlay').classList.remove('open');
  document.body.classList.remove('menu-open');
  $('trialList').innerHTML = TRIALS.map((t, i) =>
    `<button class="trial-card" data-trial="${i}"><b>${t.title}</b><span>${t.text}</span><em>${t.tag}</em></button>`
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
  state.health = setup.health; state.hunger = setup.hunger; state.hydration = setup.hydration;
  state.warmth = setup.warmth; state.stamina = setup.stamina; state.faith = setup.faith;
  state.manna = setup.manna; state.campWater = setup.campWater; state.wood = setup.wood; state.wool = setup.wool ?? 0; state.silver = setup.silver;
  state.waterskin = 0; state.sick = 0; state.rot = 0; state.calf = 0;
  state.raidSpawned = false; state.raidDefense = null; state.buildMode = null; state.clickMode = 'walk'; state.layoutEdit = null; state.layoutUndo = []; state.layoutRedo = [];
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
  say(`Trial: ${def.title}. ${def.steps[0].text}`);
  updateHud(true);
}

function updateTrial(){
  const t = state.trial;
  if (!t) return false;
  const step = t.def.steps[t.step];
  if (!step) return false;
  if (step.check(t)){
    t.step++;
    if (t.step >= t.def.steps.length){ finishTrial(true); return true; }
    renderTrialPanel(); playSfx('coins', 0.2); say(`Trial step complete. ${t.def.steps[t.step].text}`);
  }
  return false;
}

function finishTrial(success){
  const t = state.trial;
  if (!t) return;
  const title = t.def.title;
  restoreTrialSnapshot(t.snapshot);
  $('trialResultKicker').textContent = success ? 'Trial complete' : 'Trial left';
  $('trialResultTitle').textContent = success ? title : 'The journey waits';
  $('trialResultText').textContent = success
    ? `You completed ${title}. The lesson is yours; the real camp is exactly as you left it.`
    : `You left ${title}. The real camp is exactly as you left it.`;
  $('trialResultOverlay').classList.add('open');
  playSfx(success ? 'coins' : 'click', 0.35);
}

function leaveTrial(silent){
  const t = state.trial;
  if (!t) return;
  restoreTrialSnapshot(t.snapshot);
  if (!silent) say('Trial left. The journey is unchanged.');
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
  if (state.campWater < waterNeed) fixes.push(`Refill camp water (${Math.round(state.campWater)}/${waterNeed}) at a spring with E.`);
  const quota = dailyQuota();
  if (state.manna < quota) fixes.push(`Gather ${quota - state.manna} more manna before dusk (daily quota ${quota}).`);
  if (state.faith < Math.max(50, req.faith)) fixes.push(`Restore faith to ${Math.max(50, req.faith)}% — counsel murmurers, tithe, or pray at the campfire.`);
  if (state.sick > 0) fixes.push(`Tend ${state.sick} sick citizens — warm them at the campfire.`);
  const hoard = totalHoard();
  if (hoard > 0) fixes.push(`Discipline or counsel ${hoard} hoarded manna before it rots at midnight.`);
  if (state.wood < costOf('tower').wood) fixes.push(`Gather acacia wood for defenses. A watchtower costs ${costLabel('tower')}.`);
  if (!structures.some(s => s.kind === 'tower')) fixes.push('Build sentry posts or a watchtower before the next night raid (Camp → Build).');
  if (currentStation() && !canEnterStation()) fixes.push(`The next station needs ${req.manna} manna, ${req.water} water and ${req.faith}% faith.`);
  const restless = TRIBES.filter(t => (state.tribeStats[t.name]?.unrest || 0) >= 55);
  if (restless.length) fixes.push(`Restless tribes: ${restless.map(t => `${t.name} ${Math.round(state.tribeStats[t.name].unrest)}%`).join(', ')} — give them camp or watch crews and keep the camp fed.`);
  if (!fixes.length) fixes.push('The camp is stable. Keep following the pillar and gathering surplus.');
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
  const set = o.hoard > 0 ? TRIAL_LINES.hoard : o.trait === 'murmurer' ? TRIAL_LINES.murmurer : TRIAL_LINES.idle;
  return set[o.index % set.length];
}
/* One discipline case as a narrative event card. The four responses keep the
   same data attributes as the old buttons, so disciplineOffender still acts. */
function trialEventHTML(o){
  const kind = o.hoard > 0 ? 'was found hoarding manna' : o.trait === 'murmurer' ? 'has raised a complaint' : 'has stood apart from the labour';
  const color = TRAITS[o.trait] ? TRAITS[o.trait].color : '#cbb894';
  return `<div class="trial-event">` +
      `<div class="trial-event-head"><span class="trial-kicker">A matter before the elders</span>` +
        `<span class="trial-where">The camp of ${o.tribe} · morning</span></div>` +
      `<div class="trial-person">${tribeBadge(o.tribe, 20)}<span><b style="color:${color}">${o.name}</b> ${kind}</span></div>` +
      `<blockquote class="trial-quote">${trialLine(o)}</blockquote>` +
      `<div class="trial-ask">How will you respond?</div>` +
      `<div class="trial-responses">` +
        `<button class="trial-resp punish" data-offender="${o.index}" data-action="punish" title="Punish: restores order, costs a little health"><b>Punish</b><i>Restore order through discipline.</i><em>May harden resentment</em></button>` +
        `<button class="trial-resp counsel" data-offender="${o.index}" data-action="counsel" title="Counsel: may reform them, may fail"><b>Counsel</b><i>Hear the complaint and offer guidance.</i><em>May restore faith</em></button>` +
        `<button class="trial-resp assign" data-offender="${o.index}" data-action="assign" title="Assign: puts a laggard to work"><b>Assign</b><i>Give the tribe additional responsibilities.</i><em>May resolve the practical problem</em></button>` +
        `<button class="trial-resp forgive" data-offender="${o.index}" data-action="forgive" title="Forgive: mercy, but the offence may return"><b>Forgive</b><i>Show mercy and restore harmony.</i><em>May soften unrest</em></button>` +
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
  const t = state.monthTracking || { population: totalPopulation(), livestock: totalLivestock(), faith: state.faith, health: state.health, stations: state.stationIndex, mannaGathered: 0, waterDrawn: 0, woodGathered: 0, raids: 0, raidersDefeated: 0, stolen: 0, attacks: 0, defenseWins: 0, defenseLosses: 0, flocksLost: 0, daysFed: 0, daysShort: 0 };
  const popNow = totalPopulation();
  const liveNow = totalLivestock();
  const popDiff = popNow - t.population;
  const liveDiff = liveNow - t.livestock;
  const stations = Math.max(0, state.stationIndex - (t.stations || 0));
  const successes = [];
  const failures = [];

  const daysFed = t.daysFed || 0;
  const daysShort = t.daysShort || 0;
  const gatherShort = t.gatherShort || { wood:0, stone:0 };
  if (gatherShort.wood) failures.push(`Wood ran short on ${gatherShort.wood} day(s) — the groves near camp are spent.`);
  if (gatherShort.stone) failures.push(`Stone ran short on ${gatherShort.stone} day(s) — the quarries near camp are worked out.`);
  if (daysFed >= DAYS_PER_MONTH) successes.push(`The camp was fed and watered on all ${DAYS_PER_MONTH} days.`);
  else {
    if (daysFed) successes.push(`The camp was fed on ${daysFed}/${DAYS_PER_MONTH} days.`);
    failures.push(`Provisions ran short on ${daysShort}/${DAYS_PER_MONTH} days.`);
    if (state.lastFoodShort) failures.push(`${state.lastFoodShort} households went hungry at the last dusk.`);
    if (state.lastWaterShort) failures.push(`The camp was short ${state.lastWaterShort} water at the last dusk.`);
  }
  if (t.mannaGathered) successes.push(`Manna gathered: ${t.mannaGathered}.`);
  if (t.waterDrawn) successes.push(`Water carried to camp: ${t.waterDrawn}.`);
  if (t.woodGathered) successes.push(`Acacia wood gathered: ${t.woodGathered}.`);
  if (t.stoneGathered) successes.push(`Stone collected: ${t.stoneGathered}.`);
  if (t.migrations) successes.push(`The camp packed up and moved to fresh ground ${t.migrations === 1 ? 'once' : t.migrations + ' times'}.`);
  if (t.battles){
    if (t.battlesWon) successes.push(`Battles won against the foes of Israel: ${t.battlesWon}.`);
    if (t.battlesLost) failures.push(`Battles lost: ${t.battlesLost}.`);
  }
  if (t.attacks || t.raids){
    if (t.attacks) successes.push(`Raiders attacked on ${t.attacks} night${t.attacks === 1 ? '' : 's'}.`);
    if (t.raidersDefeated) successes.push(`Raiders defeated: ${t.raidersDefeated}.`);
    if (t.defenseWins) successes.push(`Defenses won: ${t.defenseWins}.`);
    if (t.defenseLosses) failures.push(`Defenses lost: ${t.defenseLosses}.`);
    if (t.stolen) failures.push(`${t.stolen} manna stolen by raiders.`);
    if (t.flocksLost) failures.push(`${t.flocksLost} flocks lost or stolen.`);
  }
  if (t.tribeRebellions) failures.push(`${t.tribeRebellions} tribal rebellion${t.tribeRebellions === 1 ? '' : 's'} broke out.`);
  if (state.monthTracking && Array.isArray(state.monthTracking.fatigued) && state.monthTracking.fatigued.length){
    const names = state.monthTracking.fatigued.join(', ');
    failures.push(`Worn out without rotation: ${names}. Give camp or watch crews, then rest.`);
  }
  if (stations) successes.push(`Stations reached: ${stations}.`);
  if (popDiff > 0) successes.push(`Population grew by ${popDiff.toLocaleString()}; flocks ${liveDiff >= 0 ? '+' : ''}${liveDiff.toLocaleString()}.`);
  else if (popDiff < 0) failures.push(`Population fell by ${Math.abs(popDiff).toLocaleString()}; flocks ${liveDiff}.`);
  if (state.sick > 0) failures.push(`${state.sick} citizens are sick.`);
  const hoard = totalHoard();
  if (hoard > 0) failures.push(`${hoard} manna was hoarded; worms and disease follow.`);
  const faithDiff = state.faith - t.faith;
  if (faithDiff < -1) failures.push(`Faith fell from ${Math.round(t.faith)}% to ${Math.round(state.faith)}%.`);
  else if (faithDiff > 1) successes.push(`Faith rose to ${Math.round(state.faith)}%.`);
  if (state.health < t.health - 2) failures.push(`Wellbeing fell from ${Math.round(t.health)} to ${Math.round(state.health)}.`);
  /* The five camp condition tracks after this week's resolution. */
  const tk = state.weekly && window.MannaWeekly ? MannaWeekly.serialize(state.weekly).tracks : null;
  if (tk){
    const lab = { health:'Health', food:'Food', water:'Water', faith:'Faith', order:'Order' };
    successes.push(`Camp condition — ${Object.entries(tk).map(([k, v]) => `${lab[k]} ${Math.round(v)}`).join(' · ')}.`);
    for (const [key, value] of Object.entries(tk)){
      if (value <= 20) failures.push(`${lab[key]} is at ${Math.round(value)} — the camp cannot bear another failing week.`);
      else if (value < 40) failures.push(`${lab[key]} sits low at ${Math.round(value)}.`);
    }
  }
  const restless = TRIBES.filter(t => (state.tribeStats[t.name]?.unrest || 0) >= 55);
  if (restless.length) failures.push(`Restless tribes: ${restless.map(t => `${t.name} (${Math.round(state.tribeStats[t.name].unrest)}%)`).join(', ')}.`);
  else if (TRIBES.every(t => (state.tribeStats[t.name]?.unrest || 0) < 25)) successes.push('All twelve tribes are content with their work.');

  if (!successes.length) successes.push('The camp endured the month, but nothing notable was achieved.');
  if (!failures.length) failures.push('No major failures this month.');

  let annual = '';
  if (monthOfYear() === 12 && state.yearTracking){
    const y = state.yearTracking;
    annual = `Year ${yearOfMonth()} complete: ${y.mannaGathered} manna gathered · ${y.waterDrawn} water carried · ${y.monthsFed}/12 months fed · ${y.raidersDefeated}/${y.raids} raiders defeated · ${y.stolen} manna stolen · ${y.flocksLost || 0} flocks lost · ${y.tribeRebellions || 0} tribal rebellions.`;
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
      stations: state.stationIndex,
      tracks: tk ? { ...tk } : null
    }
  };
}

/* The week's condition ledger: each track from start to end with the
   numbered reasons behind its movement. */
const WEEK_TRACK_META = [
  ['health', 'Wellbeing'], ['food', 'Food security'], ['water', 'Water security'],
  ['faith', 'Faith'], ['order', 'Order / peace'],
];
function renderWeekTracks(el, rep){
  if (!el) return;
  if (!rep || !rep.tracks){ el.innerHTML = '<div class="report-empty">The week’s ledger is not available.</div>'; return; }
  el.innerHTML = WEEK_TRACK_META.map(([key, label]) => {
    const t = rep.tracks[key];
    const before = Math.round(t.before), after = Math.round(t.after);
    const d = Math.round((t.after - t.before) * 10) / 10;
    const dColor = d > 0 ? '#a8c46e' : d < 0 ? '#ff6a52' : '#cbb894';
    const dText = d > 0 ? `+${d}` : String(d);
    const reasons = t.reasons.map(r => `<li>${r}</li>`).join('');
    /* The bar keeps its length honest: gold up to the lower of the two
       values, then a green or red segment for the movement. */
    const base = Math.min(before, after);
    const move = Math.abs(after - before);
    return `<div class="wk-track">` +
      `<div class="wk-head"><b>${label}</b><span class="wk-range">${before} &rarr; ${after}</span>` +
      `<span class="wk-delta" style="color:${dColor}">${dText}${t.clamped ? ' (bounded)' : ''}</span></div>` +
      `<div class="wk-bar"><span style="width:${base}%" class="wk-before"></span><span style="width:${move}%" class="wk-${d >= 0 ? 'gain' : 'loss'}" title="${dText}"></span></div>` +
      `<ul class="wk-reasons">${reasons}</ul>` +
    `</div>`;
  }).join('');
}

function renderReportOffenders(report){
  const el = $('reportOffenders');
  if (!el) return;
  if (!report.offenders.length){
    el.innerHTML = '<div class="report-empty">No open offenses this month.</div>';
    return;
  }
  el.innerHTML = report.offenders.map(o => {
    const trait = TRAITS[o.trait] || TRAITS.ordinary;
    const why = o.hoard > 0 ? `hoarded ${o.hoard} manna` : o.trait === 'murmurer' ? 'murmuring against Moses' : 'refusing work';
    const head = `<span>${tribeBadge(o.tribe, 18)} <b style="color:${trait.color}">${o.name}</b> of ${o.tribe}<br><em>${why}</em></span>`;
    if (o.resolved){
      return `<div class="report-offender">${head}<span class="report-result">${o.result}</span></div>`;
    }
    const second = o.trait === 'lazy'
      ? `<button class="calm" data-offender="${o.index}" data-action="assign" title="Assign to work">Assign</button>`
      : `<button class="calm" data-offender="${o.index}" data-action="counsel" title="Counsel them; may reform">Counsel</button>`;
    return `<div class="report-offender">${head}<span class="report-offender-actions">` +
      `<button class="danger" data-offender="${o.index}" data-action="punish" title="Punish publicly: order rises, wellbeing falls">Punish</button>` +
      second +
      `<button class="mercy" data-offender="${o.index}" data-action="forgive" title="Forgive: mercy, but the offence may return">Forgive</button>` +
      `</span></div>`;
  }).join('');
}

const REPORT_TABS = ['week','successes','failures','fixes','discipline'];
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
  let result = '';
  if (action === 'punish'){
    c.hoard = 0;
    c.trait = 'ordinary';
    c.counselCd = 20;
    state.faith = clamp(state.faith + 1.5, 0, 100);
    state.health = clamp(state.health - 0.5, 0, 100);
    state.score += 5;
    result = 'Punished — order restored.';
  } else if (action === 'counsel'){
    c.counselCd = 20;
    if (Math.random() < 0.65){
      c.hoard = 0;
      c.trait = 'faithful';
      state.faith = clamp(state.faith + 1.2, 0, 100);
      state.score += 3;
      result = 'Counseled — they repented.';
    } else {
      state.faith = clamp(state.faith - 0.5, 0, 100);
      result = 'Counsel refused — they remain defiant.';
    }
  } else if (action === 'assign'){
    c.hoard = 0;
    c.trait = 'ordinary';
    c.gatheredMonth = 0;
    c.target = null;
    c.task = 'idle';
    c.t = 0;
    state.faith = clamp(state.faith + 0.3, 0, 100);
    result = 'Assigned to work.';
  } else if (action === 'forgive'){
    state.health = clamp(state.health + 0.5, 0, 100);
    state.faith = clamp(state.faith - 0.4, 0, 100);
    result = 'Forgiven — mercy shown.';
  }
  o.resolved = action;
  o.result = result;
  if (fromMuster){
    const reported = reportCases?.find(entry => !entry.resolved && entry.index === index &&
      entry.name === o.name && entry.tribe === o.tribe && entry.trait === o.trait && entry.hoard === o.hoard);
    if (reported) Object.assign(reported, { resolved:action, result });
  }
  say(`${c.name || c.tribe} of ${c.tribe}: ${result}`);
  // The muster can judge before any monthly report exists, so only refresh
  // the report panel when there is one (the old code referenced an undefined
  // `report` here and threw, leaving the muster UI frozen).
  if (state.lastReport) renderReportOffenders(state.lastReport);
  updateHud(true);
}

function showReport(report){
  state.lastReport = report;
  state.mode = 'report';
  $('reportKicker').textContent = `Year ${report.year} · ${MONTH_NAMES[report.month-1]}`;
  $('reportTitle').textContent = report.month === 12 ? `Year ${report.year} Complete` : `Month ${report.month} Report`;
  /* The five camp condition tracks, coloured as on the HUD. */
  const trk = report.summary.tracks;
  const trackSpan = trk
    ? `<span>Condition <b>${Object.entries(trk).map(([k, v]) =>
        `<i style="color:${v <= 20 ? '#ff6a52' : v < 40 ? '#ff9a5a' : v < 70 ? '#e8c15a' : '#a8c46e'};font-style:normal">${{ health:'Hl', food:'Fd', water:'Wt', faith:'Fa', order:'Or' }[k]}${Math.round(v)}</i>`).join(' ')}</b></span>`
    : '';
  $('reportSummary').innerHTML =
    trackSpan +
    `<span>Souls <b>${report.summary.population.toLocaleString()}</b></span>` +
    `<span>Flocks <b>${report.summary.livestock.toLocaleString()}</b></span>` +
    `<span>Faith <b>${Math.round(report.summary.faith)}%</b></span>` +
    `<span>Camp water <b>${Math.round(report.summary.campWater)}</b></span>` +
    `<span>Manna <b>${report.summary.manna}</b></span>` +
    `<span>Stations <b>${report.summary.stations}/8</b></span>`;
  $('reportAnnual').textContent = report.annual || '';
  $('reportAnnual').hidden = !report.annual;
  $('reportSuccess').innerHTML = report.successes.map(s => `<li>${s}</li>`).join('');
  $('reportFailures').innerHTML = report.failures.map(s => `<li>${s}</li>`).join('');
  $('reportFixes').innerHTML = report.fixes.map(s => `<li>${s}</li>`).join('');
  renderWeekTracks($('reportWeekTracks'), state.lastWeekReport);
  renderReportOffenders(report);
  $('reportCount-successes').textContent = report.successes.length;
  $('reportCount-failures').textContent = report.failures.length;
  $('reportCount-fixes').textContent = report.fixes.length;
  $('reportCount-discipline').textContent = report.offenders.length;
  selectReportTab(state.lastWeekReport ? 'week' : 'successes');
  $('reportContinue').textContent = `Continue to Year ${report.nextYear}, ${MONTH_NAMES[report.nextMonth-1]}`;
  $('reportOverlay').classList.add('open');
  if (state.tutorialStep === 5) advanceTutorial();
}

function closeReport(){
  $('reportOverlay').classList.remove('open');
  if (state.mode === 'report') state.mode = 'playing';
  beginMonthTracking();
  if (monthOfYear() === 1) beginYearTracking();
  updateHud(true);
  maybeSiegeMonth();
}

/* ---- Court at the City Gate --------------------------------------------
   At the end of every month the judges convene: petitions are heard under
   the Mosaic Law (the City Gate module). Righteous rulings lift covenant
   standing, which feeds back as faith, renown, harvest and order. */
let gateApi = null, gateBootPromise = null, gateStudyIds = null;
function courtRound(){ return (yearOfMonth()-1)*12 + monthOfYear(); }

/* The court sits one to three times each week-month: Moses must weigh the
   petitions that gather at the gate. The sitting days are drawn once per
   week and kept on the state so saves resume with the same docket. */
function planWeekCourt(){
  const week = Math.floor((state.day - 1) / 7);
  if (state.weekCourt && state.weekCourt.week === week) return state.weekCourt;
  const due = 1 + Math.floor(Math.random()*3);
  const days = new Set();
  while (days.size < Math.min(due, 7)) days.add(1 + Math.floor(Math.random()*7));
  state.weekCourt = { week, due, days: [...days].sort((a,b) => a-b), sat: 0 };
  return state.weekCourt;
}
function courtDueToday(){
  const plan = planWeekCourt();
  return plan.days.indexOf(((state.day - 1) % 7) + 1) !== -1;
}
function recordUnheardPetitions(count){
  if (!count || state.trial || state.courtNeglectDay === state.day) return;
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
    say('Unheard petitions have driven a tribe to rebellion.');
    tribeRebellion(tribe,state.tribeStats[tribe.name]);
  } else say('Unheard petitions raise unrest. Leave petitions unheard on another day and a tribe may rebel.');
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
  const verdict = r.correctCount >= r.total ? `All ${r.total} petitions judged righteously`
    : `${r.correctCount} of ${r.total} petitions judged righteously`;
  say(`${verdict} at the gate — ${r.band ? r.band.label : 'the elders deliberate'}.${courtMsg}`);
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
      .then(data => {
      /* The Mosaic-Law judgement studies feed the weekly docket directly. */
      gateStudyIds = data.templates.filter(t => t.id.startsWith('JDG-') || t.id.startsWith('CHL-')).map(t => t.id);
      return CityGate.Walkthrough.boot(gateRoot, {
      data,
      casesPerSession: 2,
      difficultyFor: courtDifficulty,
      footerActions: $('gateActions'),
      onStep(step){ $('gateClose').textContent = step === 3 ? 'Return to camp' : 'Leave hearing'; },
      onSessionComplete: applyGateResult,
      onContinue(){ closeGateCourt(); }
    }); });
    try { gateApi = await gateBootPromise; }
    catch (e){ console.warn('City Gate failed to load', e); }
  }
  if (gateApi && state.mode === 'gate'){
    try {
      /* On a docket day the sitting weighs one petition: with one to three
         sittings a week, the docket stays at one to three judgements. */
      const plan = planWeekCourt();
      const idx = plan.days.indexOf(((state.day - 1) % 7) + 1);
      const scheduled = idx !== -1;
      /* A finished sitting must not swallow the next docket day: start
         fresh unless the previous session is only half-heard. */
      const sitting = gateApi.engine.state.session;
      const fresh = !sitting || sitting.results.length >= sitting.cases.length;
      gateApi.startSession({
        round: courtRound(),
        cases: scheduled ? 1 : undefined,
        force: fresh,
        /* A docket sitting weighs one of the judgement studies. */
        forceTemplateId: scheduled && gateStudyIds && gateStudyIds.length
          ? gateStudyIds[(plan.sat || 0) % gateStudyIds.length]
          : undefined
      });
      if (scheduled){ plan.sat = (plan.sat || 0) + 1; plan.days.splice(idx, 1); }
    }
    catch (e){ console.warn('court session failed', e); }
  }
}
function closeGateCourt(){
  if (state.mode === 'gate' && gateApi){
    const sitting = gateApi.engine.state.session;
    if (sitting) recordUnheardPetitions(sitting.cases.length - sitting.results.filter(result => !result.timedOut).length);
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


function tribeRebellion(t, row){
  const fury = Math.round(row.unrest || 0);
  const steal = Math.min(state.manna, 2 + Math.floor(fury / 25));
  state.manna -= steal;
  const waterLost = Math.min(state.campWater, 3 + Math.floor(fury / 30));
  state.campWater = clamp(state.campWater - waterLost, 0, 100);
  state.faith = clamp(state.faith - 4, 0, 100);
  state.health = clamp(state.health - 2, 0, 100);
  row.unrest = Math.max(0, fury - 28);
  row.lastRebellion = state.day;
  const lit = igniteTents(1, `A tent is set alight as ${t.name} vents its anger.`);
  say(`${t.name} rebels! ${steal} manna${waterLost ? ` and ${waterLost} camp water` : ''} are lost${lit ? ', and a tent burns' : ''}. Assign camp or watch crews before resentment boils over again.`);
  playSfx('hurt', 0.35);
  haptic([18, 35, 18]);
  if (state.monthTracking) state.monthTracking.tribeRebellions = (state.monthTracking.tribeRebellions || 0) + 1;
}

function resolveTribeDay(){
  const newlyStrained = [];
  for (const t of TRIBES){
    const row = state.tribeStats[t.name];
    if (!row) continue;
    const alloc = state.tribeRoles[t.name] || emptyTribeRoles()[t.name];
    const assigned = roleAllocationTotal(alloc);
    const hard = (alloc.manna || 0) + (alloc.water || 0) + (alloc.wood || 0) + (alloc.stone || 0);
    const camp = alloc.camp || 0;
    const watch = alloc.watch || 0;
    let delta;
    /* Rotation and fatigue: crews kept on hard gathering work without a
       rotation or rest grow weary — wellbeing, satisfaction and order all
       feel it. Camp or watch duty breaks the streak (workforce plan §7). */
    if (hard >= assigned) row.hardStreak = (row.hardStreak || 0) + 1;
    else row.hardStreak = 0;
    const fatigue = Math.max(0, (row.hardStreak || 0) - 2);
    if (!assigned){
      delta = 2.6;
    } else {
      delta = -0.85 - camp * 0.7 - watch * 0.35 - fatigue * 0.45;
      if (hard >= assigned) delta += 1.0;
    }
    if (fatigue >= 4 && state.monthTracking){
      const worn = state.monthTracking.fatigued || (state.monthTracking.fatigued = []);
      if (!worn.includes(t.name)) worn.push(t.name);
    }
    delta -= (row.goodwill || 0) * 0.12;
    if (state.judgesYear === yearOfMonth()) delta -= 0.25;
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
  if (newlyStrained.length) say(`Tribe warning: unrest threatens growth for ${newlyStrained.join(', ')}. Open The Journey to see available aid.`);
}

function endDay(){
  const monthEnd = state.day % DAYS_PER_MONTH === 0;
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
  if (hoarded > 0){
    state.rot += hoarded;
    sickenCitizens(Math.floor(hoarded/3));
    state.faith = clamp(state.faith - hoarded*0.45, 0, 100);
    state.health = clamp(state.health - hoarded*0.5, 0, 100);
    people.forEach(p => { p.hoard = 0; });
    say(`Hoarded manna bred worms (${hoarded}). Disease spreads through the camp.`);
    playSfx('hurt', 0.3);
  }
  if (state.rot > 0) state.rot = Math.max(0, state.rot - 2);
  resolveTribeDay();

  if (state.faith < 50 && Math.random() < 0.36){
    const n = 1 + Math.floor(Math.random()*3);
    sickenCitizens(n);
    state.faith = clamp(state.faith - 3, 0, 100);
    say(`A plague strikes the camp. ${n} more fall ill.`);
    playSfx('hurt', 0.3);
  }
  if (state.faith < 25){
    state.calf = clamp(state.calf + 12 + traitCounts().murmurer*2, 0, 100);
    say('Gold and silver are being gathered in secret. The Golden Calf is taking shape.');
  } else {
    state.calf = Math.max(0, state.calf - 6);
  }
  if (state.calf >= 100){
    endGame(false, 'The people completed the Golden Calf. Divine favour is withdrawn, and the camp falls into open rebellion.');
    return;
  }
  if (state.sick > 0){
    state.health = clamp(state.health - state.sick*0.5, 0, 100);
    if (Math.random() < 0.4) healSickCitizens(1);
  }

  // Manna does not keep overnight, except the Sabbath preparation.
  const preserveForSabbath = state.day % 7 === 6;
  if (state.manna > 0){
    if (preserveForSabbath) say('Manna is preserved for the Sabbath.');
    else { say(`${state.manna} manna spoiled overnight.`); state.manna = 0; }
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
      const boost = 1 + (row.goodwill || 0) * 0.002;
      if (struggling){
        row.population = Math.max(50, Math.round(row.population * Math.min(strained ? 1 : Infinity, 0.997 * boost)));
        row.livestock = Math.max(0, Math.round(row.livestock * Math.min(strained ? 1 : Infinity, 0.97 * boost)));
      } else if (!strained){
        const planned = structures.filter(st => st.tribe === t.name);
        const tentBonus = Math.min(.001, ((row.familyProjects?.tent || 0) + planned.filter(st => st.kind === 'tent').length)*.0002);
        const penBonus = Math.min(.06, ((row.familyProjects?.pen || 0) + planned.filter(st => st.kind === 'pen').length)*.015);
        row.population = Math.round(row.population * ((healthy ? 1.0015 : 1.0004) + tentBonus) * boost);
        row.livestock = Math.round(row.livestock * ((healthy ? 1.02 : 1.005) + penBonus) * boost);
      }
      row.goodwill = Math.max(0, (row.goodwill || 0) - 1);
    }
    if (stalled.length) say(`Unrest or heavy levies hold back growth among: ${stalled.join(', ')}.`);
    if (healthy && stalled.length < TRIBES.length) say(`The tribes increase (${totalPopulation().toLocaleString()} souls); flocks multiply (${totalLivestock().toLocaleString()}).`);
    else if (struggling) say(`The tribes dwindle (${totalPopulation().toLocaleString()} souls); flocks scatter (${totalLivestock().toLocaleString()}).`);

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
      state.yearTracking.stations += Math.max(0, state.stationIndex - t.stations);
      state.yearTracking.months++;
      if ((t.daysFed || 0) >= DAYS_PER_MONTH) state.yearTracking.monthsFed++;
    }
    // Weekly campaign resolution: the week is one camp management turn.
    // Condition tracks (health, food, water, faith, order) move for explained
    // reasons; any track reaching zero ends the campaign.
    if (window.MannaWeekly && state.weekly){
      const weekEvents = MannaWeekly.normalizeWeekEvents({
        daysShort: daysShort,
        thirsty: state.campWater <= 0,
        sick: state.sick || 0,
        tribeRebellions: wt.tribeRebellions || 0,
        raids: wt.raids || 0,
        raidersDefeated: wt.raidersDefeated || 0,
        stolen: (wt.stolen || 0) + (wt.flocksLost || 0),
        battles: wt.battles || 0,
        battlesWon: wt.battlesWon || 0,
        judgementsGood: wt.gateGood || 0,
        judgementsPoor: wt.gatePoor || 0,
      });
      const wres = MannaWeekly.resolveWeek(state.weekly, weekEvents);
      state.weekly = wres.state;
      /* The week's condition ledger feeds the report panel. */
      state.lastWeekReport = wres.report;
      if (wres.gameOver){
        const trackName = wres.gameOver.track;
        endGame(false, `The week ends in failure because ${trackName === 'food' ? 'the people starved' : trackName === 'water' ? 'the camp died of thirst' : trackName === 'health' ? 'the people are broken' : trackName === 'faith' ? 'the people lost all faith' : 'the camp fell into open unrest'}.`);
        return;
      } else if (daysShort > 0 || wt.tribeRebellions > 0){
        say(wres.report.notes.join(' '));
      }
    }
    // The camp is raided each month for grain and flocks (raid battle):
    // the assault arrives as soon as the report closes.
    state.pendingSiegeRaid = true;
    report = buildMonthReport();
    // If the ground around the camp is spent, Israel packs up before the new
    // week-month begins and pitches the camp on fresh ground.
    checkMigration();
    // Start the next week-month immediately so a save made while the report
    // is open resumes with a clean tracking window.
    beginMonthTracking();
    if (monthOfYear(state.day + 1) === 1) beginYearTracking();
  }

  state.day += 1;
  state.dayTracking = { manna:0, water:0, wood:0, stone:0 };
  const dayHit = marchCampDaily();
  if (dayHit && dayHit.ok && state.mode === 'playing') {
    // A day's march completed: the city gate court sits at day's end, before
    // the camp settles into the new week-month.
    try { openGateCourt(); return; } catch (e) { console.warn('Gate court failed to open', e); }
  }
  if (state.mode === 'playing' && courtDueToday()){
    planWeekCourt();
    say('Petitions have gathered at the gate. Moses must weigh them before the day is out.');
    playSfx('day', 0.2);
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
    endGame(false, 'Forty years are ended, and the people have not reached the Plains of Moab.');
    return;
  }
  saveGame();
  if (monthEnd){
    state.score += 20;
    say(`Year ${yearOfMonth()}, Month ${monthName()} (${monthOfYear()}/12) begins. The pillar leads to ${currentStation()?.name || 'the Promised Land'}.`);
    playSfx('day', 0.25);
    showReport(report);
  }
}

