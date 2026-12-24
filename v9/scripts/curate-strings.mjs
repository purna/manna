/* Curates the raw string catalog into locale domain files:
   locales/en/<domain>.json — flat "English text": "English text" maps,
   grouped by the module the string comes from. The English string is the
   translation key, so a translator edits the value in place.
   Strings that carry markup or interpolation are split out into
   _fragments.json — they need the call site refactored to {placeholder}
   form before they can be translated. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const catalog = JSON.parse(readFileSync('/tmp/i18n-catalog.json', 'utf8'));

/* module path -> locale domain */
const DOMAIN = {
  '01-boot-core': 'boot', '02-engine': null, '03-world': 'world', '04-state': 'world',
  '05-havens': 'havens', '06-encounters': 'encounters', '07-time': 'world',
  '08-trials': 'trials', '09-gameplay': 'gameplay', '10-muster': 'muster',
  '11-survival': 'survival', '12-save': 'save', '13-draw': 'world', '14-entities': 'world',
  '15-hud': 'hud', '16-input': 'survival', '17-overlays': 'overlays', '18-loop': 'save',
  '19-muster': 'muster', 'js/siege.js': 'siege', 'js/weekly.js': 'weekly', 'js/iso-core.js': null
};

function domainOf(where){
  const file = where[0].file;
  const base = file.replace('js/game/', '').replace('.js', '');
  return DOMAIN[base] !== undefined ? DOMAIN[base] : DOMAIN[file];
}

/* Clean strings go to the domain file; strings carrying markup or
   interpolation are fragments. Everything else (svg paths, css, colors,
   selectors, asset paths, logic values) is dropped. */
function classify(text){
  const t = text.trim();
  if (!t) return null;
  if (/[<>"=\n]/.test(t)) return 'fragment';
  if (/[{};]\s*$|^[.#@:/=]/m.test(t)) return null;
  if (/^--|^data:|^https?:|^\.{0,2}\//.test(t)) return null;
  if (/^#[0-9a-f]{3,8}$/i.test(t)) return null;
  if (/^[\s\d.,:%+\-–—·|/()]+$/.test(t)) return null;
  if (!/[a-zA-Z]{2}/.test(t)) return null;
  if (/^[a-z0-9_.-]+$/.test(t)) return null;
  if (/^[A-Z0-9_]+$/.test(t)) return null;                       // SCREAMING_CASE constants
  if (/^[a-z]+[A-Z][A-Za-z]*$/.test(t)) return null;             // camelCase identifiers
  if (/^(Arrow[A-Za-z]+|Escape|Tab|Backspace|Enter|Space|Shift|Control|Alt|Meta)$/.test(t)) return null;
  if (/^[A-Za-z]+(Overlay|Root|Deck|Panel|Bar|Wrap|Btn|List|Dock|Sheet|Body)$/.test(t)) return null;
  if (/^compass/i.test(t) && t.length < 20) return null;
  if (text.length > 500 || /[{}]|--sg|--var/.test(text)) return null; // css blobs
  if (/font|serif|px$|em$|radius|shadow/i.test(t) && t.split(/\s+/).length < 4) return null;
  return 'clean';
}

const domains = {};
const fragments = {};
let kept = 0, frag = 0, dropped = 0;
for (const { text, where } of catalog.userFacing){
  const dom = domainOf(where);
  if (dom == null){ dropped++; continue; }
  const kind = classify(text);
  if (kind === null){ dropped++; continue; }
  const bucket = kind === 'clean' ? (domains[dom] ??= {}) : (fragments[dom] ??= {});
  if (!(text in bucket)){ bucket[text] = text; kind === 'clean' ? kept++ : frag++; }
}

mkdirSync('locales/en', { recursive: true });
mkdirSync('locales/fragments', { recursive: true });
for (const [dom, entries] of Object.entries(domains)){
  const sorted = Object.fromEntries(Object.entries(entries).sort((a, b) => a[0].localeCompare(b[0])));
  writeFileSync(`locales/en/${dom}.json`, JSON.stringify(sorted, null, 2) + '\n');
  console.log(`${dom}.json: ${Object.keys(sorted).length}`);
}
/* Fragments carry markup or interpolation; they are a worksheet for
   refactoring call sites to {placeholder} form, not a locale file. */
for (const [dom, entries] of Object.entries(fragments)){
  const sorted = Object.fromEntries(Object.entries(entries).sort((a, b) => a[0].localeCompare(b[0])));
  writeFileSync(`locales/fragments/${dom}.json`, JSON.stringify(sorted, null, 2) + '\n');
  console.log(`fragments/${dom}.json: ${Object.keys(sorted).length}`);
}
console.log(`clean ${kept}, fragments ${frag}, dropped ${dropped}`);
