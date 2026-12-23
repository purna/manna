import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(path.join(root, 'scripts/game-version.json'), 'utf8'));
if (!/^v\d+$/.test(version)) throw new Error('Invalid project version');
const game = path.join(root, version);
const vite = path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'vite.cmd' : 'vite');

// Publish the selected game version at the site root; no duplicated version directories.
execFileSync(vite, ['build'], { cwd: game, stdio: 'inherit' });

const source = path.join(game, 'dist');
const target = path.join(root, 'dist');
rmSync(target, { recursive: true, force: true });
cpSync(source, target, { recursive: true });

// Keep the promotional pages and trailer available separately from the game.
writeFileSync(path.join(target, 'landing.html'), readFileSync(path.join(root, 'index.html'), 'utf8').replaceAll('href="index.html"', 'href="landing.html"').replaceAll(`src="${version}/js/`, 'src="js/'));
for (const file of ['en.html', 'es.html', 'he.html', 'ar.html']) {
  const html = readFileSync(path.join(root, file), 'utf8')
    .replaceAll('href="index.html"', 'href="landing.html"').replaceAll(`src="${version}/js/`, 'src="js/')
    .replaceAll(`href="${version}/index.html?`, 'href="index.html?');
  writeFileSync(path.join(target, file), html);
}
for (const file of ['landing.css', 'promo/manna-promo.mp4', 'promo/manna-promo-poster.jpg']) {
  const destination = path.join(target, file);
  mkdirSync(path.dirname(destination), { recursive: true });
  cpSync(path.join(root, file), destination);
}
writeFileSync(path.join(target, '.nojekyll'), '');
console.log(`GitHub Pages site ready in dist/ (game source: ${version}, site entry: index.html)`);
