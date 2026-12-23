import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

test('foe councils require Moses’ inquiry before mustering, including after changing targets', () => {
  const foe = id => ({
    id, name:id, scripture:'', required:100, strength:1,
    spoils:{ livestock:1, silver:1, faith:1 }
  });
  const requests = [];
  const nodes = new Map();
  const context = createContext({placementGroundSafe:()=>true,
    t:(s, v) => v ? Object.entries(v).reduce((acc, [k, val]) => acc.split('{' + k + '}').join(val), s) : s,    FOES:{ amalek:foe('amalek'), sihon:foe('sihon') },
    state:{ mode:'playing', day:3319, story:{completed:{amalek:{acknowledged:true},sihon:{acknowledged:true}}}, faith:60, health:100 },
    MannaStory:{byId:new Map([['amalek',{day:12}],['sihon',{day:3319}]])},
    totalPopulation:() => 10000,
    musterPoolTotal:()=>200,companyHostLabel:n=>String(n),musterDayInfo:()=>({sabbath:false}),
    TRIBES:[{ name:'Judah' }], TRIBE_MARTIAL:{},
    clamp:(n,min,max) => Math.min(max, Math.max(min,n)),
    updateStageMenu(){}, playSfx(){}, SVG:()=>'<svg></svg>', dsIcon:()=>'<svg></svg>', say(){},
    openMusterModal:request => requests.push(request),
    $:id => {
      if (!nodes.has(id)) nodes.set(id, { classList:{ add(){}, remove(){} }, focus(){} });
      return nodes.get(id);
    }
  });
  const source = readFileSync(new URL('../js/game/06-encounters.js', import.meta.url), 'utf8');
  runInContext(source, context);
  runInContext("openBattle({id:'amalek'}); resolveBattle('attack');", context);
  assert.equal(requests.length, 0);
  assert.match(nodes.get('battleActions').innerHTML,/data-battle-action="inquire"><b>[\s\S]*?Inquire<\/b>/);
  assert.match(nodes.get('battleStats').innerHTML,/council-spoils/);
  assert.equal((nodes.get('battleStats').innerHTML.match(/class="council-reward"/g)||[]).length,3);

  runInContext("resolveBattle('inquire'); resolveBattle('attack');", context);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].foe.id, 'amalek');

  runInContext("closeBattle(); openBattle({id:'sihon'}); resolveBattle('staff');", context);
  assert.equal(requests.length, 1);
  assert.match(nodes.get('battleIntro').innerHTML, /Heshbon/);
  runInContext("resolveBattle('inquire'); resolveBattle('staff');", context);
  assert.equal(requests.length, 2);
  assert.equal(requests[1].foe.id, 'sihon');
  assert.equal(requests[1].withStaff, true);
  assert.doesNotMatch(nodes.get('battleActions').innerHTML,/data-battle-action="withdraw"/);
  runInContext("resolveBattle('withdraw')",context);
  assert.equal(context.state.mode,'playing');
});

test('practice camps populate the current and nearby visited stops without respawning defeated targets', () => {
  const context = createContext({placementGroundSafe:()=>true,
    t:(s, v) => v ? Object.entries(v).reduce((acc, [k, val]) => acc.split('{' + k + '}').join(val), s) : s,    STATIONS:[
      { id:'sinai', x:25, y:25 },
      { id:'rephidim', x:60, y:60 },
      { id:'moab', x:90, y:90 }
    ],
    state:{ stationIndex:1, visited:new Set([0]), foesDefeated:[] },
    CAMP:{ x:55, y:55 }, foeCamps:[],
    PRACTICE_RAIDER_SITES:['Outpost','Supply Camp'],
    practiceRaiderId:(station,i) => `practice-${station.id}-${i+1}`,
    inMap:(x,y) => x > 0 && y > 0 && x < 100 && y < 100,
    blocked:(x,y) => x >= 69 && y >= 60,
    dist:(a,b) => Math.hypot(a.x-b.x,a.y-b.y)
  });
  const source = readFileSync(new URL('../js/game/06-encounters.js', import.meta.url), 'utf8');
  runInContext(source + "\nfunction currentStation(){return STATIONS[state.stationIndex]}", context);
  assert.equal(runInContext('preparePracticeRaiderCamps()', context), true);
  const ids = context.foeCamps.map(camp => camp.id);
  assert.deepEqual(ids, ['practice-sinai-1','practice-sinai-2','practice-rephidim-1','practice-rephidim-2']);
  assert.equal(context.foeCamps.some(camp => context.blocked(camp.x,camp.y)), false);
  const defeated = context.foeCamps.shift();
  context.state.foesDefeated.push(defeated.id);
  assert.equal(runInContext('preparePracticeRaiderCamps()', context), false);
  assert.equal(context.foeCamps.length, 3);
});

test('recommended deployment starts the tactical assault with the tribal draft', () => {
  const foe = { id:'amalek' };
  const camp = { id:foe.id, x:20, y:32 };
  const draft = { Judah:125, Gad:75 };
  const attacks = [];
  const context = createContext({
    t:(s, v) => v ? Object.entries(v).reduce((acc, [k, val]) => acc.split('{' + k + '}').join(val), s) : s,    camp, FOES:{ amalek:foe }, state:{ mode:'playing',day:12,story:{completed:{amalek:{acknowledged:true}}} },
    MannaStory:{byId:new Map([['amalek',{day:12}]])},
    totalPopulation:() => 10000,
    musterPoolTotal:()=>200,companyHostLabel:n=>String(n),musterDayInfo:()=>({sabbath:false}),
    musterDraftFor: (kind, target) => {
      assert.equal(kind, 'attack');
      assert.equal(target, foe);
      return draft;
    },
    musterDraftTotal: byTribe => Object.values(byTribe).reduce((sum, men) => sum + men, 0),
    startAttack: (...args) => attacks.push(args)
  });
  const source = readFileSync(new URL('../js/game/06-encounters.js', import.meta.url), 'utf8');
  runInContext(source, context);
  runInContext('startSiegeAssault = startAttack; deployRecommendedHost(camp);', context);
  assert.equal(attacks.length, 1);
  assert.equal(attacks[0][0], foe);
  assert.equal(attacks[0][1], false);
  assert.equal(attacks[0][2].byTribe, draft);
  assert.equal(attacks[0][2].total, 200);
  assert.equal(context.state.foeCamp, camp);
});
