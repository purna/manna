import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(path.join(root, 'scripts/game-version.json'), 'utf8'));
if (!/^v\d+$/.test(version)) throw new Error('Invalid project version');
const game = path.join(root, version);
const vite = path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'vite.cmd' : 'vite');

// Publish the landing pages at the site root and the current game under its version.
execFileSync(vite, ['build'], { cwd: game, stdio: 'inherit' });

const source = path.join(game, 'dist');
const target = path.join(root, 'dist');
rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(source, path.join(target, version), { recursive: true });
for (const file of ['index.html', 'en.html', 'es.html', 'landing.css', 'promo/manna-promo.mp4', 'promo/manna-promo-poster.jpg']) {
  const destination = path.join(target, file);
  mkdirSync(path.dirname(destination), { recursive: true });
  cpSync(path.join(root, file), destination);
}
// Preserve previous v5 bookmarks without duplicating the historical build.
if (version !== 'v5'){
  const legacy = path.join(target, 'v5');
  mkdirSync(legacy,{recursive:true});
  writeFileSync(path.join(legacy,'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>MANNA moved to ${version}</title><script>location.replace('../${version}/index.html'+location.search+location.hash);</script><p>MANNA has moved. <a href="../${version}/index.html">Open the current game</a>.</p></html>`);
}
writeFileSync(path.join(target, '.nojekyll'), '');
console.log(`GitHub Pages site ready in dist/ (game: ${version}/)`);
