import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('the game loads all 613 register entries and generates two variants per entry', async () => {
  const context = createContext({
    t:(s, v) => v ? Object.entries(v).reduce((acc, [k, val]) => acc.split('{' + k + '}').join(val), s) : s,    fetch: async path => ({ ok:true, json:async () => JSON.parse(read(path)) })
  });
  context.window = context;
  for (const file of ['data/bundle.js','js/rng.js','js/generator.js']) runInContext(read('city-gate/' + file),context);
  const data = await context.CityGate.Generator.withTorahRegister(context.CityGateData);
  const gen = context.CityGate.Generator.create(data);
  assert.equal(data.lawRegister.length,613);
  assert.equal(new Set(data.lawRegister.map(law => law.id)).size,613);
  for (const law of data.lawRegister){
    const seen = {};
    const state = { seen };
    const rng = context.CityGate.RNG.make(law.id);
    const one = gen.buildCase({ forceTemplateId:law.id, rng, state, round:1 });
    seen[one.sig] = [1,1];
    const two = gen.buildCase({ forceTemplateId:law.id, rng, state, round:1 });
    assert.notEqual(one.petition,two.petition);
    assert.notEqual(one.correctId,two.correctId);
    for(const petition of [one,two]){
      assert.equal(petition.citations[0],law.reference);
      assert.equal(petition.options.filter(option => option.id === petition.correctId).length,1);
    }
  }
  const authored = data.templates.filter(template => template.id.startsWith('torah-'));
  assert.equal(authored.length,20);
  assert.ok(authored.every(template => template.frames.length===3));
});

test('unheard petitions raise unrest once per day and repeated neglect triggers rebellion', () => {
  const tribes = [{name:'Dan'},{name:'Judah'}];
  const state = {day:14,tribeStats:{Dan:{unrest:10},Judah:{unrest:20}}};
  const rebellions = [];
  const context = createContext({
    t:(s, v) => v ? Object.entries(v).reduce((acc, [k, val]) => acc.split('{' + k + '}').join(val), s) : s,    TRIBES:tribes,state,journeyEventReady:()=>true,
    clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),
    say:()=>{}, rebel:t=>rebellions.push(t.name)
  });
  runInContext(read('js/game/08-trials.js'),context);
  runInContext('tribeRebellion = rebel; recordUnheardPetitions(2); recordUnheardPetitions(2);',context);
  assert.equal(state.tribeStats.Dan.unrest,18);
  assert.equal(rebellions.length,0);
  state.day++;
  runInContext('recordUnheardPetitions(1);',context);
  assert.deepEqual(rebellions,['Judah']);
});
