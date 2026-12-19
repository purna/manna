
let musterCopyFrom = null;
let musterView = 'overview'; // 'overview' or a tribe name
let musterTribeTab = 'work';
let musterOverviewTab = 'tribes';

function selectMusterOverviewTab(tab, focus){
  musterOverviewTab = tab;
  renderRoleMuster();
  $('rolesOverlay').querySelector('.roles-body').scrollTop = 0;
  if (focus) $('musterOverviewTab-' + tab)?.focus({preventScroll:true});
}

function selectMusterTribeTab(tab, focus){
  musterTribeTab = tab;
  renderRoleMuster();
  if (focus) $('muster-tab-' + tab)?.focus({preventScroll:true});
}

const BUILD_MATERIALS = ['wood','stone'];
const CONSTRUCTION_MATERIALS = [...BUILD_MATERIALS,'wool'];
const CAMP_BUILDINGS = ['tent','pen','granary','sentry','tower'];

const TRIBE_RESOURCES = ['manna','water','wood','stone','wool'];

function tribeHarvests(){
  const totals = laborYields();
  const manna = totals.manna ? Math.max(1, Math.round(totals.manna * (state.harvestMod || 1))) : 0;
  const harvests = Object.fromEntries(TRIBES.map(t => [t.name, {}]));
  for (const [kind,amount] of [['manna',manna],['water',totals.water],['wool',flockWoolYield()]]){
    const weights = TRIBES.map(t => kind === 'wool' ? state.tribeStats?.[t.name]?.livestock || 0 : state.tribeRoles?.[t.name]?.[kind] || 0);
    const weight = weights.reduce((sum,n) => sum+n,0);
    let seen = 0, issued = 0;
    TRIBES.forEach((t,i) => {
      seen += weights[i];
      const share = weight ? Math.round(amount*seen/weight) : 0;
      harvests[t.name][kind] = share-issued;
      issued = share;
    });
  }
  return harvests;
}

function tribeMaterialPlan(name, harvests = tribeHarvests()){
  const row = state.tribeStats?.[name] || {};
  const alloc = state.tribeRoles?.[name] || {};
  const gathered = { ...harvests[name], wood:alloc.wood || 0, stone:alloc.stone || 0 };
  const camp = {}, kept = {};
  for (const kind of TRIBE_RESOURCES){
    const levy = row.materialLevy?.[kind] ?? (BUILD_MATERIALS.includes(kind) ? 0 : gathered[kind]);
    camp[kind] = Math.min(gathered[kind], Math.max(0, Math.floor(Number(levy) || 0)));
    kept[kind] = gathered[kind]-camp[kind];
  }
  // Count only explicitly chosen levies toward unrest. Existing automatic
  // pooling of food, water and wool remains the default for older saves.
  const chosen = TRIBE_RESOURCES.filter(kind => BUILD_MATERIALS.includes(kind) || row.materialLevy?.[kind] != null);
  const chosenTotal = chosen.reduce((sum,kind) => sum+gathered[kind],0);
  const chosenLevy = chosen.reduce((sum,kind) => sum+camp[kind],0);
  return {gathered,camp,kept,heavy:chosenTotal > 0 && chosenLevy > chosenTotal*2/3};
}

function campMaterialPlan(){
  const totals = { ...Object.fromEntries(TRIBE_RESOURCES.map(kind => [kind,0])), householdManna:0, householdWater:0 };
  const harvests = tribeHarvests();
  for (const tribe of TRIBES){
    const {camp,kept} = tribeMaterialPlan(tribe.name,harvests);
    totals.householdManna += kept.manna;
    totals.householdWater += kept.water;
    for (const kind of TRIBE_RESOURCES) totals[kind] += camp[kind];
  }
  return totals;
}

function collectTribalMaterials(){
  const harvests = tribeHarvests();
  const transfers = { ...Object.fromEntries(TRIBE_RESOURCES.map(kind => [kind,0])), householdManna:0, householdWater:0 };
  for (const tribe of TRIBES){
    const {kept,camp,heavy} = tribeMaterialPlan(tribe.name,harvests);
    for (const kind of TRIBE_RESOURCES) transfers[kind] += camp[kind];
    const row = state.tribeStats?.[tribe.name];
    if (!row) continue;
    row.familyMaterials ||= {};
    for (const kind of CONSTRUCTION_MATERIALS) row.familyMaterials[kind] = (row.familyMaterials[kind] || 0) + kept[kind];
    transfers.householdManna += kept.manna;
    transfers.householdWater += kept.water;
    if (heavy){
      const wasStrained = tribeGrowthStrained(row);
      row.levyHeavyDays = (row.levyHeavyDays || 0) + 1;
      row.unrest = clamp((row.unrest || 0) + 4, 0, 100);
      if (!wasStrained && tribeGrowthStrained(row)) say(`Tribe warning: heavy levies threaten growth for ${tribe.name}. Reduce its contribution at muster.`);
    }
  }
  for (const kind of [...CONSTRUCTION_MATERIALS,'manna']) state[kind] = (state[kind] || 0) + transfers[kind];
  state.campWater = Math.min(100,(state.campWater || 0) + transfers.water);
  return transfers;
}

function tribeGrowthStrained(row){
  return (row.levyHeavyDays || 0) >= 3 || row.unrest >= 55;
}

function advanceTribeProjects(row){
  const stock = row.familyMaterials ||= {};

  const projects = row.familyProjects ||= {tent:0,pen:0};
  const first = projects.tent <= projects.pen ? 'tent' : 'pen';
  for (const kind of [first,first === 'tent' ? 'pen' : 'tent']){
    const cost = costOf(kind);
    if (missingMaterials(cost,stock).length) continue;
    spendMaterials(cost,stock);
    projects[kind]++;
    break;
  }
  const strained = tribeGrowthStrained(row);
  row.levyHeavyDays = 0;
  return strained;
}

function flockWoolYield(){
  const flocks = totalLivestock();
  return state.day % 7 === 0 || flocks <= 0 ? 0 : Math.ceil(flocks / 100);
}

function buildingCapacity(kind,wood,stone,wool = 0){
  const stock = {wood,stone,wool};
  const cost = costOf(kind);
  return Math.min(...CONSTRUCTION_MATERIALS.filter(material => cost[material])
    .map(material => Math.floor(stock[material]/cost[material]))) + (state.defenseStore?.[kind] || 0);
}

function stepperButton(type,tribe,key,delta,enabled,label){
  const data = type === 'role'
    ? `data-role-tribe="${tribe}" data-role-key="${key}" data-role-delta="${delta}"`
    : `data-levy-tribe="${tribe}" data-levy-kind="${key}" data-levy-delta="${delta}"`;
  return `<button type="button" class="muster-stepper" ${data} ${enabled ? '' : 'disabled'} aria-label="${label}" title="${label}">` +
    `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12${delta > 0 ? 'M12 6v12' : ''}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`;
}

function renderRoleMuster(){
  const totals = effectiveLaborTotals();
  const yields = laborYields(totals);
  const { sabbath, sixth } = musterDayInfo();
  const totalCap = TRIBES.reduce((sum, t) => sum + tribeCrewCap(t.name), 0);
  const assigned = LABOR_ROLES.reduce((sum, role) => sum + totals[role.id], 0);
  const needs = musterNeeds();
  $('rolesKicker').textContent = `Year ${yearOfMonth()} · Month ${monthName()} · Day ${dayOfMonth()} · morning muster`;
  $('musterBanner').hidden = !sabbath && !sixth && !musterCopyFrom;
  $('musterBanner').innerHTML = musterCopyFrom
    ? `<span>Copying <b>${musterCopyFrom}</b>'s plan — tap Paste on another tribe</span>` +
      `<button data-paste-idle>Paste idle</button><button data-copy-cancel>Done</button>`
    : sabbath
      ? `<span>The Sabbath — no manna falls today. Set crews to keep order and guard the camp.</span>`
      : sixth
        ? `<span>The sixth day — double manna falls tonight. Set twice the gatherers for the Sabbath table.</span>`
        : '';
  // The whole camp's reading — tonight's yields and every need — belongs to
  // the All tribes overview only; a single tribe's page stays clean.
  const overview = (musterView || 'overview') === 'overview';
  $('musterOverviewTabs').hidden = !overview;
  $('musterOverviewTribes').hidden = overview && musterOverviewTab !== 'tribes';
  $('musterOverviewNeeds').hidden = !overview || musterOverviewTab !== 'needs';
  $('musterOverviewStores').hidden = !overview || musterOverviewTab !== 'stores';
  const needsCount = needs.filter(need => !need.met).length;
  $('musterOverviewTab-needs').textContent = needsCount ? `Camp needs (${needsCount})` : 'Camp needs';
  for (const id of ['tribes','needs','stores']){
    const button = $('musterOverviewTab-' + id);
    button.setAttribute('aria-selected',String(id === musterOverviewTab));
    button.tabIndex = id === musterOverviewTab ? 0 : -1;
  }
  $('roleAssignmentStatus').textContent = '';
  $('roleSummary').hidden = !overview;
  if (overview){
    const contributions = campMaterialPlan();
    const wood = state.wood + contributions.wood, stone = state.stone + contributions.stone;
    const wool = (state.wool || 0) + contributions.wool;
    const availableWater = Math.min(100, state.campWater + contributions.water);
    /* Honest projection: weary tribes gather less, and wood and stone can
       only be brought home if the nodes near camp still hold stock. */
    const wearied = TRIBES.filter(t => tribeFatigueMod(t.name) < 1);
    const woodStock = nodeSupply('wood'), stoneStock = nodeSupply('stone');
    const woodNote = contributions.wood > woodStock ? ` The groves near camp hold only ${woodStock} wood — expect less at dusk.` : '';
    const stoneNote = contributions.stone > stoneStock ? ` The quarries near camp hold only ${stoneStock} stone.` : '';
    const wearyNote = wearied.length ? ` <span class="weary-note">Weary crews: ${wearied.map(t => `${t.name} −${Math.round((1-tribeFatigueMod(t.name))*100)}%`).join(', ')} — give them camp or watch duty, or an idle day, to rest.</span>` : '';
    $('musterSupplies').innerHTML = `<h3>Projected camp stores at dusk</h3><p>${state.manna + contributions.manna} manna and ${availableWater} water before the meal. ${wood} wood and ${stone} stone after tribal contributions of ${contributions.wood} wood and ${contributions.stone} stone. ${wool} wool after collecting ${contributions.wool} from the flocks.${contributions.householdManna || contributions.householdWater ? ` Households keep ${contributions.householdManna} manna and ${contributions.householdWater} water for today’s meal.` : ''}${woodNote}${stoneNote}${wearyNote}</p>` +
      '<div class="role-summary">' + CAMP_BUILDINGS.map(kind =>
        `<span>${BUILD_LABELS[kind]} <b>${buildingCapacity(kind,wood,stone,wool)}</b> · ${costLabel(kind)}</span>`).join('') +
      '</div><small>Each count shows how many you could build if you spent the stores on that structure. Select a tribe to change its contribution.</small>';
  }
  if (overview){
    $('roleSummary').innerHTML =
      `<span>Crews <b>${assigned}/${totalCap}</b></span>` +
      `<span>Manna <b>${sabbath ? '—' : `+${yields.manna}`}</b></span>` +
      `<span>Water <b>+${yields.water}</b></span>` +
      `<span>Wood gathered <b>+${yields.wood}</b></span>` +
      `<span>Stone gathered <b>+${yields.stone}</b></span>` +
      `<span>Faith <b>+${yields.faith.toFixed(1)}</b></span>` +
      `<span>Watch <b>${yields.watch}</b></span>`;
    $('roleNeeds').innerHTML = needs.map(need => {
      const available = need.crews > 0 ? musterIdleCrews(need.id) : 0;
      const count = Math.min(need.crews, available);
      const action = count
        ? `<button type="button" data-muster-need="${need.id}" aria-label="Assign ${count} idle ${count === 1 ? 'crew' : 'crews'} to ${need.label}">Assign ${count} ${count === 1 ? 'crew' : 'crews'}</button>`
        : '';
      const shortfall = need.crews > available
        ? (available ? `<small>${available} of ${need.crews} needed are free</small>` : '<small>Free a crew in a tribe’s plan</small>')
        : '';
      return `<div class="need-chip ${need.met ? 'met' : need.urgent ? 'short' : 'warn'}" data-need-card="${need.id}" tabindex="-1">` +
        `<b>${need.label}</b><span>${need.text}</span>${action}${shortfall}</div>`;
    }).join('');
  }

  const view = musterView || 'overview';
  const idle = totalCap - assigned;
  /* Tribes with cases before the judges are flagged in the summary. */
  const caseOffenders = buildOffenders(9999);
  const caseCounts = {};
  for (const o of caseOffenders) caseCounts[o.tribe] = (caseCounts[o.tribe] || 0) + 1;
  const caseChip = (name) => caseCounts[name]
    ? `<span class="ov-cases" title="${caseCounts[name]} case${caseCounts[name] > 1 ? 's' : ''} before the judges — open ${name} to act">${caseCounts[name]}</span>`
    : '';

  /* ---- Left-hand rail: shown inside a tribe's page, not on the overview ---- */
  $('musterRail').hidden = view === 'overview';
  $('musterRail').innerHTML =
    `<button class="rail-item${view === 'overview' ? ' sel' : ''}" data-muster-nav="overview">` +
      `<span class="rail-glyph" aria-hidden="true">${SVG(`<path d="M4 5.5h16M4 12h16M4 18.5h16" stroke="${IO}" stroke-width="2" stroke-linecap="round"/>`)}</span>` +
      `<span class="rail-name"><b>All tribes</b><i>Overview</i></span>` +
      `<span class="rail-tag">${assigned}/${totalCap}</span>` +
    `</button>` +
    TRIBES.map(t => {
      const cap = tribeCrewCap(t.name);
      const alloc = state.tribeRoles[t.name] || emptyTribeRoles()[t.name];
      const used = roleAllocationTotal(alloc);
      const row = state.tribeStats[t.name] || { population:t.population, unrest:0 };
      const unrest = Math.round(row.unrest || 0);
      return `<button class="rail-item${view === t.name ? ' sel' : ''}" data-muster-nav="${t.name}">` +
        `${tribeBadge(t.name)}` +
        `<span class="rail-name"><b>${t.name}</b><i>${used}/${cap} crews</i>` +
          `<i class="unrest-bar" style="--uc:${unrestColor(unrest)}"><u style="width:${unrest}%"></u></i>` +
        `</span>` +
        `${caseChip(t.name)}` +
        `<span class="rail-tag${used < cap ? ' idle' : ''}">${Math.round(used/cap*100)}%</span>` +
      `</button>`;
    }).join('');

  /* ---- Detail panel ---- */
  if (view === 'overview'){
    const head = `<div class="ov-row ov-head">` +
      `<div class="ov-who"><span class="head-tribe">Tribe</span></div>` +
      `<div class="ov-crews"><span class="head-tribe">Crews</span></div>` +
      `<div class="ov-roles">${LABOR_ROLES.map(role =>
        `<span class="mini-head" title="${role.label} — ${role.hint}">${role.icon}</span>`).join('')}</div>` +
      `<div class="ov-act"><span class="head-tribe">Plan</span></div>` +
    `</div>`;
    const rows = TRIBES.map(t => {
      const materials = tribeMaterialPlan(t.name);
      const cap = tribeCrewCap(t.name);
      const alloc = state.tribeRoles[t.name] || emptyTribeRoles()[t.name];
      const used = roleAllocationTotal(alloc);
      const isSource = musterCopyFrom === t.name;
      const actions = isSource
        ? `<span class="copy-chip">source</span>`
        : musterCopyFrom
          ? `<button class="paste-btn" data-paste-tribe="${t.name}" title="Copy ${musterCopyFrom}'s plan onto ${t.name}">Paste</button>`
          : `<button class="copy-btn" data-copy-tribe="${t.name}" title="Copy ${t.name}'s plan to another tribe" aria-label="Copy ${t.name}'s plan">⧉</button>`;
      return `<div class="ov-row${caseCounts[t.name] ? ' has-cases' : ''}" data-muster-nav="${t.name}" role="button" tabindex="0">` +
        `<div class="ov-who">${tribeBadge(t.name)}<b>${t.name}</b>${caseChip(t.name)}${materials.gathered.wood || materials.gathered.stone ? `<small class="ov-levy" title="Contribution to camp">${materials.camp.wood}/${materials.gathered.wood} wood · ${materials.camp.stone}/${materials.gathered.stone} stone</small>` : ''}</div>` +
        `<div class="ov-crews"><b>${used}</b><i>/${cap}</i>${tribeFatigueMod(t.name) < 1 ? `<small class="weary-chip" title="Hard duty without rest — crews gather less">weary −${Math.round((1-tribeFatigueMod(t.name))*100)}%</small>` : ''}</div>` +
        `<div class="ov-roles">${LABOR_ROLES.map(role =>
          `<span class="ov-cell${role.id === 'watch' && !canAssignRole(t.name, role.id) ? ' muted' : ''}" title="${role.label}">${alloc[role.id] || 0}</span>`).join('')}</div>` +
        `<div class="ov-act">${actions}</div>` +
      `</div>`;
    });
    const half = Math.ceil(rows.length/2);
    $('musterDetail').innerHTML =
      `<div class="ov-list">` +
        `<div class="ov-col">${head}${rows.slice(0, half).join('')}</div>` +
        `<div class="ov-col">${head}${rows.slice(half).join('')}</div>` +
      `</div>`;
    $('roleHint').textContent = musterCopyFrom
      ? `Tap Paste on a tribe to stamp ${musterCopyFrom}'s plan onto it, or paste onto all idle tribes at once.`
      : `Select a tribe to edit its crew assignments. Red numbers count cases for the elders.`;
  } else {
    const t = TRIBES.find(tr => tr.name === view);
    if (!t){ musterView = 'overview'; return renderRoleMuster(); }
    const cap = tribeCrewCap(t.name);
    const alloc = state.tribeRoles[t.name] || emptyTribeRoles()[t.name];
    const used = roleAllocationTotal(alloc);
    const row = state.tribeStats[t.name] || { population:t.population, unrest:0 };
    const unrest = Math.round(row.unrest || 0);
    const isSource = musterCopyFrom === t.name;
    const actions = isSource
      ? `<span class="copy-chip">source</span>`
      : musterCopyFrom
        ? `<button class="paste-btn" data-paste-tribe="${t.name}" title="Copy ${musterCopyFrom}'s plan onto ${t.name}">Paste</button>`
        : `<button class="copy-btn" data-copy-tribe="${t.name}" title="Copy ${t.name}'s plan to another tribe" aria-label="Copy ${t.name}'s plan">⧉</button>`;
    const cells = LABOR_ROLES.map(role => {
      const n = alloc[role.id] || 0;
      if (!canAssignRole(t.name, role.id)){
        return `<div class="unit-cell locked" title="Levi is set apart for service at the tabernacle and was excluded from the military census (Numbers 1:47-49). Its crews do not stand guard.">` +
          `<span class="u-ico">${role.icon}</span>` +
          `<span class="u-lock" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="#a8916a" stroke-width="2.4" stroke-linecap="round"/></svg></span>` +
          `<small>set apart</small></div>`;
      }
      const mannaRest = sabbath && role.id === 'manna';
      const canAdd = used < cap && !mannaRest;
      const addTitle = mannaRest ? 'No manna falls on the Sabbath' : `Add ${role.label} crew`;
      return `<div class="unit-cell" title="${role.label} — ${role.hint}">` +
        `<span class="u-ico">${role.icon}</span>` +
        `<span class="u-name">${role.short}</span>` +
        `<b class="u-count">${n}</b>` +
        `<div class="u-btns">` +
          stepperButton('role',t.name,role.id,-1,n>0,`Fewer ${role.label} crews for ${t.name}`) +
          stepperButton('role',t.name,role.id,1,canAdd,addTitle + ' for ' + t.name) +
        `</div></div>`;
    }).join('');
    const materials = tribeMaterialPlan(t.name);
    const owned = row.familyMaterials || {};
    const cases = caseOffenders.filter(o => o.tribe === t.name);
    const projects = row.familyProjects || {};
    const contributionControls = TRIBE_RESOURCES.map(kind => {
      const total = materials.gathered[kind], sent = materials.camp[kind];
      const label = kind[0].toUpperCase() + kind.slice(1);
      return `<div class="levy-row"><b>${label}</b><div class="levy-stepper">` +
        stepperButton('levy',t.name,kind,-1,sent>0,`Keep more ${kind} with ${t.name}`) +
        `<output aria-label="${label} sent to camp">${sent}/${total}</output>` +
        stepperButton('levy',t.name,kind,1,sent<total,`Send more ${kind} from ${t.name} to camp`) +
        `</div><span>${sent} to camp · ${materials.kept[kind]} stays</span></div>`;
    }).join('');
    const household = `<div class="muster-materials"><h3>Share the harvest</h3><p>Choose what goes to the camp. Households use their food and water today and save building materials.</p>${contributionControls}` +
      `<p>Tribal reserve: ${owned.wood || 0} wood, ${owned.stone || 0} stone, ${owned.wool || 0} wool · household projects: ${projects.tent || 0} tents, ${projects.pen || 0} pens · heavy levies this month: ${row.levyHeavyDays || 0}.</p>` +
      (materials.heavy ? '<p class="levy-warning">Heavy levy: this raises unrest. Three heavy levies in a month pause population and flock growth.</p>'
        : '<p>Materials kept by the tribe fund a tent or pen at month’s end.</p>') + '</div>';
    const showCases = musterTribeTab === 'cases';
    const tabs = [['work','Crew assignments'],['cases',`Before the elders (${cases.length})`]];
    $('musterDetail').innerHTML =
      `<div class="tribe-head">` +
        `${tribeBadge(t.name)}` +
        `<div class="tribe-head-name"><b>${t.name}</b><i>${t.camp}</i></div>` +
        `<span class="tribe-unrest" style="--uc:${unrestColor(unrest)}">Unrest ${unrest}%</span>` +
        `${actions}` +
      `</div>` +
      `<div class="muster-tribe-tabs" role="tablist" aria-label="${t.name} muster">` +
        tabs.map(([id,label]) => `<button type="button" id="muster-tab-${id}" role="tab" aria-selected="${id === musterTribeTab}" aria-controls="muster-panel-${id}" tabindex="${id === musterTribeTab ? 0 : -1}" data-muster-tab="${id}">${label}</button>`).join('') +
      `</div><section id="muster-panel-work" role="tabpanel" aria-labelledby="muster-tab-work" ${showCases ? 'hidden' : ''}>` +
      `<div class="tribe-deploy">` +
        `<span class="deploy-label">Crews deployed <b>${used}/${cap}</b></span>` +
        `<progress class="deploy-progress" max="${cap}" value="${used}" aria-label="Crews deployed by ${t.name}"></progress>` +
        `<span class="deploy-pct">${Math.round(used/cap*100)}%</span>` +
      `</div>` +
      `<div class="tribe-cells">${cells}</div>` +
      household + `</section>` +
      `<section class="tribe-cases" id="muster-panel-cases" role="tabpanel" tabindex="0" aria-labelledby="muster-tab-cases" ${showCases ? '' : 'hidden'}>` +
      (cases.length ? `<p>Choose a response for each person.</p>${cases.map(o => trialEventHTML(o)).join('')}`
        : '<p>This tribe has no cases before the elders.</p>') + `</section>`;
    $('roleHint').textContent = showCases ? '' : idle > 0
      ? `${idle} crews stand idle. Idle tribes grow resentful; camp crews calm unrest and watch crews improve raid defense.`
      : 'All crews are assigned. Hard labour without camp or watch crews slowly breeds resentment.';
  }
}


function openDailyRoles(force = false, tribe = null){
  if (state.trial) return;
  if (!force && state.roleDay === state.day) return;
  if (state.roleDay !== state.day) state.tribeRoles = emptyTribeRoles();
  musterCopyFrom = null;
  state.rolesReturn = state.mode === 'camp' ? 'camp' : 'playing';
  state.mode = 'roles';
  state.raidDefense = null;
  musterView = TRIBES.some(t => t.name === tribe) ? tribe : 'overview';
  musterTribeTab = 'work';
  musterOverviewTab = 'tribes';
  $('raidOverlay').classList.remove('open');
  $('pauseOverlay').classList.remove('open');
  renderRoleMuster();
  $('rolesOverlay').classList.add('open');
  $('rolesOverlay').querySelector('.roles-body').scrollTop = 0;
}

function confirmDailyRoles(){
  state.roleDay = state.day;
  musterCopyFrom = null;
  $('rolesOverlay').classList.remove('open');
  state.mode = state.rolesReturn === 'camp' ? 'camp' : 'playing';
  if (state.mode === 'camp'){ updateCampUI(); }
  else {
    say(`Day ${dayOfMonth()} begins. The tribes take up their assigned work.`);
    updateHud(true);
  }
  saveGame();
}

function musterIdleCrews(roleId){
  return TRIBES.reduce((total, tribe) => {
    const alloc = state.tribeRoles[tribe.name];
    if (!alloc || !canAssignRole(tribe.name, roleId)) return total;
    return total + Math.max(0, tribeCrewCap(tribe.name) - roleAllocationTotal(alloc));
  }, 0);
}

function assignMusterNeed(roleId){
  if (state.mode !== 'roles' || musterView !== 'overview') return;
  const need = musterNeeds().find(item => item.id === roleId);
  if (!need || need.met || !need.crews) return;
  let remaining = need.crews;
  for (const tribe of TRIBES){
    if (!remaining) break;
    if (!canAssignRole(tribe.name, roleId)) continue;
    const alloc = state.tribeRoles[tribe.name];
    if (!alloc) continue;
    const available = Math.max(0, tribeCrewCap(tribe.name) - roleAllocationTotal(alloc));
    const add = Math.min(available, remaining);
    alloc[roleId] += add;
    remaining -= add;
  }
  const count = need.crews - remaining;
  if (!count) return;
  renderRoleMuster();
  $('roleAssignmentStatus').textContent = `Assigned ${count} ${count === 1 ? 'crew' : 'crews'} to ${need.label}.` +
    (remaining ? ` ${remaining} more needed.` : '') +
    (BUILD_MATERIALS.includes(roleId) ? ' Set each tribe’s contribution to add its yield to camp stores.' : '');
  $('roleNeeds').querySelector(`[data-need-card="${roleId}"]`)?.focus();
  playSfx('click', .15);
}

function adjustRole(tribeName, roleKey, delta){
  const alloc = state.tribeRoles[tribeName];
  if (!alloc) return;
  if (delta > 0 && !canAssignRole(tribeName, roleKey)) return;
  const cap = tribeCrewCap(tribeName);
  const used = roleAllocationTotal(alloc);
  if (delta > 0 && used >= cap) return;
  alloc[roleKey] = Math.max(0, (alloc[roleKey] || 0) + delta);
  renderRoleMuster();
  playSfx('click', 0.15);
}

function pasteMusterPlan(targetName, sourceName = musterCopyFrom){
  const src = state.tribeRoles[sourceName];
  const alloc = state.tribeRoles[targetName];
  if (!src || !alloc) return;
  const cap = tribeCrewCap(targetName);
  let used = 0;
  for (const role of LABOR_ROLES){
    let n = Number(src[role.id]) || 0;
    if (!canAssignRole(targetName, role.id)) n = 0;
    n = Math.min(n, cap - used);
    alloc[role.id] = n;
    used += n;
  }
  renderRoleMuster();
  playSfx('click', 0.2);
}

function updateCampUI(){
  updateStageMenu();
  const hoard = totalHoard();
  const order = orderInfo();
  const totalSouls = totalPopulation();
  $('campSummary').innerHTML =
    `<span>Souls of Israel <b>${totalSouls.toLocaleString()}</b></span>` +
    `<span>Represented <b>${people.length}</b></span>` +
    `<span>Flocks <b>${totalLivestock().toLocaleString()}</b></span>` +
    `<span>Order <b style="color:${order.color}">${order.label}</b></span>` +
    `<span>Faith <b>${Math.round(state.faith)}%</b></span>` +
    `<span>Calf <b>${Math.round(state.calf)}%</b></span>`;
  /* Camp-wide stores, shown as a strip at the head of the All Tribes list. */
  $('campStoresStrip').innerHTML =
    `<span>Basket manna <b>${state.manna}</b></span>` +
    `<span>Hoarded manna <b>${hoard}</b></span>` +
    `<span>Rot <b>${state.rot}</b></span>` +
    `<span>Wood <b>${state.wood}</b></span>` +
    `<span>Stone <b>${state.stone}</b></span>` +
    `<span>Wool <b>${state.wool || 0}</b></span>` +
    `<span>Structures <b>${structures.length}</b></span>` +
    `<span>Watch store <b>${(state.defenseStore.tower||0)}T · ${(state.defenseStore.sentry||0)}S</b></span>`;
  const byTribe = {};
  TRIBES.forEach(t => { byTribe[t.name] = { tribe:t, rep:0, sick:0, hoard:0, traits:{ greedy:0, lazy:0, murmurer:0, faithful:0, ordinary:0 } }; });
  for (const p of people){
    const row = byTribe[p.tribe];
    if (!row) continue;
    row.rep++;
    row.traits[p.trait] = (row.traits[p.trait] || 0) + 1;
    if (p.sick) row.sick++;
    row.hoard += p.hoard || 0;
  }
  /* The Twelve Tribes: the muster's left rail of tribes plus a detail card. */
  let campSel = state.campTribeSel;
  if (!campSel || !byTribe[campSel]) campSel = state.campTribeSel = TRIBES[0].name;
  $('campTribeRail').innerHTML =
    TRIBES.map(t => {
      const st = state.tribeStats[t.name] || { population:t.population };
      const r = byTribe[t.name];
      const unrest = Math.round(st.unrest || 0);
      return `<button class="rail-item${t.name === campSel ? ' sel' : ''}" type="button" aria-pressed="${t.name === campSel}" data-camp-tribe="${t.name}">` +
        `${tribeBadge(t.name)}` +
        `<span class="rail-name"><b>${t.name}</b><i>${r.rep} represented</i>` +
          `<i class="unrest-bar" style="--uc:${unrestColor(unrest)}"><u style="width:${unrest}%"></u></i>` +
        `</span>` +
        `<span class="rail-tag">${st.population.toLocaleString()}</span>` +
      `</button>`;
    }).join('') +
    `<div class="camp-rail-totals">Souls of Israel <b>${totalSouls.toLocaleString()}</b><br>Flocks <b>${totalLivestock().toLocaleString()}</b></div>`;
  /* The All Tribes section: a detail card for every tribe, each with its own
     People and Stores & Health columns. */
  const tentsPerTribe = {};
  for (const s of structures) if (s.kind === 'tent') tentsPerTribe[s.tribe || '—'] = (tentsPerTribe[s.tribe || '—']||0) + 1;
  for (const d of decor) if (d.kind === 'tent') tentsPerTribe[d.tribe || '—'] = (tentsPerTribe[d.tribe || '—']||0) + 1;
  $('campAllTribes').innerHTML =
    TRIBES.map(t => {
      const name = t.name;
      const r = byTribe[name];
      const st = state.tribeStats[name] || { population:t.population, livestock:0 };
      const tents = tentsPerTribe[name] || 0;
      const unrest = Math.round(st.unrest || 0);
      const traitsHtml = Object.entries(TRAITS).map(([id, tr]) =>
        `<div class="camp-trait"><i style="background:${tr.color}"></i>${tr.label}<b>${r.traits[id] || 0}</b></div>`).join('');
      const storesHtml =
        `<div class="camp-store"><i style="background:#c9a45e"></i>Flocks<b>${st.livestock.toLocaleString()}</b></div>` +
        `<div class="camp-store"><i style="background:#e0a24a"></i>Hoarded manna<b>${r.hoard}</b></div>` +
        `<div class="camp-store"><i style="background:#e0584a"></i>Sick<b>${r.sick}</b></div>` +
        `<div class="camp-store"><i style="background:#c99a5a"></i>Tents<b>${tents}</b></div>` +
        `<div class="camp-store"><i style="background:${unrestColor(unrest)}"></i>Unrest<b style="color:${unrestColor(unrest)}">${unrest}%</b></div>`;
      return `<div class="camp-tribe-card${name === campSel ? ' sel' : ''}" id="campCard-${name}" data-camp-card="${name}">` +
        `<div class="camp-tribe-head">${tribeBadge(name, 30)}<b>${name}</b><span>${st.population.toLocaleString()} souls</span></div>` +
        `<div class="camp-tribe-line">Represented <b>${r.rep}</b> · Work <b>${roleSummaryForTribe(name)}</b></div>` +
        `<div class="camp-tribe-actions" role="group" aria-label="Manage ${name}">` +
          `<button type="button" data-camp-action="work" ${state.trial ? 'disabled' : ''}>Assign crews</button>` +
          `<button type="button" data-camp-action="build">Build shelter or pen</button>` +
        `</div>` +
        `<div class="camp-columns camp-card-cols">` +
          `<div class="camp-block"><h4>People</h4><div class="camp-trait-list">${traitsHtml}</div></div>` +
          `<div class="camp-block"><h4>Stores &amp; Health</h4><div class="camp-store-list">${storesHtml}</div></div>` +
        `</div>` +
      `</div>`;
    }).join('');
  $('campMaterials').innerHTML = `<span>Wood <b>${state.wood}</b></span><span>Stone <b>${state.stone}</b></span><span>Wool <b>${state.wool || 0}</b></span>`;
  $('campBuildNote').textContent = 'Choose a structure, then select clear ground near camp. Assign crews and set their contributions for wood and stone. The flocks supply wool at dusk on workdays.';
  $('campRoles').disabled = !!state.trial;
  const tribePicker = $('campBuildTribe');
  if (!tribePicker.options.length) tribePicker.replaceChildren(new Option('Nearest quarter',''), ...TRIBES.map(t => new Option(t.name,t.name)));
  $('buildButtons').querySelectorAll('button[data-build]').forEach(button => {
    const kind = button.dataset.build;
    const cost = costOf(kind);
    const missing = missingMaterials(cost,state);
    $(button.getAttribute('aria-describedby')).textContent = costLabel(kind) +
      (missing.length ? ` · need ${missing.join(' and ')}` : '');
    button.disabled = !canAfford(kind);
    button.classList.toggle('selected', state.buildMode === kind);
  });
  const layoutBtn = $('layoutEditBtn');
  if (layoutBtn) layoutBtn.textContent = state.layoutEdit ? 'Finish moving' : 'Move structures';
  const undoBtn = $('layoutUndoBtn');
  if (undoBtn) undoBtn.disabled = !state.layoutUndo.length;
  const redoBtn = $('layoutRedoBtn');
  if (redoBtn) redoBtn.disabled = !state.layoutRedo.length;
  const slots = $('blueprintSlots');
  if (slots) slots.innerHTML = state.blueprints.map((slot, i) => {
    const count = Array.isArray(slot) ? slot.length : 0;
    return `<div class="blueprint"><small>Blueprint ${i+1} · ${count ? count + (count === 1 ? ' structure' : ' structures') : 'empty'}</small>` +
      `<button data-blueprint-save="${i}" ${structures.length ? '' : 'disabled'}>${count ? 'Replace saved layout' : 'Save layout'}</button>` +
      `<button data-blueprint-restore="${i}" ${count ? '' : 'disabled'}>Restore layout</button></div>`;
  }).join('');
}

function showBuildBanner(){
  updateBuildBar();
  const banner = $('buildBanner');
  if (!state.buildMode){ banner.hidden = true; return; }
  banner.hidden = false;
  const kind = state.buildMode;
  if (kind === 'repair'){
    banner.textContent = 'Repair · select a damaged defense · Esc to cancel';
    return;
  }
  if (kind === 'fell'){
    banner.innerHTML = `Felling · click a standing palm · <b>+3 wood</b>, a stump remains · <b>Esc</b> to stop`;
    return;
  }
  if (kind === 'rock'){
    banner.innerHTML = `Collecting · click a boulder · <b>+3 stone</b> · <b>Esc</b> to stop`;
    return;
  }
  const store = state.defenseStore[kind] || 0;
  const beneficiary = buildForTribe && (kind === 'tent' || kind === 'pen') ? ` for ${buildForTribe}` : '';
  banner.innerHTML = `Placing <b>${BUILD_LABELS[kind]}${beneficiary}</b> · ${store ? `${store} in store (free)` : costLabel(kind)} · click near camp · <b>Esc</b> to cancel`;
}

/* The floating build & gather bar (Desert Outpost tool row). */
function toggleBuildTool(kind){
  if (state.buildMode === kind) cancelBuild();
  else startBuild(kind);
}
/* The build & gather tools are reached from the stage menu (Camp) and the
   4-8 keys; while placing, the floating banner tells Moses what to click. */
function updateBuildBar(){
  renderDefenseTools();
  updateStageMenu();
}

function costOf(kind){
  const c = BUILD_COSTS[kind] || {};
  return { wood:c.wood || 0, stone:c.stone || 0, wool:c.wool || 0 };
}

/* Standing-palm and boulder lookups for the gather tools. */
function palmAt(x,y){
  const i = Math.floor(x), j = Math.floor(y);
  return inMap(i,j) && !!palm[i][j] && !felled.has(i+","+j);
}
function rockAt(x,y){
  return rockNodes.find(n => n.stone > 0 && Math.hypot(n.x - x, n.y - y) < 0.9) || null;
}

/* Fell a standing palm: +3 wood, the tree leaves a stump until it regrows. */
function fellTree(i,j){
  felled.add(i+","+j);
  state.wood += 3;
  state.areaHarvest = (state.areaHarvest || 0) + 3;
  if (state.monthTracking) state.monthTracking.woodGathered += 3;
  if (state.dayTracking) state.dayTracking.wood += 3;
  spawnFlight(i+0.5, j+0.5, 'wood', 3, true);
  burst(i+0.5, j+0.5, '#c99a5a', 6);
  pops.push({ x:i+0.5, y:j+0.5, text:'+3 wood', color:'#c99a5a', t:1.1, max:1.1 });
  playSfx('click', 0.2);
  haptic(10);
  markRebuild();
  say('The palm comes down. +3 acacia wood; a stump remains.');
  updateHud(true);
}

function costLabel(kind){
  const cost = costOf(kind);
  return CONSTRUCTION_MATERIALS.filter(material => cost[material])
    .map(material => `${cost[material]} ${material}`).join(' · ') || 'free';
}

function missingMaterials(cost,stock){
  return CONSTRUCTION_MATERIALS.filter(material => (stock[material] || 0) < cost[material])
    .map(material => `${cost[material] - (stock[material] || 0)} more ${material}`);
}

function spendMaterials(cost,stock){
  for (const material of CONSTRUCTION_MATERIALS){
    if (cost[material]) stock[material] -= cost[material];
  }
}

function canAfford(kind){
  return (state.defenseStore?.[kind] || 0) > 0 || !missingMaterials(costOf(kind),state).length;
}

function payFor(kind){
  if (!canAfford(kind)) return false;
  if ((state.defenseStore?.[kind] || 0) > 0) state.defenseStore[kind]--;
  else spendMaterials(costOf(kind),state);
  return true;
}

/* Which tribal quarter does a spot belong to? Determines whose tent it is. */
function quarterTribeAt(x,y){
  const dx = x - CAMP.x, dy = y - CAMP.y;
  if (Math.hypot(dx,dy) < 2.4) return 'Levi';
  return Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'Judah' : 'Joseph') : (dy >= 0 ? 'Reuben' : 'Dan');
}

const CAMP_DEFENSE_RANGE = {tower:5.5, sentry:5};
let showCampProtection = false;

function defenseCondition(structure){
  return Number.isFinite(structure.integrity) ? clamp(structure.integrity, 0, 1) : 1;
}

function damagedDefenseAt(x,y){
  return structures.find(st => CAMP_DEFENSE_RANGE[st.kind] && defenseCondition(st) < 1 && dist(st,{x,y}) < 1.15);
}

function repairCampDefense(x,y){
  const st = damagedDefenseAt(x,y);
  if (!st){ say('Select a damaged sentry post or watchtower.'); return; }
  const wood = st.kind === 'tower' ? 1 : 0;
  if (state.stone < 1 || state.wood < wood){
    say(st.kind === 'tower' ? 'Repair needs 1 wood and 1 stone.' : 'Repair needs 1 stone.');
    return;
  }
  state.wood -= wood; state.stone--;
  delete st.integrity;
  say(`${BUILD_LABELS[st.kind]} repaired.`);
  playSfx('click', .18);
  if (!structures.some(piece => CAMP_DEFENSE_RANGE[piece.kind] && defenseCondition(piece) < 1)) cancelBuild();
  else updateHud(true);
  renderDefenseTools();
  saveGame();
}

function defenseDockOpen(){
  return $('defendOverlay')?.classList.contains('open');
}

function renderDefenseTools(){
  if (!defenseDockOpen()) return;
  const cover = coverageSummary();
  const damaged = structures.filter(st => CAMP_DEFENSE_RANGE[st.kind] && defenseCondition(st) < 1).length;
  $('defendSummary').textContent = `Protection covers ${cover.covered.length} of 4 approaches. ` +
    (cover.weak[0] === 'none' ? 'All approaches covered.' : `Open approaches: ${cover.weak.join(', ')}.`) +
    ` Deployed: ${cover.towers} watchtowers and ${cover.sentries} sentry posts. ` +
    `In store: ${state.wood} wood, ${state.stone} stone, ${state.wool || 0} wool. Army: ${armySize().toLocaleString()} fighting men.`;
  const tools = $('defendTools');
  for (const [kind,id] of [['tower','defendTowerNote'],['sentry','defendSentryNote'],
    ['granary','defendGranaryNote'],['pen','defendPenNote'],['tent','defendTentNote']]){
    const stored = state.defenseStore[kind] || 0;
    const button = tools.querySelector(`[data-defense-tool="${kind}"]`);
    button.querySelector('b').textContent = `${stored ? 'Set out' : 'Place'} ${BUILD_LABELS[kind].toLowerCase()}`;
    button.disabled = !canAfford(kind);
    const cost = costOf(kind);
    const missing = missingMaterials(cost,state);
    $(id).textContent = stored ? `${stored} in storage · free to place`
      : `${costLabel(kind)}${missing.length ? ` · need ${missing.join(' and ')}` : ''}`;
  }
  tools.querySelector('[data-defense-tool="repair"]').disabled = !damaged;
  $('defendRepairNote').textContent = damaged
    ? `${damaged} damaged · post: 1 stone · tower: 1 wood and 1 stone`
    : 'No damaged defenses';
  const protection = tools.querySelector('[data-defense-tool="protection"]');
  protection.setAttribute('aria-pressed', String(showCampProtection));
  protection.querySelector('b').textContent = showCampProtection ? 'Hide protection' : 'Show protection';
  for (const button of tools.querySelectorAll('button[data-defense-tool]:not([data-defense-tool="watch"]):not([data-defense-tool="protection"])')){
    button.setAttribute('aria-pressed', String(button.dataset.defenseTool === state.buildMode));
  }
}

function openDefendMenu(){
  if (state.mode !== 'playing') return;
  if (state.layoutEdit) closeLayoutEditor();
  cancelBuild();
  $('defendOverlay').classList.add('open');
  camX = CAMP.x-state.player.x;
  camY = CAMP.y-state.player.y;
  renderDefenseTools();
  updateStageMenu();
}

function closeDefendMenu(){
  if (!defenseDockOpen()) return;
  $('defendOverlay').classList.remove('open');
  if (state.buildMode || state.clickMode === 'pan') cancelBuild();
  else updateStageMenu();
}

function selectDefenseTool(tool){
  if (state.mode !== 'playing' || !defenseDockOpen()) return;
  if (tool === 'watch'){ openSetWatch(); return; }
  if (tool === 'protection'){
    showCampProtection = !showCampProtection;
    if (showCampProtection) say('Protection ranges: blue for watchtowers, gold for sentry posts, orange for damaged defenses.');
    else if (state.clickMode === 'pan' && !state.buildMode) state.clickMode = 'walk';
  }
  if (tool === 'repair'){
    state.buildMode = 'repair';
    state.clickMode = 'build';
    showBuildBanner();
  }
  if (['tower','sentry','granary','pen','tent'].includes(tool)) startBuild(tool);
  if (tool !== 'protection' || showCampProtection){
    camX = CAMP.x-state.player.x; camY = CAMP.y-state.player.y;
    if (state.clickMode === 'walk') state.clickMode = 'pan';
  }
  renderDefenseTools();
  updateStageMenu();
}

let buildForTribe = null;

function startBuild(kind, tribe = null){
  if (state.layoutEdit) closeLayoutEditor();
  if (!BUILD_COSTS[kind]) return;
  if (!canAfford(kind)){
    say(`${BUILD_LABELS[kind]} needs ${missingMaterials(costOf(kind),state).join(" and ")}.`);
    return;
  }
  buildForTribe = TRIBES.some(t => t.name === tribe) ? tribe : null;
  state.buildMode = kind;
  state.clickMode = 'build';
  closeCamp();
  showBuildBanner();
  updateBuildBar();
  updateHud(true);
}

function cancelBuild(){
  state.buildMode = null;
  state.clickMode = 'walk';
  state.mouseWorld = null;
  showBuildBanner();
  updateBuildBar();
  updateHud(true);
}

function placeStructure(x,y){
  const kind = state.buildMode;
  if (!kind) return false;
  if (kind === 'repair'){ repairCampDefense(x,y); return true; }
  if (kind === 'fell'){
    const i = Math.floor(x), j = Math.floor(y);
    if (!inMap(i,j) || !palm[i][j] || felled.has(i+","+j)){ say('Click a standing palm to fell it.'); return true; }
    fellTree(i, j);
    return true;
  }
  if (kind === 'rock'){
    const node = rockNodes.find(n => Math.hypot(n.x - x, n.y - y) < 0.9);
    if (!node){ say('Click a boulder to collect stone.'); return true; }
    if (node.stone <= 0){ say('That boulder is spent.'); return true; }
    gatherStone(node);
    return true;
  }
  if (!canAfford(kind)){
    say(`${BUILD_LABELS[kind]} needs ${missingMaterials(costOf(kind),state).join(" and ")}.`);
    cancelBuild();
    return true;
  }
  if (Math.hypot(x-CAMP.x, y-CAMP.y) > CAMP_RADIUS){ say('Build closer to the camp.'); return true; }
  if (Math.hypot(x-CAMP.x, y-CAMP.y) < TABERNACLE_RADIUS + 0.8){ say('The Tabernacle court is sacred ground — build no shelter there.'); return true; }
  if (blocked(x,y)){ say('You cannot build on rock or water.'); return true; }
  if (sinaiG[Math.floor(x)]?.[Math.floor(y)]){ say('The mountain of God is sacred ground — build no shelter there.'); return true; }
  if (structures.some(s => Math.hypot(s.x-x, s.y-y) < 1.0)){ say('Something already stands there.'); return true; }
  if (campTents.some(d => Math.hypot(d.x-x, d.y-y) < 0.9)){ say('A tent already stands there.'); return true; }

  const fromStore = (state.defenseStore[kind]||0) > 0;
  if (!payFor(kind)) return true;
  const tribe = kind === 'tent' || kind === 'pen' ? buildForTribe || quarterTribeAt(x,y) : undefined;
  structures.push({ kind, x, y, s: kind === 'tent' ? 1.05 : 1, tribe });
  markRebuild();
  if (kind === 'tent') state.faith = clamp(state.faith + 1, 0, 100);
  pops.push({ x, y, text:`${BUILD_LABELS[kind]} built`, color:'#e8b84a', t:1.2, max:1.2 });
  burst(x, y, '#c99a5a', 10);
  playSfx('click', 0.3);
  haptic(12);
  say(`Built a ${BUILD_LABELS[kind]}${tribe ? ` for ${tribe}` : ''}${fromStore ? ' — re-pitched from the camp store' : ` (${costLabel(kind)})`}.`);
  if (!canAfford(kind)) cancelBuild();
  else { showBuildBanner(); updateHud(true); }
  updateCampUI();
  saveGame();
  return true;
}

/* ---------------------- camp layout editor ---------------------- */

function structureAt(x,y){
  for (let i=structures.length-1;i>=0;i--){
    const s = structures[i];
    if (Math.hypot(s.x-x, s.y-y) < 1.15) return i;
  }
  return -1;
}

function layoutSpotOk(x,y,ignore){
  if (Math.hypot(x-CAMP.x,y-CAMP.y) > CAMP_RADIUS) return 'Build closer to the camp.';
  if (Math.hypot(x-CAMP.x,y-CAMP.y) < TABERNACLE_RADIUS + 0.8) return 'The Tabernacle court is sacred ground.';
  if (blocked(x,y)) return 'You cannot build on rock or water.';
  for (let i=0;i<structures.length;i++){
    if (i === ignore) continue;
    if (Math.hypot(structures[i].x-x, structures[i].y-y) < 1.0) return 'Too close to another structure.';
  }
  return '';
}

/* Structures snap to a half-tile grid so camps stay tidy and
   share codes/save data round-trip through Math.floor cleanly. */
function snapStructureSpot(x,y){
  return { x: clamp(Math.round(x*2)/2, 1, N-2), y: clamp(Math.round(y*2)/2, 1, N-2) };
}

function showLayoutBanner(reason){
  const banner = $('buildBanner');
  if (!state.layoutEdit){ banner.hidden = true; return; }
  banner.hidden = false;
  const selected = state.layoutEdit.selected;
  if (selected == null){
    banner.innerHTML = `Camp layout · click a structure to pick it up · <b>Esc</b> to finish`;
    return;
  }
  const name = BUILD_LABELS[structures[selected]?.kind] || 'structure';
  banner.innerHTML = `Moving <b>${name}</b> · click clear ground · ` +
    (reason ? `<span style="color:#ff8a6a">${reason}</span>` : `snaps to the half-tile grid`) +
    ` · <b>Esc</b> to finish`;
}

function openLayoutEditor(){
  if (state.mode !== 'camp' && state.mode !== 'playing') return;
  state.mode = 'playing';
  $('campOverlay').classList.remove('open');
  state.layoutEdit = { selected:null, reason:'' };
  state.layoutUndo = [];
  state.layoutRedo = [];
  state.buildMode = null; state.clickMode = 'walk';
  showLayoutBanner();
  updateHud(true);
  say('Camp layout: click a structure to move it, or press Esc to finish. Moves snap to the half-tile grid.');
}

function closeLayoutEditor(){
  state.layoutEdit = null;
  state.mouseWorld = null;
  $('buildBanner').hidden = true;
  state.mode = 'playing';
  updateCampUI();
  updateHud(true);
}

function moveStructure(index,x,y){
  const s = structures[index];
  if (!s) return false;
  const spot = snapStructureSpot(x,y);
  const reason = layoutSpotOk(spot.x,spot.y,index);
  if (reason){ say(reason); return false; }
  state.layoutUndo.push({ index, x:s.x, y:s.y });
  state.layoutRedo = [];
  s.x = spot.x; s.y = spot.y;
  markRebuild();
  burst(x, y, '#e8b84a', 7);
  playSfx('click', 0.2);
  say(`Moved the ${(BUILD_LABELS[s.kind] || 'structure').toLowerCase()}.`);
  updateCampUI();
  updateHud(true);
  return true;
}

function undoLayoutMove(){
  const last = state.layoutUndo.pop();
  if (!last){ say('No camp move to undo.'); return; }
  if (last.blueprint){
    state.layoutRedo.push({ blueprint:snapshotStructures() });
    structures = last.blueprint.map(s => ({ ...s }));
    markRebuild();
    playSfx('click', 0.2);
    say('Camp blueprint restored to its previous layout.');
    updateCampUI(); updateHud(true); saveGame();
    return;
  }
  const s = structures[last.index];
  if (!s){ say('That structure is no longer there.'); return; }
  state.layoutRedo.push({ index:last.index, x:s.x, y:s.y });
  s.x = last.x; s.y = last.y;
  markRebuild();
  playSfx('click', 0.2);
  say('Camp move undone.');
  updateCampUI(); updateHud(true);
}

function redoLayoutMove(){
  const next = state.layoutRedo.pop();
  if (!next){ say('Nothing to redo.'); return; }
  if (next.blueprint){
    state.layoutUndo.push({ blueprint:snapshotStructures() });
    structures = next.blueprint.map(s => ({ ...s }));
    markRebuild();
    playSfx('click', 0.2);
    say('Blueprint layout reapplied.');
    updateCampUI(); updateHud(true); saveGame();
    return;
  }
  const s = structures[next.index];
  if (!s){ say('That structure is no longer there.'); return; }
  state.layoutUndo.push({ index:next.index, x:s.x, y:s.y });
  s.x = next.x; s.y = next.y;
  markRebuild();
  playSfx('click', 0.2);
  say('Camp move reapplied.');
  updateCampUI(); updateHud(true);
}

function snapshotStructures(){
  return structures.map(s => ({ kind:s.kind, x:s.x, y:s.y, s:s.s, tribe:s.tribe, integrity:s.integrity }));
}

function saveBlueprint(slot){
  if (slot < 0 || slot > 2) return;
  state.blueprints[slot] = snapshotStructures();
  playSfx('coins', 0.2);
  say(`Blueprint ${slot+1} saved (${state.blueprints[slot].length} structures).`);
  updateCampUI(); saveGame();
}

function restoreBlueprint(slot){
  const blueprint = state.blueprints[slot];
  if (!Array.isArray(blueprint) || !blueprint.length){ say(`Blueprint ${slot+1} is empty.`); return; }
  // Blueprints move existing structures. A saved layout cannot recreate a lost building.
  const unused = [...structures];
  const restored = [];
  for (const spot of blueprint){
    const kind = spot.kind === 'wall' ? 'sentry' : spot.kind;
    const index = unused.findIndex(piece => piece.kind === kind);
    if (index < 0){ say(`Build the missing ${BUILD_LABELS[kind].toLowerCase()} before restoring blueprint ${slot+1}.`); return; }
    const [piece] = unused.splice(index,1);
    restored.push({ ...piece, x:spot.x,y:spot.y });
  }
  restored.push(...unused);
  const previous = structures;
  structures = [];
  let reason = '';
  for (const s of restored){
    reason = layoutSpotOk(s.x, s.y, -1);
    if (reason) break;
    structures.push(s);
  }
  structures = previous;
  if (reason){ say(`Blueprint ${slot+1} cannot be restored: ${reason}`); return; }
  state.layoutUndo.push({ blueprint:snapshotStructures() });
  structures = restored;
  markRebuild();
  playSfx('coins', 0.25);
  say(`Blueprint ${slot+1} restored.`);
  updateCampUI(); updateHud(true); saveGame();
}

