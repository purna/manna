import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
async function setup(){
  const context = createContext({I18N:{locale:'en'},fetch:async path=>({ok:true,json:async()=>JSON.parse(read(path))})});
  context.window=context;
  for(const f of ['data/bundle.js','js/rng.js','js/generator.js','js/engine.js','js/localization.js']) runInContext(read('city-gate/'+f),context);
  const CG=context.CityGate;
  const data=await CG.Generator.withTorahRegister(context.CityGateData);
  await CG.Locale.load(data);
  return {context,CG,data};
}
test('both locale manifests load the nested Judgement catalogue',()=>{
  const manifest=JSON.parse(read('locales/locales.json'));
  for(const lang of ['en','es']){
    assert.ok(manifest[lang].files.includes('judgement/citygate'));
    assert.ok(!manifest[lang].files.includes('citygate'));
    const labels=JSON.parse(read('locales/'+lang+'/judgement/citygate.json'));
    assert.ok(labels['Court at the City Gate']);
  }
});
test('English and Spanish authored content have identical IDs, fields and variant counts',()=>{
  const en=JSON.parse(read('locales/en/judgement/petitions.json'));
  const es=JSON.parse(read('locales/es/judgement/petitions.json'));
  assert.deepEqual(Object.keys(es),Object.keys(en));
  for (const id of Object.keys(en)){
    assert.deepEqual(Object.keys(es[id]),Object.keys(en[id]));
    assert.equal(es[id].examples.length,en[id].examples.length);
    for(const key of Object.keys(en[id])) assert.notDeepEqual(es[id][key],en[id][key]);
  }
});
test('all 1,226 register variants and 30 authored disputes localize without changing saved cases',async()=>{
  const {context,CG,data}=await setup();
  const gen=CG.Generator.create(data);
  const authored=data.templates.filter(t=>t.id.startsWith('torah-'));
  for(const id of [...data.lawRegister.map(l=>l.id),...authored.map(t=>t.id)]){
    const state={seen:{}},rng=CG.RNG.make(id);
    for(let i=0;i<(id.startsWith('torah-')?3:2);i++){
      const c=gen.buildCase({rng,state,round:1,forceTemplateId:id});
      state.seen[c.sig]=[1,1];
      const snapshot=JSON.stringify(c);
      context.I18N.locale='es';
      const text=CG.Locale.text;
      for(const field of ['title','petition','question','hint','witness','rationale','wrongRationale']){
        assert.notEqual(text(c[field]),c[field],id+' '+field);
      }
      for(const option of c.options) assert.notEqual(text(option.label),option.label,id+' '+option.id);
      assert.match(text(c.question),/^¿/);
      assert.doesNotMatch(text(c.petition),/The entry cites|A family has heard|The elders of|The crowd falls silent|A witness who could/);
      assert.equal(JSON.stringify(c),snapshot);
      context.I18N.locale='en';
      assert.equal(text(c.petition),c.petition);
    }
  }
});
test('Spanish register includes every entry with an existing excerpt and retains canonical references',async()=>{
  const {context,CG,data}=await setup();
  context.I18N.locale='es';
  const translated=data.lawRegister.filter(law=>law.excerpt);
  assert.equal(translated.length,611);
  for(const law of translated){
    assert.notEqual(CG.Locale.scripture(law),law.excerpt,law.id);
    assert.ok(CG.Locale.reference(law.reference));
  }
  assert.equal(CG.Locale.reference('Exodus 23:8'),'Éxodo 23:8');
  context.I18N.locale='en';
  assert.equal(CG.Locale.scripture(translated[0]),translated[0].excerpt);
});
test('live verdict labels and interpolated summary copy are reversible',async()=>{
  const {context,CG}=await setup();
  context.I18N.locale='es';
  assert.equal(CG.Locale.text('Correct'),'Correcto');
  assert.equal(CG.Locale.text('Base blessing (tier 1): +5'),'Bendición base (nivel 1): +5');
  assert.equal(CG.Locale.text('Petition 1 of 2 · Year 3, Month 4 · Routine'),'Petición 1 de 2 · Año 3, mes 4 · Habitual');
  context.I18N.locale='en';
  assert.equal(CG.Locale.text('Correct'),'Correct');
});
test('legacy case questions and answer labels localize without changing verdict IDs',async()=>{
  const {context,CG,data}=await setup();
  context.I18N.locale='es';
  const gen=CG.Generator.create(data);
  for (const t of data.templates.filter(t=>!t.id.startsWith('torah-')&&!t.id.startsWith('mitzvah-'))){
    const state={seen:{}},rng=CG.RNG.make(t.id);
    for(let i=0;i<gen.combosOf(t).length*t.frames.length;i++){
      const c=gen.buildCase({rng,state,round:1,forceTemplateId:t.id});
      state.seen[c.sig]=[1,1];
      assert.match(CG.Locale.text(c.question),/^¿/);
      for(const o of c.options) assert.notEqual(CG.Locale.text(o.label),o.label,t.id+' '+o.label);
    }
  }
});

test('the 32 legacy locale files have the same structure as canonical template content',async()=>{
  const {data}=await setup();
  const en=JSON.parse(read('locales/en/judgement/legacy.json')).templates;
  const es=JSON.parse(read('locales/es/judgement/legacy.json')).templates;
  const shape=v=>Array.isArray(v)?v.map(shape):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,shape(x)])):typeof v;
  assert.equal(Object.keys(en).length,32);
  assert.deepEqual(shape(en),shape(es));
  for(const t of data.templates.filter(t=>en[t.id])){
    const e=en[t.id];
    assert.deepEqual(JSON.parse(JSON.stringify(t.titles)),e.titles);
    assert.deepEqual(JSON.parse(JSON.stringify(t.frames)),e.frames);
    assert.equal(t.hint,e.hint);
    assert.equal(t.evidence,e.evidence);
    assert.equal(t.witness,e.witness);
    for(const a of t.axes)for(const o of a.options)for(const key of Object.keys(e.axes[a.id][o.id]))assert.equal(o[key],e.axes[a.id][o.id][key]);
    for(const [id,r] of Object.entries(t.rulings)) {
      assert.equal(r.label,e.rulings[id].label);
      assert.equal(r.summary,e.rulings[id].summary);
    }
    for(let i=0;i<t.rules.length;i++)assert.equal(t.rules[i].rationale,e.rules[i].rationale);
  }
});
test('all 628 legacy variants translate full case text and feedback without changing case identity',async()=>{
  const {context,CG,data}=await setup();
  const gen=CG.Generator.create(data);
  let count=0;
  for (const t of data.templates.filter(t=>!t.id.startsWith('torah-')&&!t.id.startsWith('mitzvah-'))){
    const state={seen:{}},rng=CG.RNG.make(t.id+':full-translation');
    for(let i=0;i<gen.combosOf(t).length*t.frames.length;i++){
      const c=gen.buildCase({rng,state,round:1,forceTemplateId:t.id});
      state.seen[c.sig]=[1,1];
      const snapshot=JSON.stringify(c);
      assert.ok(c.presentation);
      CG.Locale.registerCases([c]);
      context.I18N.locale='es';
      const view=CG.Locale.legacyView(c);
      assert.ok(view,t.id);
      for(const field of ['title','petition','evidence','witness','hint','rationale']){
        assert.notEqual(view[field],c[field],t.id+' '+field);
        assert.equal(CG.Locale.text(c[field]),view[field],t.id+' '+field);
        assert.doesNotMatch(view[field],/\{[@\w]|\b(the|and|with|was|were|witnesses|elders|should|must)\b/i,t.id+' '+field+' '+view[field]);
      }
      assert.match(CG.Locale.text('Evidence note: '+c.evidence),/^Nota sobre las pruebas: /);
      assert.equal(CG.Locale.text('Evidence note: '+c.evidence),'Nota sobre las pruebas: '+view.evidence);
      assert.deepEqual(Array.from(view.options,o=>o.id),Array.from(c.options,o=>o.id));
      for(const o of view.options){
        const orig=c.options.find(x=>x.id===o.id);
        assert.notEqual(o.summary,orig.summary,t.id+' '+o.id);
        assert.notEqual(o.label,orig.label,t.id+' '+o.id);
        assert.doesNotMatch(o.summary+' '+o.label,/\{[@\w]|\b(the|and|with|was|were|witnesses|elders|should|must)\b/i,t.id);
        assert.equal(CG.Locale.text(orig.label),o.label);
        assert.equal(CG.Locale.text(orig.summary),o.summary);
      }
      assert.ok(view.blessing,t.id);
      assert.notEqual(view.blessing.effect,c.blessing.effect,t.id);
      for(const [id,p] of Object.entries(c.penalties)) {
        assert.notEqual(CG.Locale.text(p.title),p.title,t.id+' penalty title '+id);
        assert.notEqual(CG.Locale.text(p.effect),p.effect,t.id+' penalty effect '+id);
      }
      context.I18N.locale='en';
      assert.equal(CG.Locale.text(c.petition),c.petition);
      assert.equal(JSON.stringify(c),snapshot);
      count++;
    }
  }
  assert.equal(count,628);
});
test('saved legacy presentation reconstructs the Spanish case with unchanged answer order and no reroll',async()=>{
  const {context,CG,data}=await setup();
  let save;
  const storage={get:async()=>save&&JSON.parse(save),set:async(_,value)=>{save=JSON.stringify(value);}};
  const e=CG.Engine.create(data,{storage});
  const session=e.startSession({round:1,seed:'translation-regression',cases:2});
  assert.ok(session.cases.every(c=>c.presentation));
  const snapshot=JSON.stringify(session.cases);
  const rebuilt=CG.Engine.create(data,{storage});
  await rebuilt.load();
  const resumed=rebuilt.startSession({round:1,seed:'different'});
  assert.equal(JSON.stringify(resumed.cases),snapshot);
  context.I18N.locale='es';
  CG.Locale.registerCases(resumed.cases);
  for(const c of resumed.cases){
    assert.notEqual(CG.Locale.text(c.petition),c.petition);
    assert.equal(c.correctId,session.cases.find(x=>x.sig===c.sig).correctId);
  }
});
test('full courtroom codex, comparison table and campaign configuration have Spanish display strings',async()=>{
  const {context,CG,data}=await setup();
  const snapshot=JSON.stringify(data);
  context.I18N.locale='es';
  for(const entry of data.codex) for(const key of ['offence','penalty','rationale','category','jurisdiction']){
    assert.notEqual(CG.Locale.text(entry[key]),entry[key],entry.id+' '+key);
  }
  for(const row of data.ane) for(const value of Object.values(row)) assert.notEqual(CG.Locale.text(value),value);
  for(const ep of data.config.epilogues){
    const filled=ep.text.replace(/\{\w+\}/g,'25');
    assert.notEqual(CG.Locale.text(filled),filled,ep.id);
    assert.notEqual(CG.Locale.text(ep.title),ep.title,ep.id);
  }
  for(const pressure of [...data.pools.pressures.bench,data.pools.pressures.optionTag]){
    const filled=pressure.replace('{amt}','7');
    assert.notEqual(CG.Locale.text(filled),filled);
  }
  assert.equal(CG.Locale.text('Standing 65 · Rank Elder'),'Prestigio 65 · Rango Anciano');
  assert.equal(JSON.stringify(data),snapshot);
  context.I18N.locale='en';
  assert.equal(CG.Locale.text(data.codex[0].offence),data.codex[0].offence);
});
test('standalone language switches notify the renderer without changing location or saved data',async()=>{
  const {context,CG}=await setup();
  delete context.I18N;
  let received=[];
  CG.Locale.onChange(lang=>received.push(lang));
  CG.Locale.setLanguage('es');
  assert.equal(CG.Locale.language(),'es');
  assert.equal(CG.Locale.text('Court at the City Gate'),'Tribunal a la puerta de la ciudad');
  CG.Locale.setLanguage('en');
  assert.equal(CG.Locale.text('Court at the City Gate'),'Court at the City Gate');
  assert.deepEqual(received,['es','en']);
});
test('DOM localisation reverses labels and tracks updated tooltip source text without touching IDs',async()=>{
  const {context,CG}=await setup();
  const node={nodeValue:'Open the Codex',parentElement:{closest:()=>null}};
  const attrs={title:'Open the Codex','data-opt':'stable-id'};
  const el={hasAttribute:k=>k in attrs,getAttribute:k=>attrs[k],setAttribute:(k,v)=>{attrs[k]=v;}};
  context.NodeFilter={SHOW_TEXT:4};
  context.document={createTreeWalker:()=>{let first=true;return {nextNode:()=>first?(first=false,node):null};}};
  const root={querySelectorAll:()=>[el]};
  context.I18N.locale='es';
  CG.Locale.localizeTree(root);
  assert.equal(node.nodeValue,'Abrir el códice');
  assert.equal(attrs.title,'Abrir el códice');
  attrs.title='Close the Session';
  CG.Locale.localizeTree(root);
  assert.equal(attrs.title,'Cerrar la sesión');
  context.I18N.locale='en';
  CG.Locale.localizeTree(root);
  assert.equal(node.nodeValue,'Open the Codex');
  assert.equal(attrs.title,'Close the Session');
  assert.equal(attrs['data-opt'],'stable-id');
});
