/* --------------------- tribal muster (war & watch) ---------------------
   One popup modal serves both the attack and the defense: the player chooses
   how many fighting men each tribe commits. Marking out a foe on the
   wilderness map opens the attack muster; the raid defense opens the
   defending muster. What is committed sizes the tactical battle — fewer men
   means fewer squads on the field.

   Covenant notes kept by the design: one fighting man for every fifty souls
   of Numbers 1:2-3, and Levi is set apart for the tabernacle service, so no
   war levy is drawn from them (Numbers 1:47-49). */

/* A population-based levy is an emergency defensive ceiling, not an
   offensive host. Reuse the assigned Watch crews: a tribe committing one
   of its three available crews provides one third of its remaining levy.
   This is a game abstraction, not a claim about historical crew sizes. */
function tribeRawLevy(name){
  if(name==='Levi')return 0;
  return Math.max(0,Math.round((state.tribeStats?.[name]?.population||0)/50));
}
function tribeFightingMen(name, kind='defend', duty=state.watchDuty){
  const raw=tribeRawLevy(name);
  if(!raw)return 0;
  const pool=TRIBES.reduce((sum,t)=>sum+tribeRawLevy(t.name),0);
  const remaining=Math.max(0,pool-Math.max(0,state.armyCasualties||0));
  const levy=Math.floor(raw*remaining/Math.max(1,pool));
  if((kind!=='attack'&&kind!=='defend-raid')||state.trial)return levy;
  const crews=Math.max(0,tribeCrewCap(name));
  const assigned=Math.max(0,Math.min(crews,Math.floor(duty?.[name]||0)));
  return Math.floor(levy*assigned/Math.max(1,crews));
}
// One campaign company is exactly 100 fighting men; individual casualties
// remain individual people. A standalone defense trial may use its smaller
// remaining detachment, distinctly identified instead of rounding it up.
const COMPANY_SIZE=100;
function musterUnitSize(name,kind='defend',duty=state.watchDuty){
  const raw=tribeFightingMen(name,kind,duty);
  return state.trial&&kind!=='attack'&&raw>0&&raw<COMPANY_SIZE?raw:COMPANY_SIZE;
}
function musterCompanyCap(name,kind='defend',duty=state.watchDuty){
  // A guard already stationed at a post cannot also stand in the mobile
  // emergency reserve in the same raid. Separate attacks use the confirmed duty pool.
  const stationed=kind!=='attack'&&typeof campDefenseGarrison==='function'?(campDefenseGarrison(duty).byTribe[name]||0):0;
  return Math.max(0,Math.floor((tribeFightingMen(name,kind,duty)-stationed)/musterUnitSize(name,kind,duty)));
}
function musterCompanyMen(name,kind='defend',duty=state.watchDuty){
  return musterCompanyCap(name,kind,duty)*musterUnitSize(name,kind,duty);
}
function musterPoolTotal(kind='defend',duty=state.watchDuty){
  return TRIBES.reduce((sum,t)=>sum+musterCompanyMen(t.name,kind,duty),0);
}
function companyHostLabel(men){
  const n=Math.floor(Math.max(0,men)/COMPANY_SIZE);
  return men%COMPANY_SIZE
    ? t('{m} fighting men (including trial detachments)',{m:men.toLocaleString()})
    : t(n===1?'{n} company · {m} men':'{n} companies · {m} men',{n:n.toLocaleString(),m:men.toLocaleString()});
}
function quantizeMusterMen(name,value,kind='defend'){
  const unit=musterUnitSize(name,kind);
  const n=Number(value);
  return Number.isFinite(n)?Math.max(0,Math.min(musterCompanyCap(name,kind),Math.floor(n/unit)))*unit:0;
}
/* Revalidate immediately before deployment; stale, fractional and edited
   input cannot commit more full companies than current duty can support. */
function normalizeAttackMuster(muster){
  const byTribe={};
  for(const tribe of TRIBES)byTribe[tribe.name]=quantizeMusterMen(tribe.name,muster?.byTribe?.[tribe.name],'attack');
  return {byTribe,total:musterDraftTotal(byTribe)};
}

/* How much harder the monstrous foe of the month raids for grain and flocks.
   The further along the journey, and while a raider camp still holds
   plunder, the raid grows. */
function siegeRaidScale(){
  return 1 + (state.trial ? state.stationIndex : state.visited.size)*0.12 + (state.raiderCamp ? 0.1 : 0);
}

/* Committed men -> tactical reserve points. Committing the whole muster
   reproduces the army-wide budget the old code used; committing a part only
   fields that part. Every squad costs 80 points to muster on the field. */
function siegeLevyTotal(){return musterPoolTotal()+(typeof campDefenseGarrison==='function'?campDefenseGarrison().total:0);}
function siegeReserveForMen(men, scale){
  if (!men || men <= 0) return 0;
  const full = siegeSquadCount(scale || 1);
  const frac = Math.min(1, men / Math.max(1, siegeLevyTotal()));
  return Math.max(80, Math.round(full * 80 * frac));
}

/* Rough count of tactical squads a committed force fields — shown in the
   muster summary so campaign-scale men read as battle-scale squads. */
function musterSquadEstimate(men, scale){
  if (!men || men <= 0) return 0;
  const full = siegeSquadCount(scale || 1);
  return Math.max(1, Math.round(full * Math.min(1, men / Math.max(1, siegeLevyTotal()))));
}

let musterState = null;   // open modal config: {kind, foe, withStaff, goLabel, onConfirm}
let musterDraft = null;   // {tribeName: committed men} while the modal is open

function musterTargetDraft(kind,required,even=false){
  const draft=Object.fromEntries(TRIBES.map(x=>[x.name,0]));
  const active=TRIBES.filter(x=>musterCompanyCap(x.name,kind)>0);
  const target=Math.max(0,Math.min(musterPoolTotal(kind), required));
  if(!active.length||!target)return draft;
  if(!even){
    for(const tribe of active)draft[tribe.name]=quantizeMusterMen(tribe.name,target*musterCompanyMen(tribe.name,kind)/Math.max(1,musterPoolTotal(kind)),kind);
  }
  // Entire companies only. If the required headcount is not divisible by
  // 100, the final company may exceed the target but never the tribe's cap.
  let total=musterDraftTotal(draft);
  while(total<target){
    let changed=false;
    for(const tribe of active){
      const unit=musterUnitSize(tribe.name,kind);
      if(draft[tribe.name]+unit<=musterCompanyMen(tribe.name,kind)){
        draft[tribe.name]+=unit;total+=unit;changed=true;
      }
      if(total>=target)break;
    }
    if(!changed)break;
  }
  return draft;
}
/* Saved rosters retain men for existing combat/casualty accounting; their
   displayed draft is trimmed DOWN to the current full-company capacity. */
function musterDraftFor(kind,foe,recommended=false){
  const prev=!recommended&&(kind==='attack'?state.lastMuster?.byTribe:state.watchOrder?.byTribe);
  if(prev)return Object.fromEntries(TRIBES.map(tribe=>[tribe.name,quantizeMusterMen(tribe.name,prev[tribe.name],kind)]));
  if(kind==='attack'&&foe)return musterTargetDraft(kind,foe.required);
  return Object.fromEntries(TRIBES.map(tribe=>{
    const count=musterCompanyCap(tribe.name,kind);
    const units=count?Math.max(1,Math.floor(count*(kind==='attack'?.8:.45))):0;
    return [tribe.name,units*musterUnitSize(tribe.name,kind)];
  }));
}

function musterDraftTotal(draft){
  return TRIBES.reduce((sum, t) => sum + (draft?.[t.name] || 0), 0);
}

/* Open the popup modal. cfg = {
     kind     'attack' | 'defend'-siege | 'defend-raid'
     foe      FOES entry for a named foe (attack)
     withStaff  Moses marches with the staff (attack)
     title, kicker, goLabel, intro
     onConfirm(muster) — muster = { byTribe, total }
   } */
function openMusterModal(cfg){
  musterState = {
    kind: cfg.kind || 'attack',
    foe: cfg.foe || null,
    withStaff: !!cfg.withStaff,
    title: cfg.title || 'Muster the tribes',
    kicker: cfg.kicker || 'War council',
    goLabel: cfg.goLabel || 'March',
    intro: cfg.intro || '',
    onConfirm: cfg.onConfirm || null
  };
  musterDraft = musterDraftFor(musterState.kind, musterState.foe);
  $('musterTitle').textContent = t(musterState.title);
  $('musterKicker').textContent = t(musterState.kicker);
  $('musterIntro').innerHTML = t(musterState.intro)+' '+t('Choose companies of 100 fighting men. Watch crews are daily duties; tactical squads represent battlefield units.');
  $('musterGoLabel').textContent = t(musterState.goLabel);
  renderMusterRows();
  updateMusterSummary();
  $('musterOverlay').classList.add('open');
  playSfx('click', 0.2);
}

function closeMusterModal(){
  $('musterOverlay').classList.remove('open');
  musterState = null;
  musterDraft = null;
}

/* Set the Watch — the Defend work when no raiders are yet among the tents.
   The player shapes the standing watch tribe by tribe; when raiders come,
   the watch muster opens already drawn up as ordered here. */
function openSetWatch(){
  if (state.mode !== 'playing') return;
  openMusterModal({
    kind: 'defend',
    title: 'Set the watch',
    kicker: 'Defend · the camp of Israel',
    goLabel: 'Set the watch',
    intro: t('The camp is quiet, but the watch never sleeps. Choose how many companies from each tribe stand ready against the night raiders; these troops will be ready to deploy when raiders reach the camp.'),
    onConfirm(muster){
      say(t('The watch is set: {host} stand tribe by tribe against the raiders.', { host: companyHostLabel(muster.total) }));
      saveGame();
    }
  });
}

function confirmMuster(){
  if (!musterState) return;
  const byTribe = {};
  for (const t of TRIBES) byTribe[t.name] = quantizeMusterMen(t.name,musterDraft[t.name],musterState.kind);
  const total = musterDraftTotal(byTribe);
  if (total <= 0&&musterState.kind!=='defend') return;
  if (musterState.kind === 'defend-raid' && !musteredDefenseOption({ byTribe, total })?.affordable){
    updateMusterSummary();
    return;
  }
  if (musterState.kind === 'attack') state.lastMuster = { byTribe };
  else state.watchOrder = { byTribe };   // every defence keeps the standing watch
  const cb = musterState.onConfirm;
  $('musterOverlay').classList.remove('open');
  musterState = null;
  musterDraft = null;
  if (cb) cb({ byTribe, total });
}

function setMusterRow(name,value){
  if(!musterDraft)return;
  const kind=musterState?.kind;
  const cap=musterCompanyCap(name,kind);
  const units=Math.max(0,Math.min(cap,Math.floor(Number(value))||0));
  musterDraft[name]=units*musterUnitSize(name,kind);
  const input=document.querySelector(`#musterRows [data-muster-input="${name}"]`);
  if(input)input.value=units;
  updateMusterSummary();
}

function musterQuickFill(preset){
  if(!musterDraft)return;
  const kind=musterState?.kind||'defend',foe=musterState?.foe;
  if(preset==='even'){
    const target=foe?foe.required:Math.max(COMPANY_SIZE,Math.floor(musterPoolTotal(kind)*.5/COMPANY_SIZE)*COMPANY_SIZE);
    musterDraft=musterTargetDraft(kind,target,true);
  }else{
    for(const tribe of TRIBES)musterDraft[tribe.name]=preset==='all'?musterCompanyMen(tribe.name,kind):0;
  }
  renderMusterRows();
  updateMusterSummary();
}

function renderMusterRows(){
  const box = $('musterRows');
  if (!box) return;
  box.innerHTML = TRIBES.map(tribe => {
    const cap = musterCompanyCap(tribe.name,musterState?.kind);
    const unit=musterUnitSize(tribe.name,musterState?.kind);
    const raw=tribeFightingMen(tribe.name,musterState?.kind);
    if (!cap && tribe.name !== 'Levi'){
      return `<div class="muster-row exempt"><span class="mr-id">${tribeBadge(tribe.name,22)}<div class="mr-name">${t(tribe.name)}<small>${t(raw>0?'Fewer than 100 fighting men remain — no complete company':musterState?.kind==='attack'?'No Watch crews assigned or no remaining fighting men':'No remaining fighting men')}</small></div></span><span class="mr-exempt">0</span></div>`;
    }
    if (!cap){
      return `<div class="muster-row exempt" title="Numbers 1:47-49">` +
        `<span class="mr-id">${tribeBadge(tribe.name, 22)}<div class="mr-name">${t(tribe.name)}<small>${t(priesthoodReady() ? "Priests — set apart for the tabernacle" : "Not assigned to the fighting host")}</small></div></span>` +
        `<span class="mr-exempt">${t("No war levy")}</span></div>`;
    }
    const unitTitle=unit<COMPANY_SIZE?t('Trial detachment · {n} men',{n:unit.toLocaleString()}):companyHostLabel(cap*unit);
    const duty=musterState?.kind==='attack'&&!state.trial?t('{c}/{a} Watch crews',{c:state.watchDuty?.[tribe.name]||0,a:tribeCrewCap(tribe.name)})+' · ':'';
    return `<div class="muster-row" data-tribe="${tribe.name}">` +
      `<span class="mr-id">${tribeBadge(tribe.name, 22)}<div class="mr-name">${t(tribe.name)}<small>${duty}${t('Available: {host}',{host:unitTitle})}</small></div></span>` +
      `<span class="mr-step">` +
        `<button type="button" data-muster-step="-1" data-muster-tribe="${tribe.name}" aria-label="${t('Fewer companies of {tribe}',{tribe:t(tribe.name)})}">&#8722;</button>` +
        `<input type="number" inputmode="numeric" min="0" max="${cap}" step="1" value="${Math.floor((musterDraft[tribe.name]||0)/unit)}" data-muster-input="${tribe.name}" aria-label="${t('Companies of {tribe}',{tribe:t(tribe.name)})}">` +
        `<button type="button" data-muster-step="1" data-muster-tribe="${tribe.name}" aria-label="${t('More companies of {tribe}',{tribe:t(tribe.name)})}">&#43;</button>` +
      `</span></div>`;
  }).join('');
}

/* The summary that answers "is this enough?" — recomputed on every change. */
function updateMusterSummary(){
  if (!musterState || !musterDraft) return;
  const total = musterDraftTotal(musterDraft);
  const kind = musterState.kind;
  const moses = $('musterMoses');
  if (moses){
    moses.hidden = kind !== 'defend-raid';
    if (!moses.hidden) moses.textContent = `${t("Defend as Moses · Free ·")} ${Math.round(mosesDefenseChance() * 100)}%`;
  }
  const chips = [];
  chips.push(`<div><b>${t("Committed")}</b>${companyHostLabel(total)}</div>`);
  if(kind!=='attack'&&typeof campDefenseGarrison==='function')chips.push(`<div><b>${t('Already stationed at camp posts')}</b>${companyHostLabel(campDefenseGarrison().total)}</div>`);
  if(kind==='attack'&&!state.trial){
    chips.push(`<div><b>${t('Assigned Watch crews')}</b>${companyHostLabel(musterPoolTotal('attack'))}</div>`);
    if(!musterPoolTotal('attack'))chips.push(`<div>${t('Assign enough Watch crews at morning muster for at least one full company of 100 men.')}</div>`);
    if(sabbathAttackRestricted(musterState.foe))chips.push(`<div><b>${t('Sabbath warning')}</b>${t('A voluntary attack on the Sabbath costs up to 20 morale and 12 health points per tribe and causes illness in up to 4 additional camp members. Defending the camp remains permitted.')}</div>`);
  }
  let goDisabled = total <= 0&&kind!=='defend';
  let goText = musterState.goLabel;

  if (kind === 'attack' && musterState.foe){
    const foe = musterState.foe;
    const shortfall = foe.required - total;
    chips.push(`<div><b>${t("The foe")}</b>${t(foe.scripture)} · ${t("{n} men needed · {c} companies required", { n: foe.required.toLocaleString(),c:Math.ceil(foe.required/COMPANY_SIZE).toLocaleString() })}</div>`);
    if (total > 0){
      const pct = Math.round(battleChance(foe, musterState.withStaff, total) * 100);
      chips.push(`<div><b>${t("Odds")}</b>${pct}%${shortfall > 0 ? t(" · {n} men short", { n: shortfall.toLocaleString() }) : t(" · the host is matched")}</div>`);
      if (shortfall > 0) goText = t('March under-strength');
    } else {
      chips.push(`<div><b>${t("Odds")}</b>${t("— no men committed · {n} needed", { n: foe.required.toLocaleString() })}</div>`);
    }
  } else if (kind === 'defend-raid'){
    const squads = Math.min(26,Math.floor(total/100));
    if (squads) chips.push(`<div><b>${t('The field')}</b>${t('about {n} squad{s} deployed to hold the camp', { n: squads, s: squads === 1 ? '' : 's' })}</div>`);
  } else {
    const squads = musterSquadEstimate(total, musterState.kind === 'attack' ? 1 : siegeRaidScale());
    if (squads) chips.push(`<div><b>${t('The field')}</b>${t("about {n} squad{s} of Israel's host", { n: squads, s: squads === 1 ? '' : 's' })}</div>`);
  }

  if (kind === 'defend-raid'){
    const opt = musteredDefenseOption({ byTribe: musterDraft, total });
    if (opt){
      chips.push(`<div><b>${t('The defense')}</b>${t("the tribes' men deploy on the camp field — watch the fight unfold")}</div>`);
      chips.push(`<div><b>${t("Provisions needed")}</b>${t("{m} manna · {w} water", { m: opt.manna, w: opt.water })}</div>`);
      chips.push(`<div><b>${t("Camp stores")}</b>${t("{m} manna · {w} water", { m: state.manna, w: Math.floor(state.campWater) })}</div>`);
      if (!opt.affordable){
        goDisabled = true;
        goText = t('Provisions fall short');
        const missing = [
          opt.manna > state.manna ? `${opt.manna - state.manna} manna` : '',
          opt.water > state.campWater ? `${Math.ceil(opt.water - state.campWater)} water` : ''
        ].filter(Boolean).join(' and ');
        chips.push(`<div><b>${t("Short by {m}", { m: missing })}</b>${t("Defend with the standing watch without additional supplies.")}</div>`);
      }
    }
  }

  const box = $('musterSummary');
  if (box) box.innerHTML = chips.join('');
  if(kind==='attack'&&sabbathAttackRestricted(musterState.foe)&&total>0)goText=t('Consider Sabbath attack');
  const go = $('musterGo');
  if (go){
    go.disabled = goDisabled;
    $('musterGoLabel').textContent = t(goText);
  }
}

/* A defense mustered across the tribes: the weighted martial temper of the
   tribes that march, and how much of Israel's muster stands in the line. */
function musteredDefenseOption(muster){
  let men = 0, temperSun = 0;
  for (const t of TRIBES){
    const m = muster?.byTribe?.[t.name] || 0;
    if (m > 0){ men += m; temperSun += m * (TRIBE_MARTIAL[t.name] ?? 0.85); }
  }
  if (!men) return null;
  const martial = temperSun / men;
  const share = men / Math.max(1, musterPoolTotal());
  const { pressure } = raidPressure();
  const protection=typeof raidEncounterProtection==='function'?raidEncounterProtection().bonus:0;
  const chance = clamp(
    0.30 + martial*0.28 + Math.min(0.12, share*1.1) + (state.faith-50)/320 +
    protection - pressure,
    0.18, 0.94);
  const manna = 1 + Math.round(martial*1.6);
  const water = martial >= 1.05 ? 2 : 1;
  // Where the loss lands when the line breaks: drawn among the tribes that
  // marched, in proportion to the men they sent.
  let r = Math.random() * men;
  let bearer = TRIBES[0].name;
  for (const t of TRIBES){
    const m = muster?.byTribe?.[t.name] || 0;
    if (m <= 0) continue;
    r -= m;
    if (r <= 0){ bearer = t.name; break; }
  }
  return { chance, manna, water, martial, share, tribe: bearer, row: state.tribeStats[bearer],
    affordable: state.manna >= manna && state.campWater >= water };
}

/* -------- wiring for the popup itself (input, steppers, buttons) ------ */
(function wireMuster(){
  const rows = document.getElementById('musterRows');
  if (!rows) return;
  rows.addEventListener('input', e => {
    const input = e.target.closest('[data-muster-input]');
    if (!input || !musterDraft) return;
    setMusterRow(input.dataset.musterInput,input.value);
  });
  rows.addEventListener('click', e => {
    const btn = e.target.closest('[data-muster-step]');
    if (!btn || !musterDraft) return;
    const name = btn.dataset.musterTribe;
    const dir=Number(btn.dataset.musterStep);
    setMusterRow(name,Math.floor((musterDraft[name]||0)/musterUnitSize(name,musterState?.kind))+dir);
    playSfx('click', 0.12);
  });
  $('musterQuickEven')?.addEventListener('click', () => musterQuickFill('even'));
  $('musterQuickAll')?.addEventListener('click', () => musterQuickFill('all'));
  $('musterQuickNone')?.addEventListener('click', () => musterQuickFill('none'));
  $('musterGo')?.addEventListener('click', () => { playSfx('click', 0.15); confirmMuster(); });
  $('musterMoses')?.addEventListener('click', () => {
    if (musterState?.kind !== 'defend-raid' || state.mode !== 'raid' || !raiders.length) return;
    closeMusterModal();
    resolveRaidDefense('moses');
  });
  $('musterNo')?.addEventListener('click', () => { playSfx('click', 0.12); closeMusterModal(); });
})();
