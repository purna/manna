import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
export default defineConfig({
  base: './',
  cacheDir: '.vite-cache',
  resolve: { alias: { 'three/examples/jsm/shaders/VignetteShader.js': fileURLToPath(new URL('./js/libs/shaders/VignetteShader.js', import.meta.url)) } },
  plugins: [{ name: 'copy-game-assets', closeBundle() {
    for (const path of ['assets/audio', 'assets/graphics', 'assets/game-models', 'fonts', 'css', 'js/game', 'js/lore', 'js/i18n.js', 'locales', 'js/tribes.json', 'js/iso-core.js', 'js/siege.js', 'js/weekly.js', 'js/location-map.js', 'js/location-map.json', 'js/terrain-scene.js', 'js/location-terrain-scenes.js', 'js/locations-route.js', 'js/journey-geography.js', 'js/electricBorder.js', 'city-gate', 'plugins/howler.min.js', 'plugins/stats.module.js', 'plugins/three.min.js', 'plugins/chart.umd.js', 'plugins/localforage.min.js', 'plugins/gsap.min.js', 'favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'og-card.png', 'manifest.webmanifest', 'sw.js']) {
      mkdirSync('dist/' + path.substring(0, path.lastIndexOf('/') + 1), { recursive: true });
      cpSync(path, 'dist/' + path, { recursive: true });
    }
    // Classic scripts are copied as-is. Give the page and worker one revision
    // so a cache-first worker cannot pair a fresh page with older scripts.
    const indexPath = 'dist/index.html';
    const html = readFileSync(indexPath, 'utf8');
    const classicScripts = /(<script\b[^>]*?\bsrc=")((?:\.\/)?(?:js|plugins|city-gate)\/[^"?]+\.js)(")/g;
    // Worker-only changes also need a fresh revision for offline updates.
    const revision = createHash('sha256').update(html).update(readFileSync('sw.js'));
    for (const [, , src] of html.matchAll(classicScripts)){
      revision.update(src).update(readFileSync(`dist/${src}`));
    }
    const lawsDir = 'dist/city-gate/data/laws';
    for (const file of readdirSync(lawsDir).filter(name => name.endsWith('.json')).sort()){
      revision.update(file).update(readFileSync(`${lawsDir}/${file}`));
    }
    // A language-only update must also invalidate the offline shell.
    const localeDir = 'dist/locales';
    for (const file of readdirSync(localeDir, {recursive:true}).filter(name=>name.endsWith('.json')).sort()){
      revision.update(file).update(readFileSync(`${localeDir}/${file}`));
    }
    const modelAssets = 'dist/assets/game-models';
    for (const file of readdirSync(modelAssets, { recursive: true }).filter(name => /\.(json|gltf|bin|webp)$/.test(name)).sort()){
      revision.update(file).update(readFileSync(`${modelAssets}/${file}`));
    }
    const hash = revision.digest('hex').slice(0, 12);
    writeFileSync(indexPath, html.replace(classicScripts, `$1$2?v=${hash}$3`));

    const swPath = 'dist/sw.js';
    writeFileSync(swPath, readFileSync(swPath, 'utf8').replace(
      /const CACHE = '[^']+';/,
      `const CACHE = 'manna-iso-${hash}';`,
    ));
  } }],
  build: { rollupOptions: { external: id => id.startsWith('https://') } }
});
