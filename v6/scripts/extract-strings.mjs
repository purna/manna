/* Extracts every string literal and template-literal chunk from the game
   sources into a translation-ready catalog. Provenance (file:line) is kept
   so strings can be curated into the locale files by hand. */
import { readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'acorn';
import * as walk from 'acorn-walk';

const SOURCES = [
  ...['01-boot-core','02-engine','03-world','04-state','05-havens','06-encounters','07-time','08-trials','09-gameplay','10-muster','11-survival','12-save','13-draw','14-entities','15-hud','16-input','17-overlays','18-loop','19-muster'].map(f => `js/game/${f}.js`),
  'js/siege.js',
  'js/weekly.js',
  'js/iso-core.js'
];

const strings = new Map(); // text -> [{file, line, kind}]
function add(text, file, line, kind){
  if (!text || !text.trim()) return;
  if (!strings.has(text)) strings.set(text, []);
  const provenance = strings.get(text);
  if (provenance.length < 6) provenance.push({ file, line, kind });
}

for (const path of SOURCES){
  let src;
  try { src = readFileSync(path, 'utf8'); } catch { continue; }
  let ast;
  try {
    ast = parse(src, { ecmaVersion: 'latest', sourceType: 'script', locations: true, allowReturnOutsideFunction: true });
  } catch (err){
    console.error(`parse failed ${path}: ${err.message}`);
    continue;
  }
  walk.full(ast, node => {
    if (node.type === 'Literal' && typeof node.value === 'string'){
      add(node.value, path, node.loc.start.line, 'string');
    } else if (node.type === 'TemplateLiteral'){
      for (const q of node.quasis){
        if (q.value.raw) add(q.value.raw, path, q.loc.start.line, 'template');
      }
    }
  });
}

/* Heuristic: user-facing text contains a letter and a space (or is a short
   word used as a label); selectors, paths, ids and css are excluded. */
const userFacing = [];
const other = [];
for (const [text, where] of [...strings].sort((a, b) => a[0].localeCompare(b[0]))){
  const t = text.trim();
  const looksLikeText = /[a-zA-Z]/.test(t) && (/\s/.test(t) || t.length <= 24) &&
    !/^[.#a-z-]+\s*\{/.test(t) && !/^data:|^https?:|^\.\/|^#|^--/.test(t) &&
    !/^[a-z-]+$/.test(t) === false || /[A-Z]/.test(t);
  if (looksLikeText) userFacing.push({ text, where });
  else other.push({ text, where });
}

writeFileSync('/tmp/i18n-catalog.json', JSON.stringify({ userFacing, other }, null, 1));
console.log(`total strings: ${strings.size}, user-facing candidates: ${userFacing.length}, other: ${other.length}`);
