/* ------------------------------ time --------------------------------- */

function phaseName(h){
  if (h >= 21 || h < 5) return 'Night';
  if (h >= 18) return 'Dusk · camp rations';
  if (h >= 10) return 'Daylight';
  if (h >= 6) return 'Dawn · gather manna';
  return 'Before dawn';
}

function addGameTime(hours){
  let remaining = hours;
  while (remaining > 0.0001){
    const step = Math.min(remaining, 0.5);
    const prev = state.hour;
    let next = prev + step;
    if (next >= 24){
      state.hour = next - 24;
      crossPhases(prev, 24);
      endDay();
      crossPhases(0, state.hour);
    } else {
      state.hour = next;
      crossPhases(prev, state.hour);
    }
    remaining -= step;
  }
}

function crossPhases(a,b){
  if (a < 6 && b >= 6) dawn();
  if (a < 12 && b >= 12) meltManna();
  if (a < 18 && b >= 18) duskMeal();
  if (a < 20 && b >= 20) nightFalls();
}

function dawn(){
  state.mannaSpawned = false;
  clearRaiders('The raiders withdraw at dawn.');
  // Wood regrows slowly; stone does not regrow at all. When the area is
  // gathered out, the camp must pack up and move on (see checkMigration).
  woodNodes.forEach(n => { n.wood = Math.min(n.max, n.wood + 2); n.claimedBy = null; });
  rockNodes.forEach(n => { n.claimedBy = null; });
  // Felled palms sprout again, slowly, so the grove around camp recovers.
  if (felled.size && Math.random() < .3){
    const keys = [...felled], k = keys[Math.floor(Math.random()*keys.length)];
    if (inMap(...k.split(',').map(Number))){ felled.delete(k); markRebuild(); }
    else felled.delete(k);
  }
  people.forEach(p => { p.target = null; p.task = 'idle'; p.t = 0.4 + Math.random()*1.5; p.gatheredMonth = 0; });
  const sabbath = state.day % 7 === 0;
  if (sabbath){
    state.faith = clamp(state.faith + 7, 0, 100);
    state.health = clamp(state.health + 9, 0, 100);
    say('The Sabbath. No manna falls; the people rest and remember.');
    openDailyRoles();
    return;
  }
  spawnManna();
  openDailyRoles();
  if (state.judgesYear !== yearOfMonth()) state.pendingJudges = true;
}

function spawnManna(){
  if (state.mannaSpawned) return;
  state.mannaSpawned = true;
  const sabbath = state.day % 7 === 0;
  if (sabbath) return;
  let count = Math.max(12, Math.round(dailyQuota()*4)) + Math.floor(yearOfMonth()/6);
  if (state.day % 7 === 6) count *= 2;
  const centers = [
    { x:CAMP.x, y:CAMP.y, r:9 },
    { x:state.player.x, y:state.player.y, r:7 }
  ];
  const cur = currentStation();
  if (cur) centers.push({ x:cur.x, y:cur.y, r:7 });
  let made = 0, guard = 0;
  while (made < count && guard < count*25){
    guard++;
    const c = centers[Math.floor(rnd()*centers.length)];
    const p = findFreeNear(c.x, c.y, c.r);
    if (!p) continue;
    if (manna.some(m => Math.hypot(m.x-p.x,m.y-p.y) < 0.8)) continue;
    manna.push({ x:p.x, y:p.y, seed:rnd()*6.28 });
    made++;
  }
  if (state.day % 7 === 6) say('Double manna falls — prepare for the Sabbath.');
  else say('Manna covers the ground around the camp and the pillar.');
}

function meltManna(){
  if (!manna.length) return;
  say(`${manna.length} flakes melted in the sun.`);
  manna = [];
}

function duskMeal(){
  if (state.duskDone) return;
  state.duskDone = true;
  const yields = laborYields();
  const yielded = [];
  const materials = collectTribalMaterials();
  /* The harvest above is already capped by node supply. Record the
     shortfall against full crew capacity, drain the nodes, and feed the
     month report: spent groves and quarries are the camp's signal to move
     on. Stone never regrows. */
  const effTotals = effectiveLaborTotals();
  const dayActuals = {
    expected:{ wood: Math.round(effTotals.wood), stone: Math.round(effTotals.stone) },
    actual:{ wood: yields.wood, stone: yields.stone },
    notes:[]
  };
  for (const kind of ['wood','stone']){
    if (dayActuals.expected[kind] > dayActuals.actual[kind]){
      const why = kind === 'wood' ? 'the groves near camp are nearly cut out' : 'the quarries near camp are worked out';
      dayActuals.notes.push(`Expected ${dayActuals.expected[kind]} ${kind}, brought ${dayActuals.actual[kind]} — ${why}.`);
      if (state.monthTracking){
        state.monthTracking.gatherShort = state.monthTracking.gatherShort || { wood:0, stone:0 };
        state.monthTracking.gatherShort[kind] = (state.monthTracking.gatherShort[kind] || 0) + 1;
      }
    } else {
      drawDownNodes(kind, dayActuals.actual[kind]);
    }
  }
  state.dayActuals = dayActuals;
  for (const note of dayActuals.notes) say(note);
  for (const kind of TRIBE_RESOURCES){
    if (materials[kind]) yielded.push(`+${materials[kind]} ${kind} for the camp`);
  }
  if (yields.faith > 0.05){ state.faith = clamp(state.faith + yields.faith, 0, 100); yielded.push(`+${yields.faith.toFixed(1)} faith`); }
  if (yielded.length) say(`The tribes finish their assigned work: ${yielded.join(', ')}.`);
  const sabbath = state.day % 7 === 0;
  let quota = dailyQuota();
  if (state.day % 7 === 6) quota *= 2;
  if (sabbath) quota = Math.max(2, Math.round(dailyQuota()*0.6));

  const campFoodNeed = Math.max(0,quota-materials.householdManna);
  const food = Math.min(campFoodNeed,state.manna);
  state.manna -= food;
  const foodShort = campFoodNeed - food;
  const waterNeed = dailyWaterNeed();
  const campWaterNeed = Math.max(0,waterNeed-materials.householdWater);
  const water = Math.min(campWaterNeed,state.campWater);
  state.campWater -= water;
  const waterShort = campWaterNeed - water;
  state.campFed = foodShort === 0 && waterShort === 0;
  state.lastFoodShort = foodShort;
  state.lastWaterShort = waterShort;

  if (waterShort > 0){
    state.hydration = clamp(state.hydration - waterShort*0.5, 0, 100);
    state.health = clamp(state.health - waterShort*0.35, 0, 100);
  }

  if (foodShort === 0 && waterShort === 0){
    state.faith = clamp(state.faith + (sabbath ? 6 : 3), 0, 100);
    state.health = clamp(state.health + (sabbath ? 8 : 2), 0, 100);
    say(sabbath ? 'The Sabbath meal is shared. The camp is at peace.' : 'Dusk: the camp eats and drinks its fill.');
  } else {
    const fLoss = (foodShort/quota)*14;
    const wLoss = (waterShort/waterNeed)*10;
    state.faith = clamp(state.faith - fLoss - wLoss, 0, 100);
    state.health = clamp(state.health - foodShort*0.7 - waterShort*0.22, 0, 100);
    const bits = [];
    if (foodShort) bits.push(`${foodShort} households hungry`);
    if (waterShort) bits.push('the water is short');
    say(`Dusk warning: ${bits.join(', ')}. Repeated shortages put all tribes at risk. Assign manna and water crews at muster.`);
    playSfx('hurt', 0.25);
  }
  if (state.day % 7 === 0){
    state.faith = clamp(state.faith + 5, 0, 100);
    say('Sabbath rest restores the people.');
  }
  state.score += Math.round(state.faith);
}

function nightFalls(){
  if (state.nightDone) return;
  state.nightDone = true;
  if (state.faith < 25){
    state.faith = clamp(state.faith - 2, 0, 100);
    say('Murmuring in the dark: “Was it because there were no graves in Egypt?”');
    state.calf = clamp(state.calf + 6, 0, 100);
  } else {
    say('Night. The pillar becomes fire. Keep close to the campfire.');
  }
  if (Math.random() < 0.78) spawnRaid();
}

function renderTutorial(){
  const step = TUTORIAL_STEPS[state.tutorialStep];
  if (!step){ $('tutorialPanel').hidden = true; return; }
  $('tutorialPanel').hidden = false;
  $('tutorialStepNum').textContent = state.tutorialStep + 1;
  $('tutorialText').innerHTML = `<b>${step.title}.</b> ${step.text}`;
  $('tutorialNext').textContent = state.tutorialStep === TUTORIAL_STEPS.length - 1 ? 'Finish' : 'Next';
}
function beginTutorial(){
  if (state.mode !== 'playing') return;
  state.tutorialStep = 0;
  state.tutorialDone = false;
  state.tutorialCampSeen = false;
  renderTutorial();
}
function hideTutorial(){
  state.tutorialStep = -1;
  state.tutorialDone = true;
  $('tutorialPanel').hidden = true;
}
function advanceTutorial(){
  if (state.tutorialStep < 0) return;
  state.tutorialStep++;
  if (state.tutorialStep >= TUTORIAL_STEPS.length){
    hideTutorial();
    say('Guidance complete. Lead the people well.');
    return;
  }
  renderTutorial();
  say(`Guidance: ${TUTORIAL_STEPS[state.tutorialStep].title}.`);
}
function updateTutorial(){
  if (state.tutorialStep < 0) return;
  const step = state.tutorialStep;
  let done = false;
  if (step === 0) done = (state.monthTracking?.mannaGathered || 0) > 0 || state.manna > 0;
  else if (step === 1) done = (state.monthTracking?.waterDrawn || 0) > 0;
  else if (step === 2) done = state.tutorialCampSeen;
  else if (step === 3) done = state.visited.size > 0 || (currentStation() && dist(state.player, currentStation()) < 15);
  else if (step === 4) done = structures.some(s => s.kind === 'tower' || s.kind === 'sentry');
  else if (step === 5) done = state.mode === 'report';
  if (done) advanceTutorial();
}

