import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=file=>fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
const json=file=>JSON.parse(read(file));
const clone=x=>JSON.parse(JSON.stringify(x));
const geo=read('js/journey-geography.js');
const route=read('js/locations-route.js');
const boot=read('js/game/01-boot-core.js');
const havens=read('js/game/05-havens.js');
function settingsFixture(saved){
  const records=new Map(saved===undefined?[]:[['settings',saved]]);
  const nodes=new Map();
  const state={musicOn:true,sfxOn:true,haptics:true,reducedMotion:false,muted:false};
  const ctx=vm.createContext({state,t:s=>s,I18N:{locale:'en'},localStorage:{getItem:k=>records.get(k)||null,setItem:(k,v)=>records.set(k,v)},SETTINGS_KEY:'settings',
    $:id=>{if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',querySelector:()=>true,setAttribute(){}});return nodes.get(id)},
    document:{fullscreenElement:null},ICON_MUTED:'muted',ICON_SPEAKER:'speaker',ICON_GEAR:'gear',
    applyReducedMotion(){},applyPerfMode(){},updateMusicToggle(){},paintTopIcons(){}});
  ctx.window=ctx;
  const pref=havens.slice(havens.indexOf('function loadAppSettings('),havens.indexOf('function applyReducedMotion('));
  const ui=havens.slice(havens.indexOf('function updateSettingsUI('),havens.indexOf('function paintTopIcons('));
  vm.runInContext(geo+'\n'+route+'\n'+boot.match(/let mapRouteMode = '[^']+';/)[0]+'\nlet motionPreference="system",motionMode="full",perfMode="auto",perfActive=false;\n'+pref+'\n'+ui,ctx);
  const run=code=>vm.runInContext(code,ctx);
  return {ctx,state,records,nodes,run,api:ctx.MannaJourneyGeography};
}
test('Saudi/Midian is default for fresh, legacy, invalid and corrupt settings; a saved Traditional choice remains',()=>{
  for(const saved of [undefined,'{}','{"music":false,"motionMode":"quiet"}','invalid JSON','{"mapRouteMode":"unsupported"}']){
    const f=settingsFixture(saved); f.run('loadAppSettings()');
    assert.equal(f.run('mapRouteMode'),'midian');
    assert.equal(f.nodes.get('setRouteMode').value,'midian');
    assert.deepEqual(clone(f.api.coordinate('sinai')),[28.654,35.385]);
  }
  const f=settingsFixture('{"mapRouteMode":"traditional","music":false}');
  f.run('loadAppSettings()');
  assert.equal(f.run('mapRouteMode'),'traditional');
  assert.equal(f.state.musicOn,false);
  assert.equal(f.nodes.get('setRouteMode').value,'traditional');
  assert.deepEqual(clone(f.api.coordinate('sinai')),[28.539,33.975]);
});
test('Settings choice changes actual geographic coordinates, persists and does not touch the journey state',()=>{
  const f=settingsFixture('{"music":false}'); f.run('loadAppSettings()');
  const before=JSON.stringify(f.state), routeBefore=JSON.stringify(f.ctx.MANNA_ROUTE);
  const initial=clone(f.api.coordinate('pihahirot'));
  f.run("setMapRouteMode('traditional')");
  assert.notDeepEqual(clone(f.api.coordinate('pihahirot')),initial);
  assert.deepEqual(clone(f.api.coordinate('pihahirot')),[30.22,32.48]);
  assert.equal(f.nodes.get('setRouteMode').value,'traditional');
  assert.equal(JSON.parse(f.records.get('settings')).mapRouteMode,'traditional');
  const reload=settingsFixture(f.records.get('settings')); reload.run('loadAppSettings()');
  assert.equal(reload.run('mapRouteMode'),'traditional');
  assert.deepEqual(clone(reload.api.coordinate('shore')),[30.22,32.48]);
  f.run("setMapRouteMode('midian')");
  assert.deepEqual(clone(f.api.coordinate('shore')),[29.03,34.67]);
  assert.equal(JSON.stringify(f.state),before);
  assert.equal(JSON.stringify(f.ctx.MANNA_ROUTE),routeBefore,'synthetic terrain coordinates and records unchanged');
  assert.equal(f.api.label('traditional'),'Traditional Sinai');
  assert.equal(f.api.label('midian'),'Saudi / Midian');
});
test('both hypotheses preserve all 42 atlas coordinates; all 35 authored game halts resolve by stable ID',()=>{
  const f=settingsFixture(undefined);
  const atlasSource=fs.readFileSync(new URL('../../examples/map/map_04.html',import.meta.url),'utf8').split('const STATIONS = [')[1].split('];')[0];
  const expected=[...atlasSource.matchAll(/id: `st-(\d+)`.*?coordsTrad: \[([^\]]+)\], coordsMidian: \[([^\]]+)\]/gs)];
  assert.equal(expected.length,42);
  for(const [index,mode] of [[2,'traditional'],[3,'midian']]){
    const rows=f.api.itinerary(mode);
    assert.equal(rows.length,42);
    expected.forEach((m,i)=>{
      assert.equal(rows[i].atlasOrder,Number(m[1]));
      assert.deepEqual([rows[i].lat,rows[i].lon],m[index].split(',').map(Number));
    });
    for(const halt of f.ctx.MANNA_ROUTE.halts){
      const record=f.api.station(halt.id,mode);
      assert.ok(record && Number.isFinite(record.lat) && Number.isFinite(record.lon),halt.id);
      assert.deepEqual(clone(f.api.coordinate(halt.order,mode)),clone(f.api.coordinate(halt.id,mode)),halt.id);
    }
  }
  assert.equal(f.api.station(11,'midian').atlasOrder,12,'Sinai is game halt 11 but atlas stop 12');
  assert.equal(f.api.station('kadesh','midian').atlasOrder,33,'Kadesh is the return halt, not Rithmah');
  assert.equal(f.api.coordinate('not-a-known-halt'),null);
  assert.equal(f.api.station('arnon','midian').atlasOrder,null,'extra annotation not mislabelled as a numbered station');
});
test('both localized settings catalogs expose names, scope, and non-mutating route selection',()=>{
  const manifest=json('locales/locales.json');
  const html=read('index.html');
  assert.match(html,/<select id="setRouteMode"[^>]*>\s*<option value="midian" selected data-i18n="Saudi \/ Midian">/);
  assert.match(html,/<option value="traditional" data-i18n="Traditional Sinai">/);
  assert.ok(html.indexOf('js/journey-geography.js')<html.indexOf('js/game/01-boot-core.js'));
  assert.match(read('js/game/17-overlays.js'),/setRouteMode'\)\.addEventListener\('change', e => setMapRouteMode\(e.target.value\)\)/);
  for(const lang of ['en','es','he','ar']){
    assert.ok(manifest[lang].files.includes('route-settings'));
    const strings=json('locales/'+lang+'/route-settings.json');
    for(const key of ['Journey map route','Saudi / Midian','Traditional Sinai','Choose an illustrative geographical hypothesis; your camp, saved journey and story dates are unchanged.','Select a camp or a visited location to read a summary of its biblical account. Some places are named without further details; the game’s map is an interpretation, not a confirmed historical route.']) assert.ok(strings[key],key);
  }
  assert.equal(json('locales/es/route-settings.json')['Saudi / Midian'],'Arabia Saudí / Madián');
  assert.equal(json('locales/es/route-settings.json')['Traditional Sinai'],'Sinaí tradicional');
  assert.match(read('vite.config.js'),/js\/journey-geography.js/);
  assert.match(read('sw.js'),/js\/journey-geography.js/);
});
