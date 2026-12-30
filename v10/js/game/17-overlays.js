/* ------------------------------ overlays ----------------------------- */

$('menuBegin').addEventListener('click', startGame);
$('menuContinue').addEventListener('click', loadGame);
$('menuSettings').addEventListener('click', openSettings);
$('trialsClose').addEventListener('click', closeTrials);
$('trialList').addEventListener('click', e => {
  const btn = e.target.closest('[data-trial]');
  if (btn) startTrial(Number(btn.dataset.trial));
});
$('trialLeave').addEventListener('click', () => leaveTrial(false));
$('trialResultClose').addEventListener('click', () => $('trialResultOverlay').classList.remove('open'));
$('pauseShare').addEventListener('click', openShare);
$('saveImport').addEventListener('change', e => {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (file) importSaveFile(file);
});
$('shareCopy').addEventListener('click', copyShareLink);
$('shareLoad').addEventListener('click', () => {
  const text = $('shareCode').value.trim();
  const code = /[#&]journey=([^&\s]+)/.exec(text)?.[1] || text;
  if (loadShareCode(code)) closeShare();
});
$('shareClose').addEventListener('click', closeShare);
$('stationContinue').addEventListener('click', closeStation);
$('btnPause').addEventListener('click', openPause);
$('btnMute').addEventListener('click', () => setMuted(!state.muted));
$('btnMap').addEventListener('click', () => state.mode === 'playing' && openMap());
$('btnAbout').addEventListener('click', () => openAbout('all'));
$('aboutPanel-journey').addEventListener('click', e=>{
  const button=e.target.closest('[data-journey-action]');
  if(!button||button.hidden||state.mode!=='about')return;
  closeAbout();
  const action=button.dataset.journeyAction;
  if(action==='muster')openDailyRoles(true);
  else if(action==='forecast'){
    openDailyRoles(true);
    if(state.mode==='roles')selectMusterOverviewTab('stores',true);
  }
  else if(action==='build'){openCamp();if(state.mode==='camp')selectCampTab($('campBuildTab'));}
  else if(action==='map')openMap();
  else focusPlayer();
});
$('btnSettings').addEventListener('click', openSettings);
$('aboutPanel-all').addEventListener('click', e => {
  const row = e.target.closest('[data-all-tribe]');
  if (!row) return;
  const i = TRIBES.findIndex(t => t.name === row.dataset.allTribe);
  if (i >= 0) selectAboutTab('tribe-' + i);
});
$('aboutPanel-all').addEventListener('keydown', e => {
  const row = e.target.closest('[data-all-tribe]');
  if (row && (e.key === 'Enter' || e.key === ' ')){
    e.preventDefault();
    const i = TRIBES.findIndex(t => t.name === row.dataset.allTribe);
    if (i >= 0) selectAboutTab('tribe-' + i);
  }
});
$('aboutTribePanels').addEventListener('change',e=>{
  const picker=e.target.closest('input[type=radio][data-rep-picker]');
  if(!picker||!picker.checked)return;
  const recall=picker.closest('[data-dossier-tribe]')?.querySelector('[data-rep-recall]');
  if(!recall)return;
  recall.dataset.repName=picker.value;
  recall.setAttribute('aria-label',t('Send {name} home',{name:picker.value}));
});
$('aboutTribePanels').addEventListener('click', e => {
  const plan=e.target.closest('[data-tribe-plan]');
  if(plan&&!plan.disabled&&state.mode==='about'&&!state.trial&&selectedTribeName()===plan.dataset.planTribe){
    const name=plan.dataset.planTribe,kind=plan.dataset.tribePlan;
    closeAbout();openDailyRoles(true,name);
    if(state.mode==='roles'){
      const focusSection=()=>{
        if(state.mode!=='roles'||musterView!==name)return;
        const el=kind==='harvest'?$('musterDetail').querySelector('.muster-materials'):$('musterDetail').querySelector('[data-role-key="camp"]')?.closest('.unit-cell');
        if(el){el.scrollIntoView({block:'center'});el.tabIndex=-1;el.focus({preventScroll:true});}
      };
      if(typeof MannaAccessibility!=='undefined')MannaAccessibility.sync();
      focusSection();setTimeout(focusSection,0);
    }
    return;
  }
  const btn = e.target.closest('[data-tribe-aid]');
  if (btn && !btn.disabled) { showTribeAction(btn.dataset.tribeAid, btn.dataset.aid); return; }
  const recall = e.target.closest('[data-rep-recall]');
  if (recall && !recall.disabled) { showTribeAction(recall.dataset.repRecall, "recall", recall.dataset.repName); return; }
  const summon = e.target.closest('[data-rep-summon]');
  if (summon && !summon.disabled) showTribeAction(summon.dataset.repSummon, "summon");
});
$('tribeActionReview').addEventListener('click',e=>{
  const button=e.target.closest('[data-tribe-review]');
  if(e.currentTarget.classList.contains('dismissible-notice')){clearTribeAction();return;}
  if(!button)return;
  if(button.dataset.tribeReview==='confirm')finishTribeAction();
  else clearTribeAction();
});
$('aboutClose').addEventListener('click', closeAbout);
$('creditsClose').addEventListener('click', closeCredits);
const toggleMusic = () => {
  state.musicOn = !state.musicOn;
  applyMusic();
  updateMusicToggle();
  saveAppSettings();
};
$('musicToggle').addEventListener('click', toggleMusic);
$('creditsMusicToggle').addEventListener('click', toggleMusic);
/* Language picker: switches the whole wilderness between available languages. */
$('setLang').value = I18N.locale;
I18N.ready.then(() => { $('setLang').value = I18N.locale; });
$('setLang').addEventListener('change', async e => { await I18N.setLocale(e.target.value); saveAppSettings(); });
I18N.onChange(lang => {
  $('setLang').value = lang;
  updateMusicToggle(); updateSettingsUI(); renderKeymapUI();
  state.log = []; renderLog(); // old transient notices were generated in the previous language
  updateHud(true);
  if (state.mode === 'about'){ clearTribeAction(); if(activeAboutTab==='journey'){renderJourneyTasks();renderJourneyStations();selectAboutTab('journey');}else renderTribeStats(); }
  if(state.tutorialStep>=0)renderTutorial();
  if(state.mode==='roles')renderRoleMuster();
  if (defenseDockOpen()) renderDefenseTools();
});
$('setGamePace').addEventListener('change',e=>{setSpeed(e.target.value);saveGame();});
$('setRouteMode').value = mapRouteMode;
$('setRouteMode').addEventListener('change', e => setMapRouteMode(e.target.value));
I18N.onChange(() => { $('setRouteMode').value = mapRouteMode; });
$('settingsClose').addEventListener('click', closeSettings);
$('setMusic').addEventListener('click', () => {
  state.musicOn = !state.musicOn;
  applyMusic(); updateMusicToggle(); saveAppSettings();
});
$('setSfx').addEventListener('click', () => {
  state.sfxOn = state.sfxOn === false;
  if(typeof MannaAudio!=='undefined'&&MannaAudio)MannaAudio.step(0,true);
  updateSettingsUI(); saveAppSettings();
  if (state.sfxOn) playSfx('click', 0.2);
});
$('setHaptics').addEventListener('click', () => {
  state.haptics = !state.haptics;
  updateSettingsUI(); saveAppSettings();
  if (state.haptics) haptic(12);
});
$('setMotion').addEventListener('change', e => {
  setMotionMode(e.target.value);
  if (state.sfxOn) playSfx('click', 0.2);
});
$('setPerf').addEventListener('click', () => {
  cyclePerfMode();
  if (state.sfxOn) playSfx('click', 0.2);
});
$('setFullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (_) {}
  updateSettingsUI();
});
$('settingsTabs').addEventListener('click', (e) => {
  const tab = e.target.closest('[data-settings-tab]');
  if (tab) selectSettingsTab(tab.dataset.settingsTab);
});
$('pauseControls').addEventListener('click', openControls);
$('pauseTutorial').addEventListener('click', () => {
  closePause();
  if (!state.started) startGame();
  beginTutorial();
});
$('controlsClose').addEventListener('click', closeControls);
$('setExport').addEventListener('click', exportSave);
$('setExportStoryBackup').addEventListener('click',exportOriginalStorySave);
$('setImport').addEventListener('click', () => $('saveImport').click());
function selectCampTribe(name,focusRail=false){
  if(name!=='__all'&&!TRIBES.some(tr=>tr.name===name))return;
  state.campTribeSel=name;
  const body=$('campOverlay').querySelector('.camp-scroll');
  updateCampUI();
  // Selection changes the displayed card; the single panel body owns scrolling.
  body.scrollTop=0;
  if(focusRail){
    const card=$('campAllTribes').querySelector('[data-camp-card="'+name+'"]');
    if(card){card.tabIndex=-1;card.focus({preventScroll:true});}
    else $('campTribeRail').querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  playSfx('click',.12);
}
$('campTribeRail').addEventListener('click',e=>{
  const tab=e.target.closest('[data-camp-tribe]');
  if(tab)selectCampTribe(tab.dataset.campTribe,true);
});
$('campMobileTribe').addEventListener('change',e=>selectCampTribe(e.target.value));
$('campAllTribes').addEventListener('click', e => {
  const button = e.target.closest('button[data-camp-action]');
  const tribe = button?.closest('[data-camp-card]')?.dataset.campCard;
  if (state.mode !== 'camp' || !button || button.disabled || !tribe) return;
  state.campTribeSel = tribe;
  if (button.dataset.campAction === 'work'){
    openDailyRoles(true, tribe);
    return;
  }
  $('campBuildTribe').value = tribe;
  selectCampTab($('campBuildTab'));
  $('campBuildTribe').focus();
});
$('campRoles').addEventListener('click', () => openDailyRoles(true));
// A cached game shell can briefly predate this optional shortcut during an update.
$('campGranaryAssign')?.addEventListener('click',()=> {
  if(typeof openGranaryWoodAssignments==='function')openGranaryWoodAssignments();
  else openDailyRoles(true);
});
$('campOverviewWork')?.addEventListener('click', () => openDailyRoles(true));
$('campMoveOverview')?.addEventListener('click',e=>{const button=e.target.closest('[data-water-choice="move"]');if(!button||button.disabled)return;openDailyRoles(true);if(state.mode==='roles'){selectMusterOverviewTab('needs');resolveCampWaterChoice('move','voluntary');}});
$('campDefend').addEventListener('click', () => setStage('raid'));
wireTablist($('musterOverviewTabs'), 'overviewTab', ['tribes','needs','stores'], (tab,focus) => selectMusterOverviewTab(tab,focus));
wireTablist($('musterDetail'), 'musterTab', ['work','cases'], tab => selectMusterTribeTab(tab,true));
$('musterDetail').addEventListener('click', (e) => {
  // An answered case stays as a verdict card; tapping it puts it away.
  const verdict = e.target.closest('[data-verdict]');
  if (verdict){
    dismissMusterCaseVerdict(Number(verdict.dataset.verdict));
    playSfx('click', 0.12);
    renderRoleMuster();
    return;
  }
  // The narrative event cards use .trial-resp; match any offender action button.
  const btn = e.target.closest('button[data-offender]');
  if (!btn) return;
  disciplineOffender(Number(btn.dataset.offender), btn.dataset.action, true);
  playSfx('click', 0.12);
  renderRoleMuster();
  $("muster-panel-cases")?.focus({preventScroll:true});
});
$('mobileMusterTribe').addEventListener('change',e=>selectMobileMusterTribe(e.target.value));
$('rolesOverlay').addEventListener('change',e=>{
  if(e.target.id==='musterPlanFocus'&&['balanced','essentials','stores','repair','watch'].includes(e.target.value))musterPlanFocus=e.target.value;
});
$('rolesOverlay').addEventListener('click', e => {
  if(e.target.closest('[data-granary-assign]')){assignGranaryWoodCrews();return;}
  if(e.target.closest('[data-granary-adjust]')){focusGranaryWoodControls();return;}
  if(e.target.closest('[data-starter-edit]')){starterPlanExpanded=true;renderRoleMuster();$('roleSummary').querySelector('[data-auto-muster="assign"]')?.focus({preventScroll:true});return;}
  const auto=e.target.closest('[data-auto-muster]');
  if(auto){changeAutoMuster(auto.dataset.autoMuster);return;}
  const release=e.target.closest('[data-release-gather-crews]');
  if(release){
    releaseExcessMusterCrews(release.dataset.releaseGatherCrews);
    const row=$('musterDetail').querySelector('[data-mobile-role="'+release.dataset.releaseGatherCrews+'"]');
    if(row){row.tabIndex=-1;row.focus({preventScroll:true});}
    return;
  }
  const bulk=e.target.closest('[data-bulk-role]');
  if(bulk){
    const {bulkRole:key,bulkDelta:delta}=bulk.dataset;
    if(!bulk.disabled){
      changeBulkMusterRole(key,Number(delta));
      const selector='[data-bulk-role="'+key+'"]:not(:disabled)';
      ($('musterDetail').querySelector(selector+'[data-bulk-delta="'+delta+'"]')||$('musterDetail').querySelector(selector)||$('mobileMusterTribe')).focus({preventScroll:true});
    }
    return;
  }
  const defend=e.target.closest('[data-muster-defend]');
  if(defend){musterOpenDefend(defend.dataset.musterDefend==='stored');return;}
  if(e.target.closest('[data-muster-watch]')){musterOpenWatchAssignments();return;}
  const roleFix=e.target.closest('[data-muster-role]');
  if(roleFix){musterOpenRoleAssignments(roleFix.dataset.musterRole);return;}
  const materialFix=e.target.closest('[data-review-material]');
  if(materialFix){openMusterMaterial(materialFix.dataset.reviewMaterial);return;}
  const woodReserve=e.target.closest('[data-reserve-wood]');
  if(woodReserve){sendReservedMaterialToCamp(woodReserve.dataset.reserveWood,'wood');return;}
  const reserve=e.target.closest('[data-reserve-stone]');
  if(reserve){sendReservedStoneToCamp(reserve.dataset.reserveStone);return;}
  const waterChoice = e.target.closest('[data-water-choice]');
  if (waterChoice&&!waterChoice.disabled){ resolveCampWaterChoice(waterChoice.dataset.waterChoice,waterChoice.dataset.waterResource); return; }
  const priority=e.target.closest('[data-priority-move]');
  if(priority&&!priority.disabled){changeCollectionPriority(priority.closest('[data-priority-resource]').dataset.priorityResource,priority.dataset.priorityMove);return;}
  if(e.target.closest('[data-assign-collection]')){assignCollectionPriority();return;}
  const storesView = e.target.closest('[data-stores-view]');
  if (storesView){ selectMusterStoresView(storesView.dataset.storesView); return; }
  const historyRange = e.target.closest('[data-history-range]');
  if (historyRange){ selectMusterStoresView('history', historyRange.dataset.historyRange); return; }
  const forecastNeed=e.target.closest('[data-forecast-need]');
  if(forecastNeed){musterOpenForecastNeed(forecastNeed.dataset.forecastNeed);return;}
  const forecastTab = e.target.closest('[data-forecast-tab]');
  if (forecastTab){ selectMusterOverviewTab(forecastTab.dataset.forecastTab, true); return; }
  const need = e.target.closest('[data-muster-need]');
  if (need){
    assignMusterNeed(need.dataset.musterNeed);
    return;
  }
  // Left-hand rail and overview rows navigate between the tribes.
  const roleHead = e.target.closest('button[data-role-head]');
  if (roleHead){
    selectMusterRoleColumn(roleHead.dataset.roleHead);
    e.stopPropagation();
    return;
  }
  const nav = e.target.closest('[data-muster-nav]');
  if (nav && !e.target.closest('[data-role-tribe],[data-copy-tribe],[data-paste-tribe],[data-paste-idle],[data-copy-cancel]')){
    if (musterView !== nav.dataset.musterNav) musterTribeTab = 'work';
    musterView = nav.dataset.musterNav;
    renderRoleMuster();
    // Landing on a tribe should show its window, not leave the reader at the
    // list they tapped: bring the detail panel to the top of the sheet.
    if (musterView !== 'overview'){
      requestAnimationFrame(() => {
        $('musterDetail')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
    } else {
      document.querySelector('#rolesOverlay .roles-body')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
    playSfx('click', 0.1);
    return;
  }
  const levy = e.target.closest('button[data-levy-kind]');
  if (levy){
    const { levyTribe:tribe, levyKind:kind, levyDelta:delta } = levy.dataset;
    const row = state.tribeStats[tribe];
    if (!row || !TRIBE_RESOURCES.includes(kind) || levy.disabled) return;
    const plan = tribeMaterialPlan(tribe);
    (row.materialLevy ||= {})[kind] = clamp(plan.camp[kind] + Number(delta),0,plan.gathered[kind]);
    renderRoleMuster();
    const selector = `[data-levy-kind="${kind}"]:not(:disabled)`;
    ($('musterDetail').querySelector(`${selector}[data-levy-delta="${delta}"]`) ||
      $('musterDetail').querySelector(selector))?.focus({preventScroll:true});
    playSfx('click',0.12);
    return;
  }
  const btn = e.target.closest('[data-role-tribe]');
  if (btn && !btn.disabled){
    const { roleTribe:tribe,roleKey:key,roleDelta:delta } = btn.dataset;
    adjustRole(tribe,key,Number(delta));
    const selector = `[data-role-tribe="${tribe}"][data-role-key="${key}"]:not(:disabled)`;
    ($('musterDetail').querySelector(`${selector}[data-role-delta="${delta}"]`) ||
      $('musterDetail').querySelector(selector))?.focus({preventScroll:true});
    return;
  }
  const copyBtn = e.target.closest('[data-copy-tribe]');
  if (copyBtn){
    musterCopyFrom = copyBtn.dataset.copyTribe;
    renderRoleMuster();
    playSfx('click', 0.15);
    return;
  }
  const pasteBtn = e.target.closest('[data-paste-tribe]');
  if (pasteBtn && musterCopyFrom){
    pasteMusterPlan(pasteBtn.dataset.pasteTribe);
    musterCopyFrom = null;
    renderRoleMuster();
    return;
  }
  if (e.target.closest('[data-paste-idle]') && musterCopyFrom){
    for (const t of TRIBES){
      if (t.name !== musterCopyFrom && !roleAllocationTotal(state.tribeRoles[t.name])){
        pasteMusterPlan(t.name);
      }
    }
    musterCopyFrom = null;
    renderRoleMuster();
    return;
  }
  if (e.target.closest('[data-copy-cancel]')){
    musterCopyFrom = null;
    renderRoleMuster();
  }
});
$('rolesOverlay').addEventListener('input', e => {
  const slider = e.target.closest('[data-deploy-tribe]');
  if (!slider) return;
  const cap = tribeCrewCap(slider.dataset.deployTribe);
  const pct = slider.parentElement.querySelector('.deploy-pct');
  if (pct) pct.textContent = `${Math.round(slider.value/cap*100)}%`;
});
$('rolesConfirm').addEventListener('click', confirmDailyRoles);
$('mapClose').addEventListener('click', closeMap);
$('campClose').addEventListener('click', closeCamp);
$('campTabs').addEventListener('click', event => {
  const tab = event.target.closest('[role="tab"]');
  if (tab) selectCampTab(tab);
});
$('campTabs').addEventListener('keydown', event => {
  const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]')];
  const current = tabs.indexOf(event.target);
  if (current < 0) return;
  const next = {
    ArrowLeft: (current + tabs.length - 1) % tabs.length,
    ArrowRight: (current + 1) % tabs.length,
    Home: 0,
    End: tabs.length - 1
  }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  selectCampTab(tabs[next]);
  tabs[next].focus();
});

$('reportContinue').addEventListener('click', closeReport);
$('gateClose').addEventListener('click', closeGateCourt);
$('tutorialNext').addEventListener('click', tutorialAction);
$('tutorialSkip').addEventListener('click', hideTutorial);
$('eventOverlay').addEventListener('click', e => {
  const btn = e.target.closest('button[data-event-action]');
  if (btn && !btn.disabled) void handleEventAction(btn.dataset.eventAction);
});
$('reportOffenders').addEventListener('click', e => {
  const btn = e.target.closest('button[data-offender]');
  if (btn) disciplineOffender(Number(btn.dataset.offender), btn.dataset.action);
});
$('raidCards').addEventListener('click', e => {
  const musterBtn = e.target.closest('[data-raid-muster]');
  if (musterBtn){ openRaidMuster(); return; }
  const btn = e.target.closest('button[data-raid-tribe]');
  if (btn && !btn.disabled) resolveRaidDefense('tribe', btn.dataset.raidTribe);
});
$('raidSpecials').addEventListener('click', e => {
  const btn = e.target.closest('button[data-raid-action]');
  if (btn && !btn.disabled) resolveRaidDefense(btn.dataset.raidAction);
});
$('defendClose').addEventListener('click', closeDefendMenu);
$('defendFold').addEventListener('click',toggleDefenseFold);
wireTablist($('defendTabs'),'defenseTab',['add','controls','overview'],selectDefenseTab);
// Keep the mobile dock above the navigation even if translations or large text wrap.
function updateDefenseDockClearance(){
  const rect=$('stageMenu').getBoundingClientRect();
  if(rect.height>0)document.documentElement.style.setProperty('--defend-stage-clearance',Math.ceil(innerHeight-rect.top+6)+'px');
}
if(typeof ResizeObserver==='function')new ResizeObserver(updateDefenseDockClearance).observe($('stageMenu'));
window.addEventListener('resize',updateDefenseDockClearance);
updateDefenseDockClearance();

$('buildBanner').addEventListener('click',e=>{
  const action=e.target.closest('button[data-defense-preview]')?.dataset.defensePreview;
  if(action==='confirm')confirmDefensePlacement();
  else if(action==='cancel')cancelBuild();
});
$('defenseSelected').addEventListener('click',e=>{const button=e.target.closest('button[data-defense-piece]');if(button&&!button.disabled)selectedDefenseAction(button.dataset.defensePiece);});
$('defendTools').addEventListener('click', e => {
  const button = e.target.closest('button[data-defense-tool]');
  if (button && !button.disabled) selectDefenseTool(button.dataset.defenseTool);
});
$('raidRetreat').addEventListener('click', closeRaidDefense);
$('raidInspect').addEventListener('click',()=>{
  if(state.mode!=='raid-result')return;
  closeRaidDefense();openDefendMenu();state.inspectRaidDamage=true;selectDefenseTab('overview');renderDefenseTools();zoomT3=1.1;
});
$('defendRaidReport').addEventListener('click',()=>{
  if(!state.lastRaidReceipt)return;
  closeDefendMenu();renderQuickRaidOutcome(state.lastRaidReceipt,true);
});
// The floating raider marker is the always-visible "the camp is being
// raided" button: clicking it (or pressing Enter on it) opens the defense
// council. Opening it pauses the world, so the player can decide calmly.
const openRaidPanel = () => {
  if (!raiders.length || (state.mode !== 'playing' && state.mode !== 'raid')) return;
  if (state.mode !== 'raid') openRaidDefense(raiders[0]);
  else { $('raidOverlay').classList.add('open'); }
};
$('raidIndicator').addEventListener('click', openRaidPanel);
$('raidIndicator').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openRaidPanel(); } });
$('battleActions').addEventListener('click', e => {
  const btn = e.target.closest('button[data-battle-action]');
  if (btn && !btn.disabled) resolveBattle(btn.dataset.battleAction);
});
$('battleClose').addEventListener('click',()=>resolveBattle('withdraw'));
wireTablist($('reportOverlay').querySelector('.report-tabs'), 'reportTab', REPORT_TABS, selectReportTab);
const aboutRail = $('aboutOverlay').querySelector('.about-rail');
wireTablist(aboutRail, 'aboutTab', ABOUT_TABS, selectAboutTab);
$('aboutMobileTab')?.addEventListener('change', e => selectAboutTab(e.target.value));
// The guide rail is a vertical column on desktop and a horizontal strip on
// narrow screens; keep the ARIA orientation in step with the layout.
const aboutRailMQ = window.matchMedia('(max-width: 720px)');
const syncAboutOrientation = () => aboutRail.setAttribute('aria-orientation', aboutRailMQ.matches ? 'horizontal' : 'vertical');
syncAboutOrientation();
if (aboutRailMQ.addEventListener) aboutRailMQ.addEventListener('change', syncAboutOrientation);
document.querySelectorAll('#buildButtons button[data-build]').forEach(btn => {
  btn.addEventListener('click', () => startBuild(btn.dataset.build, $('campBuildTribe').value));
});
$('pauseResume').addEventListener('click', closePause);
$('pauseSave').addEventListener('click', () => { saveGame(); $('saveHint').textContent = t('Journey saved.'); closePause(); });
function openRestartConfirmation(){
  if(state.mode!=='paused'||!$('pauseOverlay').classList.contains('open'))return;
  $('pauseOverlay').classList.remove('open');
  $('restartOverlay').classList.add('open');
  if(typeof MannaAccessibility!=='undefined')MannaAccessibility.sync();
  $('restartCancel').focus();
}
function cancelRestartConfirmation(){
  if(!$('restartOverlay').classList.contains('open'))return;
  $('restartOverlay').classList.remove('open');
  if(state.mode==='paused'){
    $('pauseOverlay').classList.add('open');
    if(typeof MannaAccessibility!=='undefined')MannaAccessibility.sync();
    $('pauseRestart').focus();
  }
}
function confirmRestart(){
  if(state.mode!=='paused'||!$('restartOverlay').classList.contains('open'))return;
  $('restartOverlay').classList.remove('open');
  try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_BACKUP_KEY); } catch (_) {}
  state.sharedJourney = null;
  startGame();
}
$('pauseRestart').addEventListener('click',openRestartConfirmation);
$('restartCancel').addEventListener('click',cancelRestartConfirmation);
$('restartConfirm').addEventListener('click',confirmRestart);
$('endRestart').addEventListener('click', () => { $('endOverlay').classList.remove('open'); startGame(); });

$('mSell').addEventListener('click', () => {
  if (state.manna < 5) return;
  state.manna -= 5; state.silver += 10; state.score += 5;
  say(t('You sell five measures of manna at the market.'));
  playSfx('coins', 0.3); updateMarket(); updateHud(true);
});
$('mWater').addEventListener('click', () => {
  if (state.silver < 8) return;
  state.silver -= 8; state.campWater = clamp(state.campWater + 30, 0, 100);
  say(t('You buy water for the camp.'));
  playSfx('water', 0.3); updateMarket(); updateHud(true);
});
$('mTithe').addEventListener('click', () => {
  if (state.silver < 10) return;
  state.silver -= 10; state.faith = clamp(state.faith + 8, 0, 100);
  say(t('You tithe silver to the Lord. Faith strengthens.'));
  playSfx('coins', 0.3); updateMarket(); updateHud(true);
});
$('mClose').addEventListener('click', closeMarket);

/* Raider-camp chip: raid the raiders and bring the plunder home. */
const raidCampChip = $('rRaidCamp');
if (raidCampChip) raidCampChip.addEventListener('click', () => openRaiderCampRaid());



let draggedCollectionPriority=null;
$('rolesOverlay').addEventListener('dragstart',e=>{
  const row=e.target.closest('[data-priority-resource]');if(!row)return;
  draggedCollectionPriority=row.dataset.priorityResource;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',draggedCollectionPriority);
});
$('rolesOverlay').addEventListener('dragover',e=>{if(draggedCollectionPriority&&e.target.closest('[data-priority-resource]')){e.preventDefault();e.dataTransfer.dropEffect='move';}});
$('rolesOverlay').addEventListener('drop',e=>{
  const row=e.target.closest('[data-priority-resource]');if(!row||!draggedCollectionPriority)return;
  e.preventDefault();const dragged=draggedCollectionPriority;draggedCollectionPriority=null;changeCollectionPriority(dragged,row.dataset.priorityResource);
});
$('rolesOverlay').addEventListener('dragend',()=>{draggedCollectionPriority=null;});
