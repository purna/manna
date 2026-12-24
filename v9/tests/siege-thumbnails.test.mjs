import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
test('all attack and defense order icons are bundled transparent rendered PNGs',()=>{
 const variants={attack:['sword','spear','archer','ram','ladder','siege'],defend:['sword','spear','archer','water']};
 for(const [side,types] of Object.entries(variants))for(const t of types){
  const path=new URL('../assets/graphics/ui/siege-units/'+side+'-'+t+'.png',import.meta.url),png=fs.readFileSync(path);
  assert.equal(png.readUInt32BE(16),224);assert.equal(png.readUInt32BE(20),140);assert.equal(png[25],6,'RGBA PNG required');assert.ok(png.length>150);
 }
 const js=fs.readFileSync(new URL('../js/siege.js',import.meta.url),'utf8'),orders=js.slice(js.indexOf('function renderBattleOrders('),js.indexOf('function battleOutcomeHTML('));
 assert.match(orders,/siege-units\//);assert.doesNotMatch(orders,/unitPreview\(/,'live order panel must not read GPU pixels synchronously');
});

test('every named outpost level uses supported troop types',()=>{
 const js=fs.readFileSync(new URL('../js/siege.js',import.meta.url),'utf8');
 const fn=js.slice(js.indexOf('function outpostGuardRoster('),js.indexOf('function open(cfg, cb)'));
 const roster=new Function(fn+';return outpostGuardRoster;')();
 const unitBlock=js.slice(js.indexOf('const T={'),js.indexOf('const mkq='));
 for(let lvl=0;lvl<=3;lvl++)for(const outpost of [true,false])for(const kind of roster(lvl,outpost))assert.ok(unitBlock.includes(kind+':{'),kind+' missing from roster');
 assert.doesNotMatch(js,/['"]horse['"]/,'removed unsupported placeholder');
});
