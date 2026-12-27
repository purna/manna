import { execFileSync } from 'node:child_process';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
// Keep the Node CLI/importer module external to Vite's config bundler: its
// executable shebang and import.meta paths are valid in Node, not inline code.
const stationCompilerUrl = new URL('../scripts/build-canonical-stations.mjs', import.meta.url);
const { compileCanonicalStations, compiledStationScripts } = await import(stationCompilerUrl.href);

export default defineConfig({
  base: './',
  cacheDir: '.vite-cache',
  resolve: { alias: { 'three/examples/jsm/shaders/VignetteShader.js': fileURLToPath(new URL('./js/libs/shaders/VignetteShader.js', import.meta.url)) } },
  plugins: [{ name: 'copy-game-assets', configureServer(server) {
    server.middlewares.use((req,res,next)=>{
      const url=(req.url||'').split('?')[0];
      const script=url.match(/^\/js\/(canonical-stations|canonical-station-terrain)\.js$/);
      const scene=url.match(/^\/assets\/locations\/stations\/(manifest\.json|[0-9]{2}-[a-z0-9-]+\.json)$/);
      if(!script&&!scene)return next();
      try{res.statusCode=200;res.setHeader('Content-Type',script?'application/javascript':'application/json');
        const compiled=compileCanonicalStations();
        const index=scene&&compiled.manifest.stations.findIndex(s=>s.file===scene[1]);
        if(scene&&scene[1]!=='manifest.json'&&index<0)throw Error('Unknown canonical station file');
        res.end(script?compiledStationScripts(compiled)[script[1]+'.js']:JSON.stringify(scene[1]==='manifest.json'?compiled.manifest:compiled.scenes[index]));
      }catch(err){res.statusCode=404;res.end(String(err.message));}
    });
    execFileSync('python3', ['press-kit/build.py'], {stdio:'inherit',cwd:fileURLToPath(new URL('.', import.meta.url))});
  }, closeBundle() {
    for (const path of ['assets/audio', 'assets/scripture', 'assets/graphics', 'assets/maps', 'assets/social', 'assets/icons', 'assets/game-models', 'fonts', 'css', 'js/game', 'js/lore', 'js/i18n.js', 'locales', 'js/tribes.json', 'js/iso-core.js', 'js/siege.js', 'js/weekly.js', 'js/location-map.js', 'js/location-map.json', 'js/terrain-scene.js', 'js/location-terrain-scenes.js', 'js/locations-route.js', 'js/journey-geography.js', 'js/electricBorder.js', 'city-gate', 'plugins/three.min.js', 'plugins/GLTFLoader-r128.js', 'plugins/chart.umd.js', 'favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'og-card.png', 'manifest.webmanifest', 'manifest-en.webmanifest', 'manifest-es.webmanifest', 'manifest-he.webmanifest', 'manifest-ar.webmanifest', 'share-portrait.html', 'share-portrait-es.html', 'share-portrait-he.html', 'share-portrait-ar.html', 'robots.txt', 'sitemap.xml', 'sw.js']) {
      mkdirSync('dist/' + path.substring(0, path.lastIndexOf('/') + 1), { recursive: true });
      // Legacy prototype files are retained in source for comparison only.
      // The v10 release bundles only original game music and effects.
      const archivedAudio=/assets\/audio\/(?:music\/(?:menu|desert)\.mp3|sfx\/[^/]+\.(?:mp3|wav))$/;
      cpSync(path, 'dist/' + path, { recursive: true, filter: source => !archivedAudio.test('/'+source.replaceAll('\\','/')) });
    }
    // Compile the exact individual editor scene JSONs before hashing and offline precache.
    mkdirSync('dist/assets/locations/stations',{recursive:true});
    const canonical=compileCanonicalStations();
    writeFileSync('dist/assets/locations/stations/manifest.json',JSON.stringify(canonical.manifest));
    canonical.manifest.stations.forEach((s,i)=>writeFileSync('dist/assets/locations/stations/'+s.file,JSON.stringify(canonical.scenes[i])));
    for(const [name,script] of Object.entries(compiledStationScripts(canonical)))writeFileSync('dist/js/'+name,script);
    // Classic scripts are copied as-is. Give the page and worker one revision
    // so a cache-first worker cannot pair a fresh page with older scripts.
    const indexPath = 'dist/index.html';
    // Vite otherwise relocates the manifest under /assets, changing the
    // meaning of its relative icon URLs, start URL and install scope.
    const html = readFileSync(indexPath, 'utf8').replace(/<link\b[^>]*\brel="manifest"[^>]*>/,'<link rel="manifest" href="manifest.webmanifest">');
    const classicScripts=/(<script\b[^>]*?\bsrc=")((?:\.\/)?(?:js|plugins|city-gate)\/[^"?]+\.js)(")/g;
    // Cache the complete game runtime (including all languages, models,
    // maps, audio, icons and hashed bundles) at first successful install.
    // Promo video and landing pages are copied afterwards and intentionally
    // excluded: they are not required for offline gameplay.
    const runtime=readdirSync('dist',{recursive:true}).filter(file=>
      !file.startsWith('.')&&!file.split('/').some(p=>p.startsWith('.'))&&
      file!=='sw.js'&&/\.(?:html|css|js|json|gltf|bin|webp|png|jpe?g|svg|ico|woff2?|ttf|mp3|ogg|wav|webmanifest|xml|txt)$/i.test(file)&&
      statSync('dist/'+file).isFile()).sort();
    const revision=createHash('sha256').update(html).update(readFileSync('sw.js'));
    for(const file of runtime)revision.update(file).update(readFileSync('dist/'+file));
    const hash=revision.digest('hex').slice(0,12);
    const versioned=html.replace(classicScripts,`$1$2?v=${hash}$3`).replace('</head>',`<meta name="manna-build" content="${hash}">\n</head>`);
    writeFileSync(indexPath,versioned);
    const precache=new Set(runtime.map(file=>'./'+file));
    for(const [, ,src] of html.matchAll(classicScripts))precache.add('./'+src.replace(/^\.\//,'')+'?v='+hash);
    writeFileSync('dist/sw.js',readFileSync('dist/sw.js','utf8')
      .replace(/const CACHE = '[^']+';/,`const CACHE = 'manna-iso-${hash}';`)
      .replace('const PRECACHE = [];','const PRECACHE = '+JSON.stringify([...precache].sort())+';'));
    for (const file of ['landing.html','en.html','es.html','he.html','ar.html','landing.css','landing-gallery.js']) cpSync(file,'dist/'+file);
    execFileSync('python3', ['press-kit/build.py', '--output', 'dist/press'], {stdio:'inherit'});
    // Promo previews are version-local; no media is generated during builds.
    mkdirSync('dist/promo',{recursive:true});
    for(const suffix of ['','-es','-he','-ar'])for(const ext of ['.mp4','-portrait.mp4','-poster.jpg']){
      const file='manna-promo'+suffix+ext;cpSync('promo/'+file,'dist/promo/'+file);
    }

  } }],
  build: { rollupOptions: { external: id => id.startsWith('https://') } }
});
