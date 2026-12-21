/* Journey objectives are observations of the actual simulation, not rewards.
   Readiness can change; only the completed station or actual dusk meal is a
   recorded milestone. Historic/legacy records never manufacture achievements. */
const JOURNEY_DAY_HISTORY = 28;
function validJourneyDayOutcomes(records, day){
  if (!Array.isArray(records)) return [];
  const seen=new Set();
  return records.filter(r=>r && Number.isInteger(r.day) && r.day>=1 && r.day<=day &&
    typeof r.plan==='boolean' && Number.isFinite(r.foodShort) && r.foodShort>=0 &&
    Number.isFinite(r.waterShort) && r.waterShort>=0 && !seen.has(r.day) && seen.add(r.day))
    .map(r=>({day:r.day,plan:r.plan,foodShort:r.foodShort,waterShort:r.waterShort}))
    .sort((a,b)=>a.day-b.day).slice(-JOURNEY_DAY_HISTORY);
}
function journeyDayOutcome(snapshot=state){
  return (snapshot.journeyDayOutcomes||[]).find(r=>r.day===snapshot.day)||null;
}
function journeyDayComplete(record){
  return !!record && record.plan && record.foodShort===0 && record.waterShort===0;
}
function journeyDate(day){
  return t('Year {y} · Month {m} · Day {d}',{y:yearOfMonth(day),m:monthOfYear(day),d:dayOfMonth(day)});
}
function journeyObjectiveData(){
  const s=currentStation(), result=journeyDayOutcome(), food=foodLabel();
  const requirements=s?stationRequirements():null;
  const metric=(label,value,target,suffix='')=>({
    label, detail:t('{now} / {target}',{now:Math.floor(value)+suffix,target:target+suffix}),
    done:value>=target, ratio:Math.max(0,Math.min(1,value/Math.max(1,target)))
  });
  let station=null;
  if(s){
    const distance=dist(state.player,s);
    const rows=[
      metric(food,state.manna,requirements.manna),
      metric('Camp water',state.campWater,requirements.water),
      metric('Faith',state.faith,requirements.faith,'%'),
      {label:'Reach the landmark',detail:distance<=TUNE.stationRadius?t('Within reach'):fmtDist(distance),done:distance<=TUNE.stationRadius,ratio:distance<=TUNE.stationRadius?1:0}
    ];
    station={title:t('Go up to {name}',{name:t(s.name)}),text:t(s.trial||s.text||''),rows,ready:rows.every(r=>r.done)};
  }
  let camp=null;
  if(!state.trial){
    const task=journeyCampTask();
    const {sabbath,sixth}=musterDayInfo();
    const quota=sabbath?Math.max(2,Math.round(dailyQuota()*.6)):dailyQuota()*(sixth?2:1);
    const water=dailyWaterNeed();
    const materials=state.crewHarvest?.day===state.day?state.crewHarvest.materials:{};
    const deliveredFood=state.manna+(Number(materials.householdManna)||0);
    const deliveredWater=state.campWater+(Number(materials.householdWater)||0);
    const mealRow=(label,value,target,short)=>result?
      {label,detail:short===0?t('Provided'):t('{n} short',{n:short}),done:short===0,ratio:Math.max(0,1-short/Math.max(1,target))}:
      metric(label,value,target);
    const plan=result?result.plan:state.roleDay===state.day;
    const rows=[
      {label:'Confirm the tribe assignments',detail:t(plan?'Confirmed':'Not confirmed'),done:plan,ratio:plan?1:0},
      mealRow('Food for dusk',deliveredFood,quota,result?.foodShort),
      mealRow('Water for dusk',deliveredWater,water,result?.waterShort),
      {label:'Share the evening meal',detail:t(result?(result.foodShort===0&&result.waterShort===0?'Provided':'Shortage recorded'):'At dusk'),done:!!result&&result.foodShort===0&&result.waterShort===0,ratio:!!result&&result.foodShort===0&&result.waterShort===0?1:0}
    ];
    camp={title:t(task.title),text:t(task.text),rows,result,complete:journeyDayComplete(result)};
  }
  return {station,camp};
}
function showJourneyComplete(title, detail){
  // No new gameplay effects: visual/sound acknowledgement only.
  document.getElementById('journeyCompleteToast')?.remove();
  const toast=document.createElement('div');
  toast.id='journeyCompleteToast';toast.className='journey-complete-toast';
  toast.setAttribute('role','status');
  const icon=document.createElement('span');icon.className='journey-complete-check';icon.textContent='✓';
  const copy=document.createElement('div');
  const kicker=document.createElement('small');kicker.textContent=t('Task complete');
  const heading=document.createElement('strong');heading.textContent=title;
  const body=document.createElement('p');body.textContent=detail;
  copy.append(kicker,heading,body);toast.append(icon,copy);document.body.append(toast);
  setTimeout(()=>toast.classList.add('fade'),4500);
  setTimeout(()=>toast.remove(),5200);
}
function recordJourneyDayOutcome(){
  if(state.trial || !state.duskDone || journeyDayOutcome())return false;
  const result={day:state.day,plan:state.roleDay===state.day,foodShort:state.lastFoodShort,waterShort:state.lastWaterShort};
  state.journeyDayOutcomes=validJourneyDayOutcomes([...(state.journeyDayOutcomes||[]),result],state.day);
  if(journeyDayComplete(result)){
    showJourneyComplete(t('Camp provisions secured'),t('The tribes have completed muster and shared a full meal.'));
    say(t('Task complete: the camp is fed and watered.'));
    playSfx('coins',.22);haptic([20,30,25]);
  }
  // Save after the actual dusk result and existing score/food adjustments,
  // so reloading this day cannot replay the meal or its completion feedback.
  saveGame();
  return true;
}
function journeyStationCompleted(st){
  if(state.trial || state.focusStation!==st || state.stationVisits?.[st.id]?.d!==state.day)return;
  const badge=$('stationTaskComplete');
  if(badge){badge.hidden=false;badge.textContent=t('Task complete: {name} reached.',{name:t(st.name)});}
  say(t('Task complete: {name} reached.',{name:t(st.name)}));
  state.pendingStationDeparture=st.id;
  // The station's original blessing and score are already applied. Persist
  // the genuine arrival before asking the player to continue.
  saveGame();
}
/* A save made while the arrival modal is open resumes that read-only
   acknowledgement. Continue still performs the original camp migration, but
   no second station blessing, score or completion feedback can be granted. */
function restorePendingStationDeparture(){
  if(state.trial || !state.pendingStationDeparture)return false;
  const index=STATIONS.findIndex(st=>st.id===state.pendingStationDeparture);
  const st=STATIONS[index], record=st&&state.stationVisits?.[st.id];
  if(!st||!state.visited.has(index)||record?.d!==state.day){
    state.pendingStationDeparture=null;return false;
  }
  state.stationIndex=index;
  state.focusStation=st;state.mode='station';
  $('stationKicker').textContent=t(st.scripture);
  $('stationTitle').textContent=t(st.title);
  $('stationText').textContent=t(st.text);
  $('stationTrial').textContent=t(st.trial);
  $('stationBlessing').textContent=t('Blessing already received.');
  const badge=$('stationTaskComplete');
  if(badge){badge.hidden=false;badge.textContent=t('Arrival recorded. Continue the journey.');}
  $('stationOverlay').classList.add('open');
  return true;
}
function renderJourneyTaskCard(card,type){
  if(!card)return '';
  const done=card.rows.filter(r=>r.done).length;
  const status=type==='station'?(card.ready?'Ready to reach the station':'In progress'):
    card.complete?'Task complete':card.result?'Day recorded':'In progress';
  const rows=card.rows.map(r=>`<li class="journey-task-row ${r.done?'ready':''}">
    <span class="journey-task-check" aria-hidden="true">${r.done?'✓':'○'}</span><div class="journey-task-item"><b>${escapeHtml(t(r.label))}</b><span class="journey-task-meter"><i style="width:${Math.round(r.ratio*100)}%"></i></span></div><span class="journey-task-detail">${escapeHtml(r.detail)}</span></li>`).join('');
  return `<article class="journey-task-card ${card.complete?'complete':''}"><div class="journey-task-top"><small>${escapeHtml(t(type==='station'?'Active landmark':'Today’s camp task'))}</small><span class="journey-task-status">${escapeHtml(t(status))}</span></div><h3>${escapeHtml(card.title)}</h3><p>${escapeHtml(card.text)}</p><div class="journey-task-progress"><span>${escapeHtml(t('{n} of {total} checks ready',{n:done,total:card.rows.length}))}</span><progress max="${card.rows.length}" value="${done}" aria-label="${escapeHtml(t('Objective readiness'))}"></progress></div><ul class="journey-task-list">${rows}</ul></article>`;
}
function renderJourneyTasks(){
  const box=$('journeyTaskCards'), log=$('journeyTaskHistory'), summary=$('journeyTaskSummary'), actions=$('journeyTaskActions');
  if(!box||!log||!summary||!actions)return;
  const objectives=journeyObjectiveData();
  summary.hidden=!!state.trial;
  const reached=STATIONS.filter((st,i)=>mapStationReached(i)).length;
  summary.innerHTML=`<span><small>${escapeHtml(t('Journey date'))}</small><b>${escapeHtml(journeyDate(state.day))}</b></span><span><small>${escapeHtml(t('Landmarks reached'))}</small><b>${reached} / ${STATIONS.length}</b></span><span><small>${escapeHtml(t('Journey progress'))}</small><b>${(MannaStory.finished(state.story)?100:Math.floor(100*(state.day-1)/TOTAL_DAYS))}%</b></span>`;
  box.innerHTML=renderJourneyTaskCard(objectives.station,'station')+renderJourneyTaskCard(objectives.camp,'camp')||
    `<p class="mi-hint">${escapeHtml(t('Continue the wilderness trial.'))}</p>`;
  for(const el of actions.querySelectorAll('[data-journey-campaign]'))el.hidden=!!state.trial;
  const entries=[];
  if(!state.trial){
    for(const r of state.journeyDayOutcomes||[]) if(journeyDayComplete(r))entries.push({day:r.day,heading:'Camp provisions secured',detail:'The tribes have completed muster and shared a full meal.'});
    for(const st of STATIONS){
      const record=state.stationVisits?.[st.id];
      if(Number.isInteger(record?.d)&&record.d>0&&record.d<=state.day)entries.push({day:record.d,heading:st.name,detail:'Landmark reached'});
    }
    for(const event of MannaStory.events){
      const record=state.story?.completed?.[event.id];
      if(record?.source==='choice'&&record.acknowledged&&Number.isInteger(record.day)&&record.day<=state.day)
        { const title=storyText(event.id,'title');entries.push({day:record.day,heading:title.startsWith('story.')?t('Story decision recorded'):title,detail:'Recorded in Chronicle',localized:true}); }
    }
  }
  // Current-language story titles are lazy loaded; the generic recorded
  // acknowledgement above avoids raw IDs and Chronicle supplies the details.
  log.innerHTML=entries.sort((a,b)=>b.day-a.day).slice(0,8).map(e=>
    `<li><span class="journey-task-check" aria-hidden="true">✓</span><div><b>${escapeHtml(e.localized?e.heading:t(e.heading))}</b><small>${escapeHtml(t(e.detail))}</small></div><time>${escapeHtml(journeyDate(e.day))}</time></li>`).join('') ||
    `<li class="mi-hint">${escapeHtml(t('Your confirmed tasks will be recorded here.'))}</li>`;
  if(state.trial)log.parentElement.hidden=true;else log.parentElement.hidden=false;
}
