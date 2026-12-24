import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const previewVersion = process.argv.includes('--preview-v10') ? 'v10' : process.argv.includes('--preview-v9') ? 'v9' : null;
const preview = Boolean(previewVersion);
const source=preview?path.join(root,previewVersion,'release-preview','dist'):path.join(root,'dist');
const template = path.join(root, 'integrations/facebook');
const output = preview?path.join(root,previewVersion,'release-preview','facebook','dist'):path.join(template,'dist');
mkdirSync(path.dirname(output),{recursive:true});
const versionFile = path.join(source, 'js/game/04-state.js');
if (!existsSync(versionFile) || !existsSync(path.join(source, 'game.html')))
  throw new Error('Build Manna first with npm run build.');
const version = readFileSync(versionFile, 'utf8').match(/const APP_VERSION\s*=\s*['"](\d+(?:\.\d+){1,3}(?:-beta\.\d+)?)['"]/i)?.[1];
if (!version) throw new Error('Game version not found.');
const stage = mkdtempSync(path.join(path.dirname(output), '.stage-'));
const bundle = path.join(stage, 'bundle');
mkdirSync(bundle);
const copy = (a,b) => cpSync(a,b,{ recursive:true, filter:p=>path.basename(p)!=='.DS_Store' && !p.endsWith('.webmanifest') });
function replaceOnce(text, find, replacement) {
  if (!text.includes(find)) throw new Error('Expected game integration point missing: '+find);
  return text.replace(find, replacement);
}
function files(dir) {
  return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
    const p=path.join(dir,e.name);
    return e.isDirectory()?files(p):[p];
  });
}
try {
  for(const entry of ['index.html','assets','city-gate','css','fonts','js','locales','plugins','favicon.ico','favicon.svg','apple-touch-icon.png'])
    copy(path.join(source,entry==='index.html'?'game.html':entry),path.join(bundle,entry));
  for(const entry of ['fbapp-config.json','instant-platform.js']) copy(path.join(template,entry),path.join(bundle,entry));
  const htmlFile = path.join(bundle, 'index.html');
  let html = readFileSync(htmlFile,'utf8')
    .replace(/<div\b[^>]*data-manna-public-controls[^>]*>[\s\S]*?<\/div>/gi,'')
    .replace(/<link\b[^>]*rel=["']alternate["'][^>]*>\s*/gi,'')
    .replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>\s*/gi,'')
    .replace(/<script\b[^>]*src=["'][^"']*js\/game\/22-public-platform\.js[^"']*["'][^>]*>\s*<\/script>\s*/gi,'')
    .replace(/<link\b[^>]*rel=["']manifest["'][^>]*>\s*/gi,'')
    .replace(/<link\b[^>]*href=["']https:\/\/fonts\.googleapis\.com\/[^>]*>\s*/gi,'')
    .replace(/<meta\b[^>]*(?:property=["']og:[^"']+["']|name=["']twitter:[^"']+["'])[^>]*>\s*/gi,'')
    .replace(/<link\b[^>]*rel=["']canonical["'][^>]*>\s*/gi,'');
  html=replaceOnce(html,'</head>', `<script src="https://connect.facebook.net/en_US/fbinstant.8.0.js"></script>
<script src="./instant-platform.js"></script>
<style>@font-face{font-family:Cinzel;src:url("./fonts/Cinzel-Regular.woff") format("woff")}#pauseShare,#swUpdate,[data-manna-public-controls]{display:none!important}</style>
</head>`);
  writeFileSync(htmlFile,html);
  rmSync(path.join(bundle,'js/game/22-public-platform.js'),{force:true});
  const loopFile=path.join(bundle,'js/game/18-loop.js');
  let loop=readFileSync(loopFile,'utf8');
  const swGuard=/if\s*\(\s*'serviceWorker'\s+in\s+navigator\s*&&\s*(?:location\.protocol\s*!==\s*'file:'|\['http:',\s*'https:'\]\.includes\(location\.protocol\))\s*\)\s*\{/;
  if (!swGuard.test(loop)) throw new Error('Expected PWA initialization guard missing.');
  loop=loop.replace(swGuard, "if (!window.MannaInstant && 'serviceWorker' in navigator && ['http:','https:'].includes(location.protocol)){");
  loop=replaceOnce(loop,'function bootLocalized(){ Promise.resolve(I18N.ready).then(boot, boot); }',
    'function bootLocalized(){ Promise.all([Promise.resolve(I18N.ready).catch(() => {}), window.MannaInstant.initialized]).then(() => { boot(); return window.MannaInstant.ready(); }).catch(console.error); }');
  writeFileSync(loopFile,loop);
  // Never ship a direct link to an off-platform or temporary bundle-host URL.
  const saveFile=path.join(bundle,'js/game/12-save.js');
  let save=readFileSync(saveFile,'utf8');
  save=replaceOnce(save,'const link = `${location.origin}${location.pathname}#journey=${code}`;','const link = code;');
  save=replaceOnce(save,"$('shareCode').value = `${location.origin}${location.pathname}#journey=${shareCode()}`;","$('shareCode').value = shareCode();");
  writeFileSync(saveFile,save);
  const list=files(bundle);
  for(const forbidden of [/\/sw\.js$/, /\.webmanifest$/, /\/promo\//])
    if(list.some(f=>forbidden.test(f))) throw new Error('Forbidden file in Instant Games bundle: '+forbidden);
  const total=list.reduce((n,f)=>n+statSync(f).size,0);
  if(total>400_000_000) throw new Error('Bundle exceeds Meta’s 400 MB maximum.');
  const zip=path.join(stage,'manna-facebook-'+version+'.zip');
  execFileSync('zip',['-q','-r',zip,'.'],{cwd:bundle});
  execFileSync('unzip',['-tq',zip],{stdio:'inherit'});
  rmSync(output,{recursive:true,force:true});
  renameSync(stage,output);
  console.log(`Instant Games upload candidate: ${path.join(output,path.basename(zip))} (${(statSync(path.join(output,path.basename(zip))).size/1e6).toFixed(1)} MB, ${list.length} files)`);
} catch(error) {
  rmSync(stage,{recursive:true,force:true});
  throw error;
}
