import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const previewVersion = process.argv.includes('--preview-v10') ? 'v10' : process.argv.includes('--preview-v9') ? 'v9' : null;
const preview = Boolean(previewVersion);
const source=preview?path.join(root,previewVersion,'release-preview','dist'):path.join(root,'dist');
const template = path.join(root,'extensions','chrome');
const output = preview?path.join(root,previewVersion,'release-preview','chrome','dist'):path.join(template,'dist');
fs.mkdirSync(path.dirname(output),{recursive:true});
const versionFile = path.join(source,'js','game','04-state.js');
if (!fs.existsSync(versionFile) || !fs.existsSync(path.join(source,'game.html'))) {
  throw Error('Build the game first: npm run build');
}
const version = fs.readFileSync(versionFile,'utf8').match(/const APP_VERSION\s*=\s*['"](\d+(?:\.\d+){1,3}(?:-beta\.\d+)?)['"]/);
if (!version) throw Error('Game version not found');
const staging = fs.mkdtempSync(path.join(path.dirname(output),'.stage-'));
const canonical = 'https://purna.github.io/manna/';
const copy = (from,to) => fs.cpSync(from,to,{recursive:true,filter:p=>path.basename(p)!=='.DS_Store'});
try {
  for (const entry of ['index.html','assets','city-gate','css','fonts','js','locales','plugins','favicon.ico','favicon.svg','apple-touch-icon.png']) {
    copy(path.join(source,entry==='index.html'?'game.html':entry),path.join(staging,entry));
  }
  for (const entry of ['icons','launch.js']) copy(path.join(template,entry),path.join(staging,entry));
  // The version's own logo is the authoritative source, never stale template artwork.
  for(const size of [16,32,48,128]){
    const brandIcon=path.join(source,'assets','graphics','brand','icon-'+size+'.png');
    if(fs.existsSync(brandIcon))copy(brandIcon,path.join(staging,'icons','icon-'+size+'.png'));
    else if(preview)throw Error('Missing preview brand icon '+size);
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(template,'manifest.json'),'utf8'));
  // Chrome requires a numeric version; beta versions remain below 1.0.0.
  const beta = version[1].match(/^1\.0\.0-beta\.(\d+)$/);
  if (version[1].includes('-') && !beta) throw Error('Unsupported extension prerelease');
  manifest.version = beta ? '0.9.99.' + beta[1] : version[1];
  if (beta) manifest.version_name = version[1];
  fs.writeFileSync(path.join(staging,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');

  // A packaged game has its own extension origin and needs no website PWA
  // manifest, network fonts or PWA install prompt. This leaves web dist intact.
  const htmlPath = path.join(staging,'index.html');
  let html = fs.readFileSync(htmlPath,'utf8');
  html = html.replace(/<link\b[^>]*\brel=["']manifest["'][^>]*>\s*/gi,'')
    .replace(/<link\b[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>\s*/gi,'')
    .replace(/<script\b([^>]*)>\s*<\/script>/gi,(tag,attrs)=>{
      if (!/\bsrc\s*=/i.test(attrs)) return tag;
      const src=attrs.match(/\bsrc=["']([^"']+)["']/i)?.[1];
      if (!src || /^(?:https?:|\/\/|data:)/i.test(src) || !fs.existsSync(path.resolve(staging,src.split(/[?#]/)[0])))
        throw Error('Extension requires a bundled script: '+tag);
      return tag;
    });
  // JSON-LD is metadata, not executable extension code, but omit it here.
  html = html.replace(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,'');
  if (/<script\b(?![^>]*\bsrc\s*=)[^>]*>[\s\S]*?<\/script>/i.test(html) || /\son[a-z]+\s*=\s*["']/i.test(html))
    throw Error('Inline executable HTML is forbidden by MV3 CSP.');
  html = html.replace('</head>', '<link rel="stylesheet" href="extension.css">\n</head>');
  fs.writeFileSync(htmlPath,html);
  // Use the existing bundled font rather than remote executable/network dependencies.
  fs.writeFileSync(path.join(staging,'extension.css'), '@font-face{font-family:Cinzel;src:url("fonts/Cinzel-Regular.woff") format("woff");font-weight:400;font-display:swap;}\n[data-manna-install]{display:none!important;}\n');

  // Disable website SW registration in the generated extension only, even if
  // the upstream web build has a more general secure-context check.
  const bootPath=path.join(staging,'js','game','18-loop.js');
  let boot=fs.readFileSync(bootPath,'utf8');
  const swGuard = /if\s*\(\s*['"]serviceWorker['"]\s+in\s+navigator\s*&&/;
  if (boot.includes("navigator.serviceWorker.register") && swGuard.test(boot)) {
    boot=boot.replace(swGuard,"if (location.protocol !== 'chrome-extension:' && 'serviceWorker' in navigator &&");
  } else if (boot.includes("navigator.serviceWorker.register") && !boot.includes("chrome-extension:") && !/location\.protocol\s*===\s*['"]https?:['"]/.test(boot)) {
    throw Error('PWA SW guard changed; review extension packaging before shipping.');
  }
  fs.writeFileSync(bootPath,boot);

  // Journey links must work for anybody: a chrome-extension:// origin cannot
  // be opened by another person who doesn't have the exact same extension.
  const savePath=path.join(staging,'js','game','12-save.js');
  let save=fs.readFileSync(savePath,'utf8');
  save=save.replaceAll('${location.origin}${location.pathname}#journey=', canonical+'#journey=');
  fs.writeFileSync(savePath,save);

  fs.writeFileSync(path.join(staging,'extension-build.json'),JSON.stringify({gameVersion:version[1],canonical},null,2)+'\n');
  fs.rmSync(output,{recursive:true,force:true});
  fs.renameSync(staging,output);
  console.log('MANNA Chrome extension built: '+path.relative(root,output));
  console.log('Chrome > chrome://extensions > Developer mode > Load unpacked > select this folder.');
} finally {
  fs.rmSync(staging,{recursive:true,force:true});
}
