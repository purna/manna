import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const clone=x=>JSON.parse(JSON.stringify(x));
const O=vm.runInNewContext(read('js/game/00-story-data.js')+'\n'+read('js/game/00-story-core.js')+'\nMannaObservances');
const state=(day,ready=true)=>({day,story:{completed:ready?{priesthood:{acknowledged:true}}:{}},faith:60,tribeStats:{Judah:{population:1000,unrest:50}},observances:{}});
const ids=(day)=>Array.from(O.entries(day),x=>x.id);
test('all 40 years use fixed recurring slots; real dates remain separate',()=>{
  for(let y=0;y<40;y++){
    const d=y*84;
    assert.deepEqual(ids(d+1),['new-moon']);
    assert.deepEqual(ids(d+4),['passover','unleavened']);
    assert.deepEqual(ids(d+5),['unleavened','firstfruits']);
    assert.deepEqual(ids(d+11),['second-passover']);
    assert.deepEqual(ids(d+18),['weeks']);
    assert.deepEqual(ids(d+43),['new-moon','trumpets']);
    assert.deepEqual(ids(d+45),['atonement']);
    assert.deepEqual(ids(d+46),['tabernacles']);
    assert.deepEqual(ids(d+47),['tabernacles']);
    assert.deepEqual(ids(d+48),['eighth-day']);
    assert.equal(Array.from({length:84},(_,i)=>ids(d+i+1)).filter(i=>i.includes('new-moon')).length,12);
  }
  assert.equal(O.entries(0).length,0);assert.equal(O.entries(3361).length,0);
});
test('nothing occurs before priesthood acknowledgement or during trials',()=>{
  assert.equal(O.today(state(45,false)).length,0);
  assert.equal(O.today({...state(129),trial:{}}).length,0);
  assert.equal(O.today(state(129)).length,1);
});
test('sacred rest and food are meaningful but essential duties remain available',()=>{
  const day=state(129), items=O.today(day);
  assert.equal(O.plan(items,{camp:1,wood:1,stone:0}), 'rest');
  assert.equal(O.plan(items,{camp:1,wood:0,stone:0,manna:5,water:5,watch:2}), 'observed');
  assert.equal(O.plan(items,{camp:0}), 'crew');
  assert.equal(O.plan(items,{camp:2},true), 'travel');
  assert.equal(O.plan(items,{wood:0}), 'unknown');
  const meal=O.today(state(88));
  assert.equal(O.plan(meal,{camp:2},false,false),'supplies');
  assert.equal(O.plan(O.today(state(95)),{camp:2}),'learning');
});
test('overlapping dates settle exactly once; save and reload preserve actual outcomes',()=>{
  const s=state(88), first=O.settle(s,{camp:2,wood:0,stone:0},false,true);
  assert.deepEqual(clone(first),{ids:['passover','unleavened'],status:'observed',faith:2,morale:1});
  assert.equal(s.faith,62);assert.equal(s.tribeStats.Judah.unrest,49);
  assert.equal(O.settle(s,{camp:2},false,true),null);
  const loaded={...s,observances:O.normalise(clone(s.observances),88)};
  assert.equal(O.settle(loaded,{camp:2},false,true),null);
  assert.equal(loaded.faith,62);
  assert.deepEqual(clone(O.normalise({88:first,9999:first,2:first},88)),clone(s.observances));
  const noBonus=state(95);assert.equal(O.settle(noBonus,{camp:9},false,true).faith,0);
});
test('four languages include every observance field and result',()=>{
  const manifest=JSON.parse(read('locales/locales.json'));
  const en=JSON.parse(read('locales/en/observances.json'));
  for(const lang of ['en','es','he','ar']){
    assert.ok(manifest[lang].files.includes('observances'));
    const local=JSON.parse(read('locales/'+lang+'/observances.json'));
    assert.deepEqual(Object.keys(local).sort(),Object.keys(en).sort());
    for(const def of O.definitions)for(const key of ['title','date','body'])assert.ok(local['observance.'+def.id+'.'+key]?.trim());
    for(const status of ['observed','crew','rest','supplies','learning','travel','unknown'])for(const kind of ['plan','result'])assert.ok(local['observance.'+kind+'.'+status]?.trim());
  }
});
