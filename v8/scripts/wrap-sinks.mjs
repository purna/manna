/* Codemod: wraps remaining static prose at UI sinks with t('...') calls.
   - Literals: only direct arguments of say()/toast() (selectors, attribute
     names and other API strings are left alone).
   - Template quasis: prose runs between markup tags, only in quasis whose
     tags are balanced (never inside an incomplete tag or attribute). */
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

  const edits = [];
  const ancestors = [];

  const inT = () => ancestors.some(a => a.type === 'CallExpression' && (a.callee.name === 't' || a.callee.property?.name === 't'));
  const sinkKind = () => {
    for (let i = ancestors.length - 1; i >= 0; i--){
      const a = ancestors[i];
      if (a.type === 'CallExpression' && ['say','toast'].includes(a.callee.name)) return 'call';
      if (a.type === 'AssignmentExpression' && a.operator === '=' && a.left.type === 'MemberExpression'){
        const p = a.left.property?.name ?? a.left.property?.value;
        if (SINK_PROPS.has(p)) return 'assign';
      }
      if (a.type === 'CallExpression' && a.callee.name === 'escapeHtml') return null;
    }
    return null;
  };
  const q = s => JSON.stringify(s);

  const descend = node => {
    ancestors.push(node);
    do {
      if (inT()) break;
      const sink = sinkKind();
      if (!sink) break;

      if (node.type === 'Literal' && typeof node.value === 'string'){
        // walk up: literal may sit inside a conditional/binary chain whose
        // root is a direct say()/toast() argument or the sink assignment
        let idx = ancestors.length - 2, root = null, ok = true;
        for (; idx >= 1; idx--){
          const a = ancestors[idx];
          if (a.type === 'ConditionalExpression' || a.type === 'BinaryExpression' || a.type === 'ParenthesizedExpression') continue;
          if (a.type === 'TemplateLiteral'){
            // pass through only when the literal sits in an interpolation,
            // not in static quasi text
            const inQuasi = a.quasis?.some(qz => node.start >= qz.start && node.end <= qz.end);
            if (!inQuasi) continue;
            root = a; break;
          }
          root = a; break;
        }
        // ONLY say()/toast() chains: assignment conditionals also carry
        // logic strings (comparison values) that must never be wrapped.
        const isSayChain = root && root.type === 'CallExpression' && ['say','toast'].includes(root.callee.name);
        if (isSayChain){
          const v = node.value;
          if (v.trim().length >= 3 && isProse(v) && !skipRun(v)){
            edits.push({ start: node.start, end: node.end, text: 't(' + q(v) + ')' });
          }
        }
        break;
      }

      if (node.type === 'TemplateLiteral'){
        for (const quasi of node.quasis){
          const raw = quasi.value.raw;
          if (!raw || !isProse(raw)) continue;
          // tag balance guard: skip quasis that open or close a tag mid-way
          const opens = (raw.match(/</g) || []).length, closes = (raw.match(/>/g) || []).length;
          if (opens !== closes) continue;
          if (/^["'=]/.test(raw.trim()) || /["'=]$/.test(raw.trim())) continue;
          if (skipRun(raw)) continue;
          // wrap prose runs between complete tags
          const runRe = /(?<=>|^)([^<>]+?)(?=<|$)/g;
          let m, lastPos = -1;
          while ((m = runRe.exec(raw))){
            if (runRe.lastIndex === lastPos){ runRe.lastIndex++; continue; }
            lastPos = runRe.lastIndex;
            const run = m[1];
            const trimmed = run.trim();
            if (trimmed.length < 3 || !isProse(trimmed) || skipRun(trimmed) || /^\d/.test(trimmed)) continue;
            if (/^[\s:#.#[<]/.test(trimmed)) continue;
            if (run.includes('"') || run.includes('=')) continue;
            const innerStart = m.index + run.indexOf(trimmed);
            edits.push({ start: quasi.start + innerStart, end: quasi.start + innerStart + trimmed.length, text: '${t(' + q(trimmed) + ')}' });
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
    // drop overlapping edits (keep the first/largest)
    edits.sort((a,b) => a.start - b.start || b.end - a.end);
    const clean = [];
    let lastEnd = -1;
    for (const e of edits){
      if (e.start < lastEnd) continue;
      if (e.start === e.end) continue;
      clean.push(e); lastEnd = e.end;
    }
    clean.sort((a,b) => b.start - a.start);
    let out = src;
    for (const e of clean){ out = out.slice(0, e.start) + e.text + out.slice(e.end); }
    writeFileSync(path, out);
    console.log(path, 'wrapped', clean.length);
  }
}
