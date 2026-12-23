import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('defense tabs keep build items separate from controls and overview',()=>{
  const html=source('index.html');
  const section=id=>html.slice(html.indexOf('id="'+id+'" role="tabpanel"'),html.indexOf('</section>',html.indexOf('id="'+id+'" role="tabpanel"')));
  const tools=markup=>Array.from(markup.matchAll(/data-defense-tool="([^"]+)"/g),m=>m[1]);
  assert.deepEqual(tools(section('defendAdd')),['tower','sentry']);
  assert.deepEqual(tools(section('defendControls')),['protection','watch','upgrade','repair']);
  assert.match(section('defendOverview'),/id="defendSummary"/);
});

test('tab selection, fold and selected-defense inspector preserve accessible state',()=>{
  const el=()=>({hidden:false,attrs:{},dataset:{},scrollTop:5,setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true}});
  const ids=['defendTabs','defendBody','defendTools','defendAdd','defendControls','defendOverview','defendFold'];
  const elements=Object.fromEntries(ids.map(id=>[id,el()]));
  const tabs=['add','controls','overview'].map(defenseTab=>Object.assign(el(),{dataset:{defenseTab}}));
  elements.defendTabs.querySelectorAll=()=>tabs;
  elements.defendTabs.querySelector=sel=>tabs.find(x=>sel.includes('"'+x.dataset.defenseTab+'"'));
  const state={defenseSelection:null};
  const ctx=createContext({$:id=>elements[id],selectedPlacedDefense:()=>state.defenseSelection,state,t:x=>x});
  const js=source('js/game/10-muster.js');
  runInContext(js.slice(js.indexOf("let defenseTab='add'"),js.indexOf('function renderSelectedDefense()')),ctx);
  runInContext("syncDefenseDock();selectDefenseTab('controls',true)",ctx);
  assert.equal(elements.defendAdd.hidden,true);
  assert.equal(elements.defendControls.hidden,false);
  assert.equal(tabs[1].attrs['aria-selected'],'true');
  assert.equal(tabs[1].focused,true);
  assert.equal(elements.defendBody.scrollTop,0);
  runInContext('toggleDefenseFold()',ctx);
  assert.equal(elements.defendBody.hidden,true);
  assert.equal(elements.defendFold.attrs['aria-expanded'],'false');
  runInContext('toggleDefenseFold()',ctx);
  assert.equal(elements.defendBody.hidden,false);
  assert.equal(elements.defendControls.hidden,false);
  state.defenseSelection={kind:'sentry'};
  runInContext('syncDefenseDock()',ctx);
  assert.equal(elements.defendTools.hidden,true);
  assert.equal(elements.defendTabs.hidden,true);
  assert.equal(elements.defendBody.hidden,false);
  state.defenseSelection=null;
  runInContext("selectDefenseTab('overview')",ctx);
  assert.equal(elements.defendOverview.hidden,false);
  assert.equal(elements.defendTools.hidden,true);
});

test('one survival chevron controls both panels, and mobile placement can be cancelled by touch',()=>{
  assert.match(source('index.html'),/aria-controls="hudDetails dailyHud"/);
  assert.match(source('css/base.css'),/#hudPanel\.is-min\s*~\s*#dailyHud\{display:none\}/);
  assert.match(source('js/game/10-muster.js'),/button\.dataset\.defensePreview='cancel'/);
  assert.match(source('js/game/17-overlays.js'),/action==='cancel'\)cancelBuild\(\)/);
  assert.match(source('css/camp.css'),/body:has\(#buildBanner\.defense-armed:not\(\[hidden\]\)\) \.defend-dock\.open\{visibility:hidden;pointer-events:none\}/);
});
