import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

test('muster shortcuts fill projected shortfalls using eligible idle crews', () => {
  const status = { textContent:'', set innerHTML(v){ this.textContent = String(v).replace(/<[^>]*>/g,''); } };
  const context = createContext({
    t:(s, v) => v ? Object.entries(v).reduce((acc, [k, val]) => acc.split('{' + k + '}').join(val), s) : s,    window:{},
    document:{ getElementById:id => id === 'roleAssignmentStatus' ? status : { querySelector:() => null } },
    state:{ mode:'roles', day:1, manna:0, campWater:34, wood:0 },
    playSfx(){}
  });
  const run = source => runInContext(source, context);
  for (const file of ['01-boot-core.js','10-muster.js']){
    run(readFileSync(new URL('../js/game/' + file, import.meta.url), 'utf8'));
  }
  run("state.tribeRoles = emptyTribeRoles(); renderRoleMuster = () => {}; state.tribeRoles.Reuben.wood = 1;");
  run("assignMusterNeed('manna');");
  assert.equal(run('laborYields().manna'), 3);
  assert.equal(run('state.tribeRoles.Reuben.wood'), 1);
  assert.equal(run("musterNeeds().find(need => need.id === 'manna').met"), true);
  run("assignMusterNeed('wood');");
  assert.equal(run('laborYields().wood'), 6);
  assert.equal(run("musterNeeds().find(need => need.id === 'wood').met"), false);
  assert.match(run("musterNeeds().find(need => need.id === 'wood').text"), /0 in store · 0 by dusk/);
  assert.equal(run("musterNeeds().find(need => need.id === 'wood').crews"), 0);

  run("state.raidLog = [{day:1}]; state.tribeRoles = emptyTribeRoles(); for (const t of TRIBES) if (t.name !== 'Levi') state.tribeRoles[t.name].camp = tribeCrewCap(t.name);");
  run("assignMusterNeed('watch');");
  assert.equal(run('laborTotals().watch'), 0);
  run("state.tribeRoles.Judah.camp--; assignMusterNeed('watch');");
  assert.equal(run('state.tribeRoles.Levi.watch'), 0);
  assert.equal(run('state.tribeRoles.Judah.watch'), 1);
  assert.match(status.textContent, /1 crew short|Only 0 of 1 could be placed/);

  run("state.day = 7; state.tribeRoles = emptyTribeRoles(); assignMusterNeed('manna');");
  assert.equal(run('laborTotals().manna'), 0);
});

test('tribal materials are conserved and repeated heavy levies stall growth', () => {
  const warnings = [];
  const context = createContext({ t:(s, v) => v ? Object.entries(v).reduce((acc, [k, val]) => acc.split('{' + k + '}').join(val), s) : s, window:{}, state:{wood:0,stone:0,tribeStats:{}}, say:message => warnings.push(message) });
  const run = source => runInContext(source, context);
  for (const file of ['01-boot-core.js','10-muster.js']){
    run(readFileSync(new URL('../js/game/' + file, import.meta.url), 'utf8'));
  }
  run(`state.tribeStats = seedTribeStats(); state.tribeRoles = emptyTribeRoles();
    state.tribeRoles.Reuben.wood = 2; state.tribeRoles.Reuben.stone = 1;
    state.tribeStats.Reuben.materialLevy = {wood:1,stone:0};
    collectTribalMaterials();
  `);
  assert.equal(run('state.wood'), 1);
  assert.equal(run('state.stone'), 0);
  assert.equal(run('state.tribeStats.Reuben.familyMaterials.wood'), 1);
  assert.equal(run('state.tribeStats.Reuben.familyMaterials.stone'), 1);
  assert.equal(run('state.tribeStats.Reuben.unrest'), 0);
  run(`state.tribeStats.Reuben.materialLevy = {wood:3,stone:1};
    collectTribalMaterials(); collectTribalMaterials(); collectTribalMaterials();`);
  assert.equal(run('state.wood'), 7);
  assert.equal(run('state.tribeStats.Reuben.unrest'), 12);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /heavy levies threaten growth for Reuben/);
  assert.equal(run('advanceTribeProjects(state.tribeStats.Reuben)'), true);
  assert.equal(run('state.tribeStats.Reuben.levyHeavyDays'), 0);
  run('state.tribeStats.Reuben.familyMaterials.wood = 5; state.tribeStats.Reuben.familyMaterials.wool = 2;');
  assert.equal(run('advanceTribeProjects(state.tribeStats.Reuben)'), false);
  assert.equal(run('state.tribeStats.Reuben.familyProjects.tent'), 1);
  assert.equal(run('state.tribeStats.Reuben.familyMaterials.wood'), 0);
  assert.equal(run("buildingCapacity('granary',12,5)"), 1);
  assert.equal(run("buildingCapacity('tent',10,0,0)"), 0);
  assert.equal(run("buildingCapacity('tent',10,0,2)"), 1);
  run("state.wood = 5; state.stone = 6; state.wool = 0;");
  assert.equal(run("payFor('tent')"), false);
  assert.equal(run("state.wood"), 5);
  run("state.wool = 2;");
  assert.equal(run("payFor('tent')"), true);
  assert.equal(run("state.wood + state.wool"), 0);
  assert.equal(run("canAfford('sentry') || canAfford('tower')"), false);
  run("state.day = 1;");
  assert.ok(run("flockWoolYield()") > 0);
  run("state.day = 7;");
  assert.equal(run("flockWoolYield()"), 0);
});

test('the tribal harvest splits pooled food, water and wool without creating or losing yield', () => {
  const context = createContext({ window:{}, state:{day:1,wood:0,stone:0,wool:0,manna:0,campWater:0} });
  const run = source => runInContext(source,context);
  for (const file of ['01-boot-core.js','10-muster.js']){
    run(readFileSync(new URL('../js/game/' + file,import.meta.url),'utf8'));
  }
  run(`state.tribeStats = seedTribeStats();
    state.tribeRoles = emptyTribeRoles();
    for (const name of ['Reuben','Judah','Dan']){
      state.tribeRoles[name].manna = 2;
      state.tribeRoles[name].water = 2;
      state.tribeStats[name].materialLevy = {manna:0,water:0,wool:0};
    }`);
  const forecast = run('campMaterialPlan()');
  assert.equal(forecast.manna + forecast.householdManna,2);
  assert.equal(forecast.water + forecast.householdWater,3);
  const actual = run('collectTribalMaterials()');
  assert.equal(actual.manna,forecast.manna);
  assert.equal(actual.water,forecast.water);
  assert.equal(actual.wool,forecast.wool);
  assert.equal(run('state.manna'),forecast.manna);
  assert.equal(run('state.campWater'),forecast.water);
  assert.equal(run('state.wool + Object.values(state.tribeStats).reduce((sum,row) => sum + row.familyMaterials.wool,0)'),run('flockWoolYield()'));
});
