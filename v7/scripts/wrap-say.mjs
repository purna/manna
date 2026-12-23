/* Wraps every say('literal') call in js/game/*.js and js/siege.js with
   t('literal'), so the message log flows through the i18n core. Calls with
   interpolation (templates, concatenation) are listed for manual migration
   and left untouched. */
import { readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'acorn';
import * as walk from 'acorn-walk';

const FILES = [
  ...['01-boot-core','03-world','04-state','05-havens','06-encounters','07-time','08-trials',
      '09-gameplay','10-muster','11-survival','12-save','13-draw','14-entities','15-hud',
      '16-input','17-overlays','18-loop','19-muster'].map(f => `js/game/${f}.js`),
  'js/siege.js'
];

const wired = new Set();
const manual = [];

for (const path of FILES){
  let src;
  try { src = readFileSync(path, 'utf8'); } catch { continue; }
  const ast = parse(src, { ecmaVersion: 'latest', sourceType: 'script', locations: true });
  const edits = [];
  walk.ancestor(ast, {
    CallExpression(node){
      if (node.callee.name !== 'say') return;
      const arg = node.arguments[0];
      if (!arg) return;
      if (arg.type === 'Literal' && typeof arg.value === 'string'){
        edits.push({ start: arg.start, end: arg.end, text: src.slice(arg.start, arg.end), value: arg.value });
      } else {
        manual.push(`${path}:${node.loc.start.line}`);
      }
    }
  });
  if (!edits.length) continue;
  edits.sort((a, b) => b.start - a.start);
  let out = src;
  for (const e of edits){
    out = out.slice(0, e.start) + `t(${e.text})` + out.slice(e.end);
  }
  for (const e of edits) wired.add(e.value);
  writeFileSync(path, out);
  console.log(`${path}: wrapped ${edits.length}`);
}
writeFileSync('/tmp/say-wired.json', JSON.stringify([...wired].sort(), null, 2));
console.log(`wired ${wired.size} say() strings; ${manual.length} interpolated calls need manual migration`);
