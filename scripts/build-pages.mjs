import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const v5 = path.join(root, 'v5');
const vite = path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'vite.cmd' : 'vite');

// Publish the landing pages at the site root and the built game under v5/.
execFileSync(vite, ['build'], { cwd: v5, stdio: 'inherit' });

const source = path.join(v5, 'dist');
const target = path.join(root, 'dist');
rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(source, path.join(target, 'v5'), { recursive: true });
for (const file of ['index.html', 'en.html', 'es.html', 'landing.css', 'promo/manna-promo.mp4', 'promo/manna-promo-poster.jpg']) {
  const destination = path.join(target, file);
  mkdirSync(path.dirname(destination), { recursive: true });
  cpSync(path.join(root, file), destination);
}
writeFileSync(path.join(target, '.nojekyll'), '');
console.log('GitHub Pages site ready in dist/');
