/* Finds user-facing prose at UI sinks that is NOT passed through t().
   For template literals, each static quasi is tag-masked and the prose
   runs inside it are reported individually, so the output is the exact
   fragment to wrap with ${t('...')} at the call site. */
import { readFileSync } from 'node:fs';
import { parse } from 'acorn';

const SOURCES = [
  ...['01-boot-core','02-engine','03-world','04-state','05-havens','06-encounters','07-time','08-trials','09-gameplay','10-muster','11-survival','12-save','13-draw','14-entities','15-hud','16-input','17-overlays','18-loop','19-muster'].map(f => `js/game/${f}.js`),
  'js/siege.js'
];

const SINK_PROPS = new Set(['textContent','innerHTML','title','placeholder','value','alt','aria-label']);
const found = new Map();

const isProse = s => {
  const x = s.replace(/\$\{[^}]*\}/g, ' ').trim();
  return /[a-zA-Z]{3}\s+[a-zA-Z]{3}/.test(x);
};

for (const path of SOURCES){
  let src, ast;
  try { src = readFileSync(path,'utf8'); ast = parse(src, { ecmaVersion:'latest', sourceType:'script', locations:true, allowReturnOutsideFunction:true }); }
  catch (e){ console.error('parse failed', path, e.message); continue; }

  const ancestors = [];
  const report = (text, node, sinkDesc) => {
    for (const a of ancestors){
      if (a.type === 'CallExpression' && (a.callee.name === 't' || a.callee.property?.name === 't')) return;
      if (a.type === 'CallExpression' && ['say','toast'].includes(a.callee.name)) break;
    }
    let sink = false, desc = '';
    for (let i = ancestors.length - 1; i >= 0; i--){
      const a = ancestors[i];
      if (a.type === 'CallExpression' && ['say','toast'].includes(a.callee.name)){ sink = true; desc = a.callee.name; break; }
      if (a.type === 'AssignmentExpression' && a.operator === '=' && a.left.type === 'MemberExpression'){
        const p = a.left.property?.name ?? a.left.property?.value;
        if (SINK_PROPS.has(p)){ sink = true; desc = '.' + p; break; }
      }
      if (a.type === 'CallExpression' && a.callee.property?.name === 'setAttribute'){
        const arg = a.arguments[0];
        if (arg && arg.type === 'Literal' && ['title','aria-label','placeholder'].includes(arg.value)){ sink = true; desc = 'setAttribute'; break; }
      }
    }
    if (!sink) return;
    const key = text.trim().slice(0, 100);
    if (!found.has(key)) found.set(key, new Set());
    found.get(key).add(`${path}:${node.loc.start.line} [${desc}]`);
  };

  const descend = node => {
    ancestors.push(node);
    if (node.type === 'Literal' && typeof node.value === 'string'){
      if (isProse(node.value)) report(node.value, node, '');
    } else if (node.type === 'TemplateLiteral'){
      for (const q of node.quasis){
        // strip markup tags, keep prose runs
        const prose = q.value.raw
          .replace(/<[^>]*>/g, '\u2464')
          .split('\u2464')
          .map(s => s.replace(/\s+/g,' ').trim())
          .filter(s => s.length >= 8 && isProse(s));
        if (prose.length) report(prose.join(' | '), node, '');
      }
    }
    for (const k of Object.keys(node)){
      const v = node[k];
      if (Array.isArray(v)) v.forEach(c => { if (c && typeof c.type === 'string') descend(c); });
      else if (v && typeof v.type === 'string') descend(v);
    }
    ancestors.pop();
  };
  descend(ast);
}

for (const [text, where] of [...found].sort((a,b) => a[0].localeCompare(b[0]))){
  console.log('•', JSON.stringify(text));
  console.log('   ', [...where].join('  '));
}
console.log('TOTAL unique:', found.size);
