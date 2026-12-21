/* --------------------- tribal muster (war & watch) ---------------------
   One popup modal serves both the attack and the defense: the player chooses
   how many fighting men each tribe commits. Marking out a foe on the
   wilderness map opens the attack muster; the raid defense opens the
   defending muster. What is committed sizes the tactical battle — fewer men
   means fewer squads on the field.

   Covenant notes kept by the design: one fighting man for every fifty souls
   of Numbers 1:2-3, and Levi is set apart for the tabernacle service, so no
   war levy is drawn from them (Numbers 1:47-49). */

/* Fighting men a tribe can send: one man per fifty souls, never from Levi. */
function tribeFightingMen(name){
  if (name === 'Levi') return 0;
  const row = state.tribeStats ? state.tribeStats[name] : null;
  return Math.max(0, Math.round((row?.population || 0) / 50));
}

/* Every fighting man of Israel the muster can draw on. */
function musterPoolTotal(){
  return TRIBES.reduce((sum, t) => sum + tribeFightingMen(t.name), 0);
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
function siegeReserveForMen(men, scale){
  if (!men || men <= 0) return 0;
  const full = siegeSquadCount(scale || 1);
  const frac = Math.min(1, men / Math.max(1, musterPoolTotal()));
  return Math.max(80, Math.round(full * 80 * frac));
}

/* Rough count of tactical squads a committed force fields — shown in the
   muster summary so campaign-scale men read as battle-scale squads. */
function musterSquadEstimate(men, scale){
  if (!men || men <= 0) return 0;
  const full = siegeSquadCount(scale || 1);
  return Math.max(1, Math.round(full * Math.min(1, men / Math.max(1, musterPoolTotal()))));
}

let musterState = null;   // open modal config: {kind, foe, withStaff, goLabel, onConfirm}
let musterDraft = null;   // {tribeName: committed men} while the modal is open

function musterStepFor(cap){
  return cap >= 4000 ? 100 : cap >= 1000 ? 50 : 25;
}

/* The draft the modal opens with: for a defence, the standing watch set by
   the player; for an attack, the last muster the
   tribes fielded — each trimmed to what the tribes still have. Otherwise a
   fighting share. */
function musterDraftFor(kind, foe){
  const prev = (kind === 'attack'
    ? state.lastMuster?.byTribe
    : state.watchOrder?.byTribe) || null;
  const draft = {};
  for (const t of TRIBES){
    const cap = tribeFightingMen(t.name);
    if (!cap){ draft[t.name] = 0; continue; }
    let want;
    if (prev) want = prev[t.name] || 0;
    else if (kind === 'attack' && foe){
      // Draw the foe's required host tribe by tribe, in each tribe's share
      // of Israel's muster — a thousand from every tribe, as at Midian.
      const pool = Math.max(1, TRIBES.reduce((s,x) => s + tribeFightingMen(x.name), 0));
      want = Math.round(foe.required * cap / pool);
    } else want = Math.floor(cap * (kind === 'attack' ? 0.8 : 0.45));
    draft[t.name] = Math.max(0, Math.min(cap, want));
  }
  // A named foe asks for a set host: top the draft up tribe by tribe until it
  // meets the need or every tribe stands empty.
  if (kind === 'attack' && foe){
    let shortfall = foe.required - musterDraftTotal(draft);
    const order = TRIBES.slice().sort((a,b) => TRIBE_MARTIAL[b.name]-TRIBE_MARTIAL[a.name]);
    for (let guard = 0; shortfall > 0 && guard < 24; guard++){
      let moved = false;
      for (const t of order){
        const cap = tribeFightingMen(t.name);
        const add = Math.min(shortfall, musterStepFor(cap));
        if (draft[t.name] + add <= cap){ draft[t.name] += add; shortfall -= add; moved = true; }
        if (shortfall <= 0) break;
      }
      if (!moved) break;
    }
  }
  return draft;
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
  $('musterIntro').innerHTML = t(musterState.intro);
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
    intro: t('The camp is quiet, but the watch never sleeps. Choose tribe by tribe how many stand ready against the night raiders; these troops will be ready to deploy when raiders reach the camp.'),
    onConfirm(muster){
      say(t('The watch is set: {n} men stand tribe by tribe against the raiders.', { n: muster.total.toLocaleString() }));
      saveGame();
    }
  });
}

function confirmMuster(){
  if (!musterState) return;
  const total = musterDraftTotal(musterDraft);
  if (total <= 0) return;
  const byTribe = {};
  for (const t of TRIBES) byTribe[t.name] = Math.max(0, musterDraft[t.name] || 0);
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

function setMusterRow(name, value){
  const cap = tribeFightingMen(name);
  musterDraft[name] = Math.max(0, Math.min(cap, Math.round(value) || 0));
  const input = document.querySelector(`#musterRows [data-muster-input="${name}"]`);
  if (input) input.value = musterDraft[name];
  updateMusterSummary();
}

function musterQuickFill(kind){
  if (!musterDraft) return;
  const foe = musterState?.foe || null;
  for (const t of TRIBES){
    const cap = tribeFightingMen(t.name);
    if (!cap){ musterDraft[t.name] = 0; continue; }
    if (kind === 'none') musterDraft[t.name] = 0;
    else if (kind === 'all') musterDraft[t.name] = cap;
    else {
      // Even share: an attack aims for the foe's required host, a defense
      // turns out half the muster.
      const target = foe ? foe.required : Math.round(musterPoolTotal() * 0.5);
      musterDraft[t.name] = Math.min(cap, Math.round(target / TRIBES.filter(x => tribeFightingMen(x.name) > 0).length));
    }
  }
  renderMusterRows();
  updateMusterSummary();
}

function renderMusterRows(){
  const box = $('musterRows');
  if (!box) return;
  box.innerHTML = TRIBES.map(tribe => {
    const cap = tribeFightingMen(tribe.name);
    if (!cap){
      return `<div class="muster-row exempt" title="Numbers 1:47-49">` +
        `<span class="mr-id">${tribeBadge(tribe.name, 22)}<div class="mr-name">${t(tribe.name)}<small>${t(priesthoodReady() ? "Priests — set apart for the tabernacle" : "Not assigned to the fighting host")}</small></div></span>` +
        `<span class="mr-exempt">${t("No war levy")}</span></div>`;
    }
    const step = musterStepFor(cap);
    return `<div class="muster-row" data-tribe="${tribe.name}">` +
      `<span class="mr-id">${tribeBadge(tribe.name, 22)}<div class="mr-name">${t(tribe.name)}<small>${t('up to {n} men', { n:cap.toLocaleString() })}</small></div></span>` +
      `<span class="mr-step">` +
        `<button type="button" data-muster-step="-1" data-muster-tribe="${tribe.name}" aria-label="${t('Fewer men of {tribe}',{tribe:tribe.name})}">&#8722;</button>` +
        `<input type="number" inputmode="numeric" min="0" max="${cap}" step="${step}" value="${musterDraft[tribe.name] || 0}" data-muster-input="${tribe.name}" aria-label="${t('Men of {tribe}',{tribe:tribe.name})}">` +
        `<button type="button" data-muster-step="1" data-muster-tribe="${tribe.name}" aria-label="${t('More men of {tribe}',{tribe:tribe.name})}">&#43;</button>` +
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
  chips.push(`<div><b>${t("Committed")}</b>${t("{n} fighting men", { n: total.toLocaleString() })}</div>`);
  let goDisabled = total <= 0;
  let goText = musterState.goLabel;

  if (kind === 'attack' && musterState.foe){
    const foe = musterState.foe;
    const shortfall = foe.required - total;
    chips.push(`<div><b>${t("The foe")}</b>${t(foe.scripture)} · ${t("{n} needed", { n: foe.required.toLocaleString() })}</div>`);
    if (total > 0){
      const pct = Math.round(battleChance(foe, musterState.withStaff, total) * 100);
      chips.push(`<div><b>${t("Odds")}</b>${pct}%${shortfall > 0 ? t(" · {n} men short", { n: shortfall.toLocaleString() }) : t(" · the host is matched")}</div>`);
      if (shortfall > 0) goText = t('March under-strength');
    } else {
      chips.push(`<div><b>${t("Odds")}</b>${t("— no men committed · {n} needed", { n: foe.required.toLocaleString() })}</div>`);
    }
  } else if (kind === 'defend-raid'){
    const squads = musterSquadEstimate(total, siegeRaidScale());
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
        chips.push(`<div><b>${t("Short by {m}", { m: missing })}</b>${t("Defend as Moses without using supplies.")}</div>`);
      }
    }
  }

  const box = $('musterSummary');
  if (box) box.innerHTML = chips.join('');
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
  const towers = structures.filter(s => s.kind === 'tower').length;
  const sentries = structures.filter(s => s.kind === 'sentry').length;
  const { pressure } = raidPressure();
  const chance = clamp(
    0.30 + martial*0.28 + Math.min(0.12, share*1.1) + (state.faith-50)/320 +
    towers*0.07 + sentries*0.028 + Math.min(0.10, laborTotals().watch * 0.012) - pressure,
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
    const cap = tribeFightingMen(input.dataset.musterInput);
    let v = Math.round(Number(input.value));
    if (!Number.isFinite(v)) v = 0;
    musterDraft[input.dataset.musterInput] = Math.max(0, Math.min(cap, v));
    updateMusterSummary();
  });
  rows.addEventListener('click', e => {
    const btn = e.target.closest('[data-muster-step]');
    if (!btn || !musterDraft) return;
    const name = btn.dataset.musterTribe;
    const cap = tribeFightingMen(name);
    const dir = Number(btn.dataset.musterStep);
    setMusterRow(name, (musterDraft[name] || 0) + dir * musterStepFor(cap));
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
