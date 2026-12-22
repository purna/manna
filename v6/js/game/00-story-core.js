/* Narrative time and effects are independent of station travel and localized UI.
   This module is intentionally DOM-free so the entire calendar can be tested. */
const MannaStory = (() => {
  const bounded = n => Math.max(0, Math.min(100, Number(n) || 0));
  const events = STORY_SEQUENCE;
  const byId = new Map(events.map(e => [e.id, e]));
  const legacyFlags = {'rephidim-rock':'rock', commandments:'law', 'golden-calf':'calf', 'jordan-epilogue':'jordan'};
  const newProgress = () => ({version:1, pendingId:null, phase:'idle', completed:{}});
  function hydrate(saved, day, flags = {}){
    const result = newProgress();
    for (const event of events){
      const record = saved?.completed?.[event.id];
      if (record && ['choice','recap','legacy'].includes(record.source)){
        if (record.source !== 'choice' || (event.choices.some(c => c.id === record.choiceId) || event.legacyChoices?.includes(record.choiceId))){
          result.completed[event.id] = {...record, acknowledged: record.acknowledged !== false};
          continue;
        }
      }
      if (!saved && legacyFlags[event.id] && flags[legacyFlags[event.id]]){
        result.completed[event.id] = {source:'legacy', day:event.day, acknowledged:true};
      } else if (!saved && event.day < day){
        result.completed[event.id] = {source:'recap', day:event.day, acknowledged:true};
      }
    }
    if (saved && byId.has(saved.pendingId)){
      const record = result.completed[saved.pendingId];
      const earlierUnresolved = events.some(e => e.day < byId.get(saved.pendingId).day && !result.completed[e.id]?.acknowledged);
      if (!earlierUnresolved && byId.get(saved.pendingId).day <= day){
        if (record?.source === 'choice' && !record.acknowledged){
          result.pendingId = saved.pendingId; result.phase = 'outcome';
        } else if (!record){
          result.pendingId = saved.pendingId; result.phase = 'choosing';
        }
      }
    }
    // An interrupted or older outcome can be reconstructed without reapplying it.
    const unacknowledged = events.find(e => result.completed[e.id] && !result.completed[e.id].acknowledged);
    if (unacknowledged && !result.pendingId && !events.some(e => e.day < unacknowledged.day && !result.completed[e.id]?.acknowledged)){
      result.pendingId = unacknowledged.id; result.phase = 'outcome';
    }
    return result;
  }
  function next(progress, day){
    const first = events.find(e => !progress.completed[e.id]?.acknowledged);
    return first && first.day <= day ? first : null;
  }
  function begin(progress, day){
    const event = next(progress, day);
    if (!event) return null;
    if (progress.completed[event.id]){
      progress.pendingId = event.id; progress.phase = 'outcome';
    } else {
      progress.pendingId = event.id; progress.phase = 'choosing';
    }
    return event;
  }
  function initialiseHealth(rows, fallback = 100){
    for (const row of Object.values(rows || {})){
      row.health = bounded(row.health == null || !Number.isFinite(Number(row.health)) ? fallback : row.health);
    }
  }
  function weighted(rows, get){
    let total = 0, population = 0;
    for (const row of Object.values(rows || {})){
      const weight = Math.max(0, Number(row.population) || 0);
      total += get(row) * weight; population += weight;
    }
    return population ? total / population : 0;
  }
  const morale = rows => weighted(rows, row => 100 - bounded(row.unrest));
  const health = rows => weighted(rows, row => bounded(row.health ?? 100));
  const rounded = n => Math.round(n * 10) / 10;
  function choose(state, id, choiceId){
    const progress = state.story;
    const event = byId.get(id);
    if (!event || progress.pendingId !== id || progress.phase !== 'choosing' ||
        progress.completed[id] || next(progress, state.day)?.id !== id) return null;
    const choice = event.choices.find(c => c.id === choiceId);
    if (!choice) return null;
    initialiseHealth(state.tribeStats, state.health);
    const before = {morale:morale(state.tribeStats), health:health(state.tribeStats), faith:bounded(state.faith)};
    for (const row of Object.values(state.tribeStats)){
      row.unrest = bounded(bounded(row.unrest) - choice.morale);
      row.health = bounded(row.health + choice.health);
    }
    state.faith = bounded(before.faith + choice.faith);
    const effects = {morale:rounded(morale(state.tribeStats) - before.morale), health:rounded(health(state.tribeStats) - before.health), faith:rounded(state.faith - before.faith)};
    state.events ||= {};
    if (event.waterRelief && !state.events.rock){
      effects.water = rounded(100 - bounded(state.campWater));
      effects.hydration = rounded(100 - bounded(state.hydration));
      state.campWater = 100; state.hydration = 100;
    }
    if (legacyFlags[id]) state.events[legacyFlags[id]] = true;
    if (id === 'golden-calf') state.calf = 0;
    const record = {source:'choice', choiceId, day:state.day, effects, acknowledged:false};
    progress.completed[id] = record; progress.phase = 'outcome';
    return record;
  }
  function acknowledge(progress, id){
    if (progress.phase !== 'outcome' || progress.pendingId !== id || !progress.completed[id] || progress.completed[id].acknowledged) return false;
    progress.completed[id].acknowledged = true; progress.pendingId = null; progress.phase = 'idle';
    return true;
  }
  const finished = progress => events.every(e => progress.completed[e.id]?.acknowledged);
  return {events, byId, newProgress, hydrate, begin, next, choose, acknowledge, finished, initialiseHealth, morale, health, bounded};
})();
