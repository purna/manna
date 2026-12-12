/* Codemod: wraps remaining static prose in templates/literals at UI sinks
   (textContent/innerHTML/title/... assignments, say(), toast(),
   setAttribute('title'|'aria-label')) with t('...') calls. */
import { readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'acorn';

const SOURCES = [
  ...['01-boot-core','02-engine','03-world','04-state','05-havens','06-encounters','07-time','08-trials','09-gameplay','10-muster','11-survival','12-save','13-draw','14-entities','15-hud','16-input','17-overlays','18-loop','19-muster'].map(f => `js/game/${f}.js`),
  'js/siege.js'
];

const SINK_PROPS = new Set(['textContent','innerHTML','title','placeholder','value','alt','aria-label']);
const isProse = s => /[a-zA-Z]{3}\s*[a-zA-Z]{2}/.test(s) && /[aeiouá]/i.test(s);
const skipRun = s => /[{};]|--|\+=|^=/.test(s);

for (const path of SOURCES){
  let src, ast;
  try { src = readFileSync(path,'utf8'); ast = parse(src, { ecmaVersion:'latest', sourceType:'script', locations:true, allowReturnOutsideFunction:true }); }
  catch (e){ console.error('parse failed', path, e.message); continue; }

  const edits = []; // {start, end, text}
  const ancestors = [];

  const inT = () => ancestors.some(a => a.type === 'CallExpression' && (a.callee.name === 't' || a.callee.property?.name === 't'));
  const sinkDesc = () => {
    for (let i = ancestors.length - 1; i >= 0; i--){
      const a = ancestors[i];
      if (a.type === 'CallExpression' && ['say','toast'].includes(a.callee.name)) return 'call';
      if (a.type === 'AssignmentExpression' && a.operator === '=' && a.left.type === 'MemberExpression'){
        const p = a.left.property?.name ?? a.left.property?.value;
        if (SINK_PROPS.has(p)) return 'assign';
      }
      if (a.type === 'CallExpression' && a.callee.property?.name === 'setAttribute'){
        const arg = a.arguments[0];
        if (arg && arg.type === 'Literal' && ['title','aria-label','placeholder'].includes(arg.value)) return 'attr';
      }
      if (a.type === 'CallExpression' && ['escapeHtml'].includes(a.callee.name)) return null; // not a sink
    }
    return null;
  };

  const q = s => JSON.stringify(s); // JSON string literal, safe embedding

  const descend = node => {
    ancestors.push(node);
    do {
      if (inT()) break;
      const sink = sinkDesc();
      if (!sink) break;
      if (node.type === 'Literal' && typeof node.value === 'string'){
        const v = node.value;
        if (v.trim().length >= 3 && isProse(v) && !skipRun(v) && !/^[\s:#.#[<]/.test(v.trim())){
          edits.push({ start: node.start, end: node.end, text: q(v) });
        }
        break;
      }
      if (node.type === 'TemplateLiteral'){
        // split each quasi by interpolations (\${...} are separate ranges in raw)
        for (const quasi of node.quasis){
          const raw = quasi.value.raw;
          if (!raw || !isProse(raw)) continue;
          // find static segments: split on ${...} appearing literally in raw (nested templates)
          const parts = raw.split(/(\$\{[^]*?\})/g);
          let offset = 0;
          const wraps = [];
          for (const part of parts){
            if (part.startsWith('${')){ offset += part.length; continue; }
            // wrap prose runs between markup tags inside this static part
            const seg = part;
            const runRe = /(?<=>|^)([^<>]*?)(?=<|$)/g;
            let m;
            while ((m = runRe.exec(seg))){
              const run = m[1];
              const trimmed = run.trim();
              if (trimmed.length >= 3 && isProse(trimmed) && !skipRun(trimmed) && !/^\d/.test(trimmed)){
                const innerStart = offset + m.index;
                const lead = run.slice(0, run.indexOf(trimmed));
                const trail = run.slice(run.indexOf(trimmed) + trimmed.length);
                wraps.push({ start: innerStart + lead.length, end: innerStart + run.indexOf(trimmed) + trimmed.length, text: q(trimmed), lead, trail });
              }
            }
            offset += seg.length;
          }
          for (const w of wraps.reverse()){
            edits.push({ start: quasi.start + w.start, end: quasi.start + w.end, text: '${t(' + w.text + ')}' });
          }
        }
        break;
      }
    } while (false);
    for (const k of Object.keys(node)){
      const v = node[k];
      if (Array.isArray(v)) v.forEach(c => { if (c && typeof c.type === 'string') descend(c); });
      else if (v && typeof v.type === 'string') descend(v);
    }
    ancestors.pop();
  };
  descend(ast);

  if (edits.length){
    edits.sort((a,b) => b.start - a.start);
    let out = src;
    for (const e of edits){ out = out.slice(0, e.start) + e.text + out.slice(e.end); }
    writeFileSync(path, out);
    console.log(path, 'wrapped', edits.length);
  }
}
