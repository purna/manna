import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parse} from 'acorn';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const json=p=>JSON.parse(read(p));
const manifest=json('locales/locales.json');
const catalogs=Object.fromEntries(['en','es'].map(lang=>[lang,Object.assign({},...manifest[lang].files.map(file=>json('locales/'+lang+'/'+file+'.json')))]));
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#x27;',"'").replaceAll('&#39;',"'").replaceAll('&apos;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>');
const jsFiles=fs.readdirSync(new URL('../js/game/',import.meta.url)).filter(f=>f.endsWith('.js')).map(f=>'js/game/'+f).concat(['js/siege.js','js/weekly.js']);
test('every explicit static markup key and literal translation call has a Spanish catalogue entry',()=>{
  const seen=new Set();
  const misses=[];
  for(const m of read('index.html').matchAll(/data-i18n(?:-title|-aria)?="([^"]+)"/g)){
    const key=decode(m[1]); if(!key.startsWith('story.')){seen.add(key);if(!Object.hasOwn(catalogs.es,key))misses.push('HTML: '+key);}
  }
  for(const file of jsFiles){
    for(const m of read(file).matchAll(/\bt\(\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*(?=[,)])/g)){
      let key;try{key=vm.runInNewContext(m[1]);}catch{continue}
      if(typeof key==='string'&&key&&!key.startsWith('story.')){seen.add(key);if(!Object.hasOwn(catalogs.es,key))misses.push(file+': '+key);}
    }
  }
  assert.ok(seen.size>500,'meaningful coverage of static and dynamic call sites');
  assert.deepEqual(misses,[]);
});
test('every terrain legend name and tooltip has a Spanish rendering',()=>{
  for(const entry of Object.values(json('js/location-map.json').legend)){
    assert.ok(catalogs.es[entry.name],entry.name);
    assert.ok(catalogs.es[entry.note],entry.note);
    assert.notEqual(catalogs.es[entry.note],entry.note);
  }
  assert.equal(catalogs.es['Sea'],'Mar');
  assert.equal(catalogs.es['Shallows'],'Aguas poco profundas');
  assert.equal(catalogs.es['Judah'],'Judá');
  assert.equal(catalogs.es['Enter fullscreen'],'Entrar en pantalla completa');
});
function localize(key,vars={}){
  let out=catalogs.es[vars.n===1?key+'[one]':key]||catalogs.es[key]||key;
  for(const[k,v]of Object.entries(vars))out=out.split('{'+k+'}').join(v);
  return out;
}
test('actual tactical order panel translates commands, unit labels and descriptions with stable control IDs',()=>{
  const siege=read('js/siege.js');
  const data=siege.slice(siege.indexOf('const T={'),siege.indexOf('const DN='));
  const renderer=siege.slice(siege.indexOf('function raidFieldStats('),siege.indexOf('function ui(){'));
  const panel={innerHTML:'',contains:()=>false,querySelector:()=>({scrollTop:0}),querySelectorAll:()=>[]};
  const ctx=vm.createContext({t:localize,deploymentAvailability:(s,types)=>Object.fromEntries(types.map(type=>[type,""])),document:{activeElement:null},opts:{title:'Battle',rec:true},NAMES:[],G:{tool:'sword',showW:true,sel:{hp:1,t:'archer',fire:true}},isAllied:()=>true,panel,s:{mode:'attack',go:true,res:120,bl:[],sq:[{hp:1,side:'A'}],fireAll:true}});
  vm.runInContext(data+'\n'+renderer+'\nrenderBattleOrders(panel,s)',ctx);
  for(const key of ['Hold','Charge','Squad fire arrows: {x}','Spearmen','Swordsmen','Archers','Battering ram','Ladder team','Siege tower']){
    const value=localize(key,{x:localize('on')});
    assert.notEqual(value,key);
    assert.ok(panel.innerHTML.includes(value),key);
  }
  assert.match(panel.innerHTML,/data-s2="hold"/);
  assert.doesNotMatch(panel.innerHTML,/>Hold<|>Charge<|>Swordsmen<|>Archers</);
  vm.runInContext('s.mode="defend";renderBattleOrders(panel,s)',ctx);
  assert.ok(panel.innerHTML.includes(localize('Fall back')));
  assert.ok(panel.innerHTML.includes(localize('Water carriers')));
});
test('weekly report can be generated entirely in Spanish without changing gameplay results',()=>{
  const ctx=vm.createContext({});vm.runInContext(read('js/weekly.js'),ctx);
  const api=ctx.MannaWeekly;const base=api.createWeeklyState();
  const events={daysShort:2,thirsty:true,sick:2,tribeRebellions:1,stolen:1,battles:1,battlesWon:0,judgementsGood:1,judgementsPoor:1};
  const ordinary=api.resolveWeek(base,events);
  const spanish=api.resolveWeek(base,events,{translate:localize});
  assert.deepEqual(spanish.state,ordinary.state);
  assert.equal(spanish.report.notes.length,ordinary.report.notes.length);
  assert.ok(spanish.report.notes.every((v,i)=>v!==ordinary.report.notes[i]));
});
test('initial game boot waits for DOM and requested locale instead of painting English dynamic labels first',async()=>{
  const source=read('js/game/18-loop.js');
  const code=source.slice(source.indexOf('function bootLocalized()'));
  let start,resolve,called=0;
  const ready=new Promise(r=>resolve=r);
  const ctx=vm.createContext({I18N:{ready},document:{readyState:'loading',addEventListener:(ev,f)=>{assert.equal(ev,'DOMContentLoaded');start=f}},boot:()=>called++});
  vm.runInContext(code,ctx);
  assert.equal(called,0);
  start();await Promise.resolve();assert.equal(called,0);
  resolve();await new Promise(r=>setTimeout(r,0));assert.equal(called,1);
});

test('effective game catalogues have complete English-to-Spanish coverage and matching placeholders',()=>{
  const en=catalogs.en,es=catalogs.es;
  const placeholders=value=>[...new Set([...value.matchAll(/\{(\w+)\}/g)].map(m=>m[1]))].sort();
  for(const [key,value] of Object.entries(en)){
    assert.ok(Object.hasOwn(es,key),'Missing Spanish: '+key);
    if(typeof value!=='string'||typeof es[key]!=='string')continue;
    assert.deepEqual(placeholders(es[key]),placeholders(value),'Placeholder mismatch: '+key);
    assert.doesNotMatch(value+' '+es[key],/\uFFFD|Ã[\w¡¢£©±³]|Â[\w¡¢£©±³]|â€/,'Encoding: '+key);
  }
});


test('conditional and literal translation call branches have Spanish and English keys',()=>{
  function values(node){
    if(!node)return [];
    if(node.type==='Literal'&&typeof node.value==='string')return [node.value];
    if(node.type==='TemplateLiteral'&&!node.expressions.length)return [node.quasis[0].value.cooked];
    if(node.type==='ConditionalExpression')return [...values(node.consequent),...values(node.alternate)];
    if(node.type==='LogicalExpression')return [...values(node.left),...values(node.right)];
    return [];
  }
  const missing=[], seen=new Set();
  for(const file of jsFiles){
    const ast=parse(read(file),{ecmaVersion:'latest',sourceType:'script',locations:true});
    const visit=node=>{
      if(!node||typeof node!=='object')return;
      if(node.type==='CallExpression'&&node.callee.name==='t'){
        for(const key of values(node.arguments[0])){
          if(!key||key.startsWith('story.'))continue;
          seen.add(key);
          for(const lang of ['en','es'])if(!Object.hasOwn(catalogs[lang],key))missing.push(lang+': '+file+':'+node.loc.start.line+' '+key);
        }
      }
      for(const [k,v] of Object.entries(node))if(!['loc','start','end'].includes(k)){
        if(Array.isArray(v))v.forEach(visit);else visit(v);
      }
    };
    visit(ast);
  }
  assert.ok(seen.size>500);
  assert.deepEqual(missing,[]);
});
