import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewVersion = process.argv.includes('--preview-v10') ? 'v10' : process.argv.includes('--preview-v9') ? 'v9' : null;
const preview = Boolean(previewVersion);
const version = previewVersion || JSON.parse(readFileSync(path.join(root, 'scripts/game-version.json'), 'utf8')).version;
if (!/^v\d+$/.test(version)) throw new Error('Invalid project version');
const game = path.join(root, version);
const release = JSON.parse(readFileSync(path.join(preview?game:root,'package.json'),'utf8')).version;
const runtimeRelease = readFileSync(path.join(game,'js/game/04-state.js'),'utf8').match(/const APP_VERSION\s*=\s*'([^']+)'/)?.[1];
const sourceRelease = JSON.parse(readFileSync(path.join(game,'package.json'),'utf8')).version;
if (release !== runtimeRelease || release !== sourceRelease) throw Error('Release versions disagree: '+[release,runtimeRelease,sourceRelease].join(', '));
const vite = path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'vite.cmd' : 'vite');
const pages = ['index.html','en.html','es.html','he.html','ar.html'];
const versionOwnLanding = ['v9','v10'].includes(version);
const sourceHtml = file => readFileSync(path.join(versionOwnLanding?game:root, versionOwnLanding&&file==='index.html'?'landing.html':file), 'utf8');
const localPaths = html => html.replaceAll(version+'/', '');

// Keep an editable preview of the landing and language pages beside the game.
// v8 retains root landing sources; v9 owns its branded preview and promo.
if(!versionOwnLanding)for (const file of pages) {
  const html = localPaths(sourceHtml(file))
    .replaceAll('href="index.html"', 'href="landing.html"')
    .replaceAll('="promo/', '="../promo/');
  writeFileSync(path.join(game, file === 'index.html' ? 'landing.html' : file), html);
}
if(!versionOwnLanding){writeFileSync(path.join(game, 'landing.css'), localPaths(sourceHtml('landing.css')));
cpSync(path.join(root,'landing-gallery.js'),path.join(game,'landing-gallery.js'));}

execFileSync(vite, ['build'], { cwd: game, stdio: 'inherit' });
const source = path.join(game, 'dist');
const target = preview ? path.join(game,'release-preview','dist') : path.join(root,'dist');
mkdirSync(path.dirname(target),{recursive:true});
rmSync(target, { recursive: true, force: true });
cpSync(source, target, { recursive: true });

// Publish the illustrated language landing at the site root. Keep the game
// shell flat beside its assets, preserving all existing save origins.
renameSync(path.join(target,'index.html'),path.join(target,'game.html'));
for (const file of pages) {
  let html = sourceHtml(file)
    .replaceAll(version+'/index.html', 'game.html')
    .replaceAll(version+'/', '');
  if(versionOwnLanding)html=html.replaceAll('index.html?lang=','game.html?lang=').replaceAll("location.replace('index.html'","location.replace('game.html'");
  writeFileSync(path.join(target,file),html);
}
cpSync(path.join(target,'index.html'),path.join(target,'landing.html')); // legacy promo URL
writeFileSync(path.join(target,'landing.css'),localPaths(sourceHtml('landing.css')));
cpSync(path.join(versionOwnLanding?game:root,'landing-gallery.js'),path.join(target,'landing-gallery.js'));
const trailerLocales=['','-es','-he','-ar'];
const trailerPosters=trailerLocales.map(suffix=>'promo/manna-promo'+suffix+'-poster.jpg');
const trailerVideos=trailerLocales.map(suffix=>'promo/manna-promo'+suffix+'.mp4');
for (const file of [...trailerVideos,...trailerPosters]) {
  const destination = path.join(target,file);
  mkdirSync(path.dirname(destination), { recursive: true });
  cpSync(path.join(versionOwnLanding?game:root,file),destination);
}
for (const file of ['share-portrait.html','share-portrait-es.html','share-portrait-he.html','share-portrait-ar.html']) {
  const p=path.join(target,file);
  writeFileSync(p,readFileSync(p,'utf8').replaceAll('href="./?lang=', 'href="game.html?lang='));
}

// Preserve the installed app identity, but launch straight into the saved
// language game. Cache the lightweight landing pages too, not the trailer.
const manifestPath=path.join(target,'manifest.webmanifest');
const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
manifest.start_url='./game.html';
writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
const localizedManifests=['en','es','he','ar'].map(lang=>{
  const file='manifest-'+lang+'.webmanifest',p=path.join(target,file);
  const localized=JSON.parse(readFileSync(p,'utf8'));
  localized.start_url='./game.html?lang='+lang;
  writeFileSync(p,JSON.stringify(localized,null,2)+'\n');
  return file;
});
const workerPath=path.join(target,'sw.js');
let worker=readFileSync(workerPath,'utf8');
const oldRevision=worker.match(/const CACHE = 'manna-iso-([a-f0-9]+)'/)?.[1];
if(!oldRevision)throw Error('Missing game cache revision');
const extras=[...pages,'landing.html','landing.css','landing-gallery.js',...trailerPosters,'game.html'];
const hash=createHash('sha256').update(oldRevision);
for(const file of [...extras,'manifest.webmanifest',...localizedManifests,'share-portrait.html','share-portrait-es.html','share-portrait-he.html','share-portrait-ar.html'])hash.update(file).update(readFileSync(path.join(target,file)));
const revision=hash.digest('hex').slice(0,12);
const gamePath=path.join(target,'game.html');
writeFileSync(gamePath,readFileSync(gamePath,'utf8').replaceAll(oldRevision,revision));
worker=worker.replaceAll(oldRevision,revision).replace("const GAME_SHELL = './index.html';","const GAME_SHELL = './game.html';");
worker=worker.replace(/const PRECACHE = (\[[^\n]*\]);/,(_,json)=>'const PRECACHE = '+JSON.stringify([...new Set([...JSON.parse(json),...extras.map(file=>'./'+file)])].sort())+';');
writeFileSync(workerPath,worker);
writeFileSync(path.join(target,'.nojekyll'),'');
console.log(`GitHub Pages site ready in ${path.relative(root,target)}/ (game source: ${version}, landing: index.html, game: game.html${preview?', PRIVATE PREVIEW ONLY':''})`);
