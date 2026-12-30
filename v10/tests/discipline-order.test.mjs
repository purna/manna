import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../js/game/08-trials.js',import.meta.url),'utf8');
test('discipline records real camp order and never relabels stamina as order',()=>{
  const person={name:'Nadab',tribe:'Judah',trait:'lazy',hoard:0};
  const offender={index:0,name:person.name,tribe:person.tribe,trait:person.trait,hoard:0};
  const state={faith:70,health:90,stamina:80,score:0,weekly:{tracks:{order:60}},lastReport:{offenders:[offender]}};
  const ctx=vm.createContext({state,people:[person],t:(s,v={})=>Object.entries(v).reduce((r,[k,x])=>r.replaceAll('{'+k+'}',x),s),escapeHtml:s=>String(s),clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),loseWellbeing(){},say(){},updateHud(){},renderReportOffenders(){},Math});
  vm.runInContext(source.slice(source.indexOf('function campDisciplineIcon'),source.indexOf('/* The settled case'))+source.slice(source.indexOf('function disciplineOffender('),source.indexOf('function showReport(')),ctx);
  ctx.disciplineOffender(0,'assign');
  assert.equal(state.weekly.tracks.order,61);assert.equal(state.stamina,79);
  assert.equal(offender.effects.order,1);assert.equal(offender.effects.stamina,-1);
  const html=ctx.campDisciplineEffectsHTML(offender.effects);
  assert.match(html,/Order \+1/);assert.match(html,/Moses’ stamina -1/);assert.doesNotMatch(html,/Energy/);
});
