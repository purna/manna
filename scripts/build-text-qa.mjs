#!/usr/bin/env node
/* Offline editorial review inventory. Reads source only; does not edit localization or saves. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {parse} from 'acorn';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const betaReview=process.argv.includes('--preview-v10');
const version=betaReview?'v10':JSON.parse(fs.readFileSync(path.join(root,'scripts/game-version.json'),'utf8')).version;
const reviewDir=betaReview?path.join(root,'v10/playtest/review'):path.join(root,'examples');
fs.mkdirSync(reviewDir,{recursive:true});
const game=path.join(root,version),read=f=>fs.readFileSync(path.join(game,f),'utf8'),json=f=>JSON.parse(read(f));
const exists=f=>fs.existsSync(path.join(game,f));
const walkDir=f=>!exists(f)?[]:fs.readdirSync(path.join(game,f),{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(d=>d.isDirectory()?walkDir(f+'/'+d.name):[f+'/'+d.name]);
const hash=x=>createHash('sha256').update(String(x)).digest('hex').slice(0,24);
const rows=new Map(),lookup=new Map(),manifest=json('locales/locales.json'),activeFiles=new Set(manifest.en.files.map(f=>f+'.json'));
const group=f=>/judgement|city-gate/.test(f)?'Judgements & law':/events/.test(f)?'Story & timeline':/lore/.test(f)?'Location & foe lore':/havens|market/.test(f)?'Tribe help & trade':/muster|camp/.test(f)?'Camp & crews':/encounters|siege|raid|attack/.test(f)?'Battle & defence':/journey|route|location|world|map/.test(f)?'Journey & geography':/weekly|report/.test(f)?'Reports':/survival|food/.test(f)?'Survival':/tutorial|trials/.test(f)?'Tutorials & trials':/save|reading|setting/.test(f)?'Settings & access':'Menus & game UI';
const books='Genesis|Génesis|Gen|Gn|Exodus|Éxodo|Exod|Ex|Éx|Leviticus|Levítico|Lev|Lv|Numbers|Números|Num|Nm|Deuteronomy|Deuteronomio|Deut|Dt|Joshua|Josué|Josh|Jos|Judges|Jueces|Judg|Jue|Psalms|Psalm|Salmos|Ps|Sal|Hebrews|Hebreos|Heb|Acts|Hechos|Matthew|Mateo|Matt|Romans|Romanos|Rom|John|Juan|Jhn|Luke|Lucas|Mark|Marcos|1 Chronicles|2 Chronicles|1 Samuel|2 Samuel|1 Kings|2 Kings|1 Corinthians|2 Corinthians|1 Corintios|2 Corintios';
const refRE=new RegExp('(?:^|[^\\p{L}])('+books+')\\.?\\s+(\\d{1,3})(?::(\\d{1,3}))?(?:\\s*[-–—]\\s*(\\d{1,3})(?::(\\d{1,3}))?)?','giu');
function references(s){return [...String(s||'').matchAll(refRE)].map(m=>m[1]+' '+m[2]+(m[3]?':'+m[3]:'')+(m[4]?'-'+m[4]+(m[5]?':'+m[5]:''):''));}
// Explicit citation fields can omit a repeated book name after a semicolon.
 // Keep each complete range (including comma-separated verses) in its link.
function explicitReferences(value){
 const raw=String(value||'').trim();
 const full=new RegExp('^('+books+')\\.?\\s+([0-9: ,–—-]+)$','iu');
 let book='';const result=[];
 for(const section of raw.split(/;| · /)){
  const part=section.trim(),m=part.match(full);
  if(m){book=m[1];result.push(book+' '+m[2].trim());}
  else if(book&&/^[0-9: ,–—-]+$/.test(part))result.push(book+' '+part);
  else result.push(...references(part));
 }
 return result;
}
function add({source,key,en=null,es=null,category=group(source),kind='Catalogue',reference=[],context='',idKey,aliases=[],fallback=false}){
 if(typeof en!=='string')en=null;if(typeof es!=='string')es=null;if(!(en?.trim()||es?.trim()))return null;
 const id=hash(idKey||source+'\0'+key);
 const ref=[...new Set([...reference,...references(en),...references(es)])].filter(Boolean);
 const item={id,source,key,category,kind,en,es,reference:ref,sources:[source,...aliases],context,fallback};
 item.fingerprint=hash(JSON.stringify([en,es,ref]));const a=rows.get(id);if(a){a.sources=[...new Set([...a.sources,...item.sources])];a.reference=[...new Set([...a.reference,...ref])];return a;}
 rows.set(id,item);return item;
}
function register(key,row){if(!key||!row)return;const items=lookup.get(key)||[];if(!items.includes(row))items.push(row);lookup.set(key,items);}
function flatten(obj,p=[]){
 if(typeof obj==='string')return [[p,obj]];
 if(!obj||typeof obj!=='object')return [];
 return Object.entries(obj).flatMap(([key,v])=>flatten(v,[...p,key]));
}
const keyPath=p=>p.map(k=>String(k).replaceAll('~','~0').replaceAll('/','~1')).join('/');
const values=new Map(),catalogueFiles=[];
for(const lang of ['en','es']){
 for(const f of manifest[lang].files){
  const src='locales/'+lang+'/'+f+'.json';if(!exists(src))continue;
  for(const [k,v] of Object.entries(json(src)))if(typeof v==='string'){
   const old=values.get(k)||{};old[lang]=v;values.set(k,old);
  }
 }
}
const storyRef={};
for(const f of walkDir('locales/events/en').filter(x=>x.endsWith('.json'))){
 for(const [k,v] of Object.entries(json(f)))if(k.endsWith('.reference'))storyRef[k.slice(0,-10)]=v;
}
function contextRefs(obj,p){
 let cur=obj;const refs=[];
 for(const segment of p){
  if(!cur||typeof cur!=='object')break;
  for(const k of ['reference','reading','scripture','blessing','citation','citations']){
   const x=cur[k];if(typeof x==='string')refs.push(...explicitReferences(x));else if(Array.isArray(x))refs.push(...x.flatMap(explicitReferences));
  }
  cur=cur[segment];
 }
 return [...new Set(refs)];
}
const courtTranslations={};
// These ES-only court dictionaries use English text as the source key.
for(const f of ['ui','codex'])Object.assign(courtTranslations,json('locales/es/judgement/'+f+'.json'));
const files= new Set(['en','es'].flatMap(lang=>walkDir('locales/'+lang).filter(f=>f.endsWith('.json')).map(f=>f.slice(('locales/'+lang+'/').length))));
for(const f of [...files].sort()){
 if(f==='judgement/scripture.json')continue; // matched to the actual EN excerpt below
 const e='locales/en/'+f,s='locales/es/'+f,E=exists(e)?json(e):{},S=exists(s)?json(s):{};
 const sourceKeys= new Map([...flatten(E),...flatten(S)].map(([p])=>[keyPath(p),p]));
 const get=(o,p)=>p.reduce((x,k)=>x?.[k],o);
 for(const [key,p] of sourceKeys){
  let en=get(E,p),es=get(S,p);
  const explicitESOnly=/^judgement\/(?:ui|codex)\.json$/.test(f);
  if(en==null&&explicitESOnly)en=p[0];
  const row=add({source:e,key:p.length===1?p[0]:key,en,es,category:group(f),kind:activeFiles.has(f)?'Active locale':'Court locale',reference:contextRefs(E,p),aliases:exists(s)?[s]:[],context:explicitESOnly?'English source is the dictionary key.':'',fallback:es==null});
  if(row&&typeof en==='string'&&typeof es==='string')courtTranslations[en]=es;
  if(row&&p.length===1&&activeFiles.has(f)){
   // Manifest order decides the actual UI text. Preserve raw domain values
   // for editing while showing the resolved runtime wording in the cards.
   const resolved=values.get(p[0])||{};
   row.sourceEn=row.en;row.sourceEs=row.es;
   row.en=resolved.en??p[0];row.es=resolved.es??null;
   row.overridden=(row.sourceEn!==row.en||row.sourceEs!==row.es);
   row.fallback=row.es==null;
   if(row.overridden)row.context+=(row.context?' ':'')+'This domain value differs from the active manifest result; the side-by-side text below is the resolved display value.';
  }
  if(p.length===1){register(p[0],row);register(en,row);}
 }
 catalogueFiles.push(...[e,s].filter(exists));
}
const annual=new Set([...walkDir('locales/events/en'),...walkDir('locales/events/es')].filter(f=>f.endsWith('.json')).map(f=>path.basename(f)));
for(const f of [...annual].sort().concat(['legacy-monolith'])){
 const e=f==='legacy-monolith'?'locales/events/en.json':'locales/events/en/'+f;
 const s=f==='legacy-monolith'?'locales/events/es.json':'locales/events/es/'+f;
 const E=exists(e)?json(e):{},S=exists(s)?json(s):{};
 for(const k of new Set([...Object.keys(E),...Object.keys(S)])){
  const pref=k.split('.').slice(0,2).join('.');
  const row=add({source:e,key:k,en:E[k],es:S[k],category:f==='legacy-monolith'?'Archive & worksheet':'Story & timeline',kind:f==='legacy-monolith'?'Legacy event snapshot':'Annual event locale',aliases:exists(s)?[s]:[],reference:explicitReferences(storyRef[pref]),context:f==='legacy-monolith'?'Legacy monolith; runtime loads common and annual files.':''});
  if(f!=='legacy-monolith')register(k,row);
 }
 catalogueFiles.push(...[e,s].filter(exists));
}
function sourceText(en,source,key,{category=group(source),reference=[],context='',kind='Authored data',known=false}={}){
 if(typeof en!=='string'||!en.trim())return;
 const refs=lookup.get(en)||[];
 const actual=refs.filter(r=>r.category!=='Archive & worksheet');
 if(actual.length&&kind!=='Scripture excerpt'){
  for(const row of actual){row.sources=[...new Set([...row.sources,source+' · '+key])];row.reference=[...new Set([...row.reference,...reference])];if(!row.context)row.context=context;}
  return actual[0];
 }
 const es=values.get(en)?.es??courtTranslations[en]??(known?en:null);
 return add({source,key,en,es,kind,category,reference,context,fallback:es==null});
}
const sourceFiles=[];
for(const f of ['js/lore/locations.json','js/lore/foes.json','js/tribes.json','js/location-map.json','js/journey-geography.json','js/locations-route.json']){
 if(!exists(f))continue;sourceFiles.push(f);const data=json(f);
 for(const [p,text] of flatten(data)){
  const field=p.filter(x=>!/^[0-9]+$/.test(x)).at(-1);
  if(!['name','also','scripture','region','summary','history','title','intro','description','epithet','blessing','note','label','text','reference','reading','caption','detail'].includes(field))continue;
  let ctx=data;const segments=[];for(const part of p){segments.push(ctx?.[part]?.id||part);ctx=ctx?.[part];}
  sourceText(text,f,segments.join('/'),{reference:contextRefs(data,p),known:/^(name|region|scripture|blessing|reference|reading)$/.test(field)});
 }
}
// Generated route summaries are actual runtime geography data, not only
// literal candidates. Keep stable halt IDs and attach the matching lore ref.
if(exists('js/locations-route.js')){
 const routeCtx=vm.createContext({});routeCtx.window=routeCtx;
 vm.runInContext(read('js/locations-route.js'),routeCtx);
 const lore=new Map(json('js/lore/locations.json').locations.map(x=>[x.id,x]));
 for(const halt of routeCtx.MANNA_ROUTE?.halts||[]){
  for(const field of ['name','region','summary']){
   const text=halt[field];if(typeof text!=='string')continue;
   sourceText(text,'js/locations-route.js','halts/'+halt.id+'/'+field,{category:'Journey & geography',reference:explicitReferences(lore.get(halt.id)?.scripture),context:'Generated route halt; edit the corresponding example location and regenerate if necessary.',known:field!=='summary'});
  }
 }
}
const scriptureES=json('locales/es/judgement/scripture.json'),lawIds=new Set();
for(const f of walkDir('city-gate/data/laws').filter(x=>x.endsWith('.json'))){
 sourceFiles.push(f);const data=json(f);
 for(const law of data.laws||[]){
  const reference=[law.reading||law.reference];lawIds.add(law.id);
  add({source:f,key:law.id+'/excerpt',en:law.excerpt,es:scriptureES[law.id],category:'Scripture excerpts',kind:'Scripture excerpt',reference,context:'KJV / Reina-Valera (runtime labels). Source-index reference: '+law.reference+'; reading: '+(law.reading||law.reference),aliases:['locales/es/judgement/scripture.json · '+law.id]});
  for(const k of ['reading','reference'])sourceText(law[k],f,law.id+'/'+k,{reference,known:true,category:'Scripture excerpts'});
  for(const ex of law.examples||[])sourceText(ex.question,f,law.id+'/examples/'+ex.id+'/question',{reference,category:'Judgements & law'});
 }
 // Other authored legal petition fields, if present.
 for(const [p,v] of flatten(data)){
  if(p[0]==='laws')continue;const field=p.filter(x=>!/^[0-9]+$/.test(x)).at(-1);
  if(/^(title|question|reason|wrongReason|description|summary|rationale|text|citation|citations|scripture|reference|label|hint|prompt|examples|ruling|alternative|penalty|effect)$/.test(field))sourceText(v,f,keyPath(p),{reference:contextRefs(data,p),category:'Judgements & law'});
 }
}
for(const [key,es] of Object.entries(scriptureES))if(!lawIds.has(key))add({source:'locales/es/judgement/scripture.json',key,es,category:'Scripture excerpts',kind:'Unmatched Scripture entry'});
catalogueFiles.push('locales/es/judgement/scripture.json');
// The canonical court bundle carries wording, data pools and legacy choices.
// Named structural templates are represented here, not every random interpolation.
const c=vm.createContext({});c.window=c;vm.runInContext(read('city-gate/data/bundle.js'),c);
const data=c.CityGateData;
sourceFiles.push('city-gate/data/bundle.js');
for(const [p,v] of flatten(data)){
 const field=p.filter(x=>!/^[0-9]+$/.test(x)).at(-1);
 if(p[0]!=='pools'&&!/^(offence|category|jurisdiction|penalty|citations|rationale|dimension|ane|mosaic|titles|frames|evidence|witness|hint|text|ev|w|label|summary|question|questions|wrongRationale|title|effect|name|description|openers|closers|intro)$/.test(field))continue;
 if(!/\p{L}/u.test(v)||/^(m|f|[a-z]+-[a-z]+)$/.test(v))continue;
 const key=p.map((k,i)=>i===1&&Array.isArray(data[p[0]])?(data[p[0]][k]?.id||k):k).join('/');
 sourceText(v,'city-gate/data/bundle.js',key,{reference:contextRefs(data,p),category:'Judgements & law',known:p[0]==='pools'});
}
const decode=s=>s.replace(/&(?:amp|quot|apos|#39|#x27|lt|gt|nbsp);/g,k=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&#39;':"'",'&#x27;':"'",'&lt;':'<','&gt;':'>','&nbsp;':' '})[k]);
const clean=s=>decode(s).replace(/\s+/g,' ').trim();
const prose=s=>/\p{L}/u.test(s)&&s.length>=2&&!/^(?:https?:|file:|[.#][\w-]+$|[\w-]+\.(?:js|css|json|png|svg|woff2|mp3|glb)$|[#0-9a-f]{6,8}$)/i.test(s);
function candidate(en,source,line,context='Potential hard-coded UI text; review context at source.',reference=[]){
 en=clean(en);if(!prose(en)||en.length>5000)return;
 const rowlist=lookup.get(en)||[];
 if(rowlist.some(r=>r.category!=='Archive & worksheet')){
  for(const r of rowlist.filter(r=>r.category!=='Archive & worksheet')){if(!r.sources.includes(source+':'+line))r.sources.push(source+':'+line);r.reference=[...new Set([...r.reference,...reference])];}
  return;
 }
 const row=add({source,key:en,en,es:values.get(en)?.es??courtTranslations[en],category:group(source),kind:'Source-only candidate',context,reference,aliases:[source+':'+line],idKey:'candidate\0'+source+'\0'+en,fallback:true});
 register(en,row);
}
function htmlCandidates(src,source,line=1){
 // Ignore embedded script/style and tag markup. Capture visible text and accessibility attributes.
 const blank=m=>m.replace(/[^\n]/g,' ');
 const safe=src.replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,blank).replace(/<!--[\s\S]*?-->/g,blank);
 for(const m of safe.matchAll(/\b(?:data-i18n(?:-title|-aria)?|aria-label|title|placeholder|alt)\s*=\s*(["'])([\s\S]*?)\1/g))candidate(m[2],source,line+safe.slice(0,m.index).split('\n').length-1);
 for(const m of safe.matchAll(/(?:^|>)([^<>]+)(?=<|$)/g))if(m[1].trim()&&!/^\s*<!doctype/i.test(m[1]))candidate(m[1],source,line+safe.slice(0,m.index).split('\n').length-1);
}
htmlCandidates(read('index.html'),'index.html');sourceFiles.push('index.html');
htmlCandidates(read('city-gate/fragment.js').match(/\x60([\s\S]*)\x60/)?.[1]||'','city-gate/fragment.js');sourceFiles.push('city-gate/fragment.js');
const scripts=[...new Set([...walkDir('js/game').filter(f=>f.endsWith('.js')),'js/siege.js','js/weekly.js','js/locations-route.js','js/journey-geography.js','js/location-map.js','city-gate/js/ui.js','city-gate/js/boot.js','city-gate/js/generator.js','city-gate/js/engine.js','city-gate/js/walkthrough.js'])].filter(exists);
const sinkProps=new Set(['textContent','innerText','innerHTML','title','placeholder','alt','aria-label']);
const authoredProps=new Set(['description','summary','history','scripture','reference','intro','text','title','prompt','hint','label','message','note','question','rationale','tooltip','name','caption','blessing','verse','verseRef','trial','prayer','reveal']);
const calls=new Set(['t','say','toast','notify','confirm','alert','foodSentence','text','fillText','strokeText']);
const getMember=n=>n?.name??n?.property?.name??n?.property?.value;
function strings(n){
 if(!n)return[];
 if(n.type==='Literal'&&typeof n.value==='string')return[n.value];
 if(n.type==='TemplateLiteral'&&!n.expressions.length)return[n.quasis[0].value.cooked];
 if(n.type==='ConditionalExpression')return[...strings(n.consequent),...strings(n.alternate)];
 return[];
}
const scanErrors=[];
for(const source of scripts){
 sourceFiles.push(source);const src=read(source);let ast;
 try{ast=parse(src,{ecmaVersion:'latest',sourceType:'module',locations:true});}catch(e){scanErrors.push(source+': '+e.message);continue;}
 function visit(n,chain=[]){
  if(!n||typeof n.type!=='string')return;
  if(n.type==='CallExpression'&&calls.has(getMember(n.callee))){
   for(const arg of n.arguments.slice(0,getMember(n.callee)==='foodSentence'?2:1))for(const text of strings(arg))candidate(text,source,n.loc.start.line,'Translation or visible-text call.');
  }
  if(n.type==='Literal'&&typeof n.value==='string'||n.type==='TemplateLiteral'){
   const inT=chain.some(x=>x.type==='CallExpression'&&getMember(x.callee)==='t');
   const visible=chain.some(x=>x.type==='AssignmentExpression'&&sinkProps.has(getMember(x.left))||x.type==='CallExpression'&&(['setAttribute','insertAdjacentHTML','write'].includes(getMember(x.callee))||calls.has(getMember(x.callee)))||x.type==='Property'&&authoredProps.has(getMember(x.key)));
   const texts=n.type==='Literal'?[n.value]:n.quasis.map(q=>q.value.cooked||'');
   const refs=[...new Set(chain.filter(x=>x.type==='ObjectExpression').slice(-2).flatMap(obj=>obj.properties.flatMap(p=>/^(?:verseRef|reference|scripture|citation|reading)$/.test(getMember(p.key))?strings(p.value).flatMap(references):[])))];
   if(!inT)for(const value of texts){
    if(/<\/?[a-z][\s\S]*?>/i.test(value)){
     if(visible||/<(?:button|option|h[1-6]|label|p|strong|span|li|a)\b/i.test(value))htmlCandidates(value,source,n.loc.start.line);
    }else if(visible||/\p{L}{2}\s+\p{L}{2}/u.test(value)&&!/[{};=]|\b(?:function|const|var|let|return)\b/.test(value)){
     candidate(value,source,n.loc.start.line,visible?'UI assignment or authored-text candidate.':'Literal prose candidate; verify whether displayed.',refs);
    }
   }
  }
  for(const [key,value] of Object.entries(n)){if(['loc','start','end'].includes(key))continue;if(Array.isArray(value))value.forEach(x=>visit(x,[...chain,n]));else if(value?.type)visit(value,[...chain,n]);}
 }
 visit(ast);
}
for(const f of walkDir('locales/fragments').filter(f=>f.endsWith('.json'))){
 catalogueFiles.push(f);
 for(const [key,v] of Object.entries(json(f))){
  // The worksheet contains SVG and raw code fragments: retain actual visible prose, not drawing paths.
  const parts=key.replace(/<[^>]*>/g,' ').split(/\n/).map(clean).filter(x=>/\p{L}{2}\s+\p{L}{2}/u.test(x)&&!/[{}=]|stroke-width|viewBox/.test(x));
  if(parts.length)add({source:f,key,en:parts.join(' '),category:'Archive & worksheet',kind:'Fragment worksheet',context:'Extraction worksheet, not loaded by game; review runtime source before editing.'});
 }
}
const ordered=[...rows.values()].map(r=>{
 const marks=[];if(r.overridden)marks.push('Domain value overridden (check source)');if(!r.en?.trim())marks.push('English missing');if(!r.es?.trim())marks.push('Spanish missing / fallback');
 if(r.en&&r.es&&r.en===r.es&&/\p{L}{2}\s+\p{L}{2}/u.test(r.en)&&!references(r.en).includes(r.en))marks.push('Identical EN/ES (check)');
 const tokens=s=>[...new Set((s||'').match(/\{[@\w][^{}]*\}/g)||[])].sort().join('|');
 if(r.en&&r.es&&tokens(r.en)!==tokens(r.es))marks.push('Placeholder mismatch (check)');
 r.issues=marks;r.fingerprint=hash(JSON.stringify([r.en,r.es,r.reference]));return r;
}).sort((a,b)=>a.category.localeCompare(b.category)||a.source.localeCompare(b.source)||a.key.localeCompare(b.key));
const payload={version,generated:new Date().toISOString(),rows:ordered,coverage:{catalogueFiles:[...new Set(catalogueFiles)].sort(),sourceFiles:[...new Set(sourceFiles)].sort(),scanErrors,lawExcerpts:lawIds.size,method:'Bilingual catalogue leaves, canonical data and curated literal/markup candidates from the runtime. Includes annual story and legacy copies. Dynamic combinations are represented by templates; the dialogue reviewer covers rendered structural case variants. Technical literals may be present; computed values, image text and every possible interpolated name are not exhaustively enumerated. Source references are candidates, not proof of verification.'}};
const template=fs.readFileSync(path.join(root,'scripts/text-qa-template.html'),'utf8');
const safe=JSON.stringify(payload).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
fs.writeFileSync(path.join(reviewDir,'text-qa.html'),template.replace('/*__MANNA_TEXT_QA__*/',()=>safe));
// Separate RTL Hebrew review, retaining the English/Spanish inventory and IDs.
 // Hebrew source absence must never be disguised by English runtime fallback.
const heFiles=walkDir('locales/he').filter(f=>f.endsWith('.json'));
const heEvents=[...walkDir('locales/events/he').filter(f=>f.endsWith('.json')),...(exists('locales/events/he.json')?['locales/events/he.json']:[])];
const heCatalogue=new Map([...heFiles,...heEvents].map(f=>[f,json(f)]));
const heEffective=new Map();
for(const domain of (manifest.he?.files||manifest.en.files)){
 const f='locales/he/'+domain+'.json';
 for(const [k,v] of Object.entries(heCatalogue.get(f)||{}))if(typeof v==='string')heEffective.set(k,{value:v,file:f});
}
// Court UI dictionaries use the original English as their key, unlike nested court catalogues.
const heCourt=new Map();
for(const f of ['locales/he/judgement/ui.json','locales/he/judgement/codex.json']){
 for(const [k,v] of Object.entries(heCatalogue.get(f)||{}))if(typeof v==='string')heCourt.set(k,{value:v,file:f});
}
function atPath(obj,key){
 if(!obj)return undefined;
 if(typeof obj[key]==='string')return obj[key];
 return key.split('/').map(x=>x.replaceAll('~1','/').replaceAll('~0','~')).reduce((o,k)=>o?.[k],obj);
}
const heRows=ordered.map(r=>{
 let value=null,file=null,domainValue=null,heReference=null;
 if(r.kind==='Scripture excerpt'){
  file='locales/he/judgement/scripture.json';
  value=heCatalogue.get(file)?.[r.key.split('/')[0]];
  heReference=heCatalogue.get('locales/he/judgement/scripture-references.json')?.[r.key.split('/')[0]] || null;
 }else if(r.source.startsWith('locales/events/en')){
  file=r.source.replace('locales/events/en','locales/events/he');
  value=atPath(heCatalogue.get(file),r.key);
 }else if(r.source.startsWith('locales/en/')){
  file=r.source.replace('locales/en/','locales/he/');
  domainValue=atPath(heCatalogue.get(file),r.key);
  value=domainValue;
  if(r.kind==='Active locale'&&heEffective.has(r.key)){
   const entry=heEffective.get(r.key);value=entry.value;file=entry.file;
  }
 }else{
  const entry=heEffective.get(r.en)||heCourt.get(r.en);
  if(entry){value=entry.value;file=entry.file;}
 }
 if(typeof value!=='string'||!value.trim())value=null;
 const tags=[];
 if(!r.en?.trim())tags.push('English missing');
 if(value==null)tags.push('Hebrew missing / fallback');
 if(value&&!/\p{Script=Hebrew}/u.test(value)&&/\p{L}{2}\s+\p{L}{2}/u.test(r.en||''))tags.push('Hebrew script absent (check)');
 const tokens=s=>[...new Set((s||'').match(/\{[@\w][^{}]*\}/g)||[])].sort().join('|');
 if(r.en&&value&&tokens(r.en)!==tokens(value))tags.push('Placeholder mismatch (check)');
 const sources=[...r.sources];if(file&&heCatalogue.has(file))sources.push(file);
 return {...r,he:value,heReference,sourceHe:typeof domainValue==='string'?domainValue:null,heSource:file,sources:[...new Set(sources)],issues:tags,fingerprint:hash(JSON.stringify([r.en,value,r.reference,heReference]))};
});
const hePayload={...payload,rows:heRows,coverage:{...payload.coverage,catalogueFiles:[...new Set([...payload.coverage.catalogueFiles,...heFiles,...heEvents])].sort(),heFiles:heFiles.length+heEvents.length,heRecorded:heRows.filter(r=>r.he).length,heScript:heRows.filter(r=>r.he&&/\p{Script=Hebrew}/u.test(r.he)).length,heActive:heRows.filter(r=>r.kind==='Active locale').length,heActiveRecorded:heRows.filter(r=>r.kind==='Active locale'&&r.he).length,heExcerpts:heRows.filter(r=>r.kind==='Scripture excerpt'&&r.he).length}};
const heTemplate=fs.readFileSync(path.join(root,'scripts/text-qa-he-template.html'),'utf8');
const heSafe=JSON.stringify(hePayload).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
fs.writeFileSync(path.join(reviewDir,'text-qa-he.html'),heTemplate.replace('/*__MANNA_TEXT_QA__*/',()=>heSafe));
console.log('Hebrew text QA:',hePayload.coverage.heRecorded,'recorded values;',hePayload.coverage.heScript,'with Hebrew script;',hePayload.coverage.heExcerpts,'Scripture fields;',hePayload.coverage.heFiles,'Hebrew catalogue files.');

{
// Separate RTL Arabic review, retaining the English/Spanish inventory and IDs.
 // Arabic source absence must never be disguised by English runtime fallback.
const arFiles=walkDir('locales/ar').filter(f=>f.endsWith('.json'));
const arEvents=[...walkDir('locales/events/ar').filter(f=>f.endsWith('.json')),...(exists('locales/events/ar.json')?['locales/events/ar.json']:[])];
const arCatalogue=new Map([...arFiles,...arEvents].map(f=>[f,json(f)]));
const arEffective=new Map();
for(const domain of (manifest.ar?.files||manifest.en.files)){
 const f='locales/ar/'+domain+'.json';
 for(const [k,v] of Object.entries(arCatalogue.get(f)||{}))if(typeof v==='string')arEffective.set(k,{value:v,file:f});
}
// Court UI dictionaries use the original English as their key, unlike nested court catalogues.
const arCourt=new Map();
for(const f of ['locales/ar/judgement/ui.json','locales/ar/judgement/codex.json']){
 for(const [k,v] of Object.entries(arCatalogue.get(f)||{}))if(typeof v==='string')arCourt.set(k,{value:v,file:f});
}
const arRows=ordered.map(r=>{
 let value=null,file=null,domainValue=null,arReference=null;
 if(r.kind==='Scripture excerpt'){
  file='locales/ar/judgement/scripture.json';
  value=arCatalogue.get(file)?.[r.key.split('/')[0]];
  arReference=arCatalogue.get('locales/ar/judgement/scripture-references.json')?.[r.key.split('/')[0]] || null;
 }else if(r.source.startsWith('locales/events/en')){
  file=r.source.replace('locales/events/en','locales/events/ar');
  value=atPath(arCatalogue.get(file),r.key);
 }else if(r.source.startsWith('locales/en/')){
  file=r.source.replace('locales/en/','locales/ar/');
  domainValue=atPath(arCatalogue.get(file),r.key);
  value=domainValue;
  if(r.kind==='Active locale'&&arEffective.has(r.key)){
   const entry=arEffective.get(r.key);value=entry.value;file=entry.file;
  }
 }else{
  const entry=arEffective.get(r.en)||arCourt.get(r.en);
  if(entry){value=entry.value;file=entry.file;}
 }
 if(typeof value!=='string'||!value.trim())value=null;
 const tags=[];
 if(!r.en?.trim())tags.push('English missing');
 if(value==null)tags.push('Arabic missing / fallback');
 if(value&&!/\p{Script=Arabic}/u.test(value)&&/\p{L}{2}\s+\p{L}{2}/u.test(r.en||''))tags.push('Arabic script absent (check)');
 const tokens=s=>[...new Set((s||'').match(/\{[@\w][^{}]*\}/g)||[])].sort().join('|');
 if(r.en&&value&&tokens(r.en)!==tokens(value))tags.push('Placeholder mismatch (check)');
 const sources=[...r.sources];if(file&&arCatalogue.has(file))sources.push(file);
 return {...r,ar:value,arReference,sourceAr:typeof domainValue==='string'?domainValue:null,arSource:file,sources:[...new Set(sources)],issues:tags,fingerprint:hash(JSON.stringify([r.en,value,r.reference,arReference]))};
});
const arPayload={...payload,rows:arRows,coverage:{...payload.coverage,catalogueFiles:[...new Set([...payload.coverage.catalogueFiles,...arFiles,...arEvents])].sort(),arFiles:arFiles.length+arEvents.length,arRecorded:arRows.filter(r=>r.ar).length,arScript:arRows.filter(r=>r.ar&&/\p{Script=Arabic}/u.test(r.ar)).length,arActive:arRows.filter(r=>r.kind==='Active locale').length,arActiveRecorded:arRows.filter(r=>r.kind==='Active locale'&&r.ar).length,arExcerpts:arRows.filter(r=>r.kind==='Scripture excerpt'&&r.ar).length}};
const arTemplate=fs.readFileSync(path.join(root,'scripts/text-qa-ar-template.html'),'utf8');
const arSafe=JSON.stringify(arPayload).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
fs.writeFileSync(path.join(reviewDir,'text-qa-ar.html'),arTemplate.replace('/*__MANNA_TEXT_QA__*/',()=>arSafe));
console.log('Arabic text QA:',arPayload.coverage.arRecorded,'recorded values;',arPayload.coverage.arScript,'with Arabic script;',arPayload.coverage.arExcerpts,'Scripture fields;',arPayload.coverage.arFiles,'Arabic catalogue files.');
}
console.log('Text QA:',ordered.length,'rows;',lawIds.size,'Scripture excerpts;',catalogueFiles.length,'catalogue files;',sourceFiles.length,'source files;',scanErrors.length,'scan errors.');
