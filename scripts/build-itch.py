"""Create an itch.io HTML5 game ZIP from the current production Pages build."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED
import json, re, shutil, hashlib

repo = Path(__file__).resolve().parents[1]
source = repo / 'dist'
out = repo / 'manna (itch.io)'
root_release = json.loads((repo / 'package.json').read_text())['version']
runtime = (source / 'js/game/04-state.js').read_text()
assert f"const APP_VERSION = '{root_release}'" in runtime
assert (source / 'game.html').is_file(), 'Run npm run build first'
out.mkdir(exist_ok=True)
with TemporaryDirectory(prefix='manna-itch-') as tmp:
    stage = Path(tmp) / 'html5'
    stage.mkdir()
    for name in ['assets', 'city-gate', 'css', 'fonts', 'js', 'locales', 'plugins']:
        shutil.copytree(source / name, stage / name, ignore=shutil.ignore_patterns('.DS_Store', '*.webmanifest'))
    for name in ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'og-card.png']:
        shutil.copy2(source / name, stage / name)
    html = (source / 'game.html').read_text()
    html = re.sub(r'<link\b[^>]*\brel=["\']manifest["\'][^>]*>\s*', '', html)
    html = re.sub(r'<link\b[^>]*href=["\']https://fonts\.(?:googleapis|gstatic)\.com/[^>]*>\s*', '', html)
    html = html.replace('</head>', '<link rel="stylesheet" href="itch.css">\n</head>')
    (stage / 'game.html').write_text(html)
    # Keep the original game assets and native-language launcher in the
    # same sandboxed iframe. No external fonts, trailers, or press files.
    shutil.copy2(repo / 'scripts/itch-landing.html', stage / 'index.html')
    shutil.copy2(repo / 'scripts/itch-landing.css', stage / 'itch-landing.css')
    shutil.copy2(repo / 'v10/press-kit/hero-scene.jpg', stage / 'assets/itch-hero.jpg')
    (stage / 'itch.css').write_text('@font-face{font-family:Cinzel;src:url("fonts/Cinzel-Regular.woff") format("woff");font-weight:400;font-display:swap;}\n[data-manna-install],#swUpdate{display:none!important}\n')
    loop = stage / 'js/game/18-loop.js'
    src = loop.read_text()
    guard = "if('serviceWorker' in navigator&&['http:','https:'].includes(location.protocol)){"
    assert src.count(guard) == 1
    loop.write_text(src.replace(guard, 'if(false){ // itch.io iframe: no PWA installation or offline worker'))
    public = stage / 'js/game/22-public-platform.js'
    src = public.read_text()
    guard = "if(!link||!Object.hasOwn(copy,lang)||!['http:','https:'].includes(location.protocol))return;"
    assert src.count(guard) == 1
    # No manifest, but keep an explicit URL language in sync with Settings.
    src = src.replace(guard, "if(!Object.hasOwn(copy,lang)||!['http:','https:'].includes(location.protocol))return;\n    if(!link){if(updateUrl&&window.history?.replaceState){const url=new URL(location.href);url.searchParams.set('lang',lang);window.history.replaceState(null,'',url);}return;}")
    src = src.replace("const installSupported=()=>['https:','http:'].includes(location.protocol)&&window.isSecureContext&&!mobileStandalone();", "const installSupported=()=>false;")
    public.write_text(src)
    # Verify local critical HTML references, case-sensitive, and platform limits.
    for ref in re.findall(r'(?:src|href)="([^"]+)"',html + (stage / 'index.html').read_text()):
        if ref.startswith(('http:','https:','#','data:','mailto:')): continue
        target=ref.split('?')[0].split('#')[0]
        if not target or target.endswith('/'): continue
        assert not target.startswith('/'), target
        assert (stage / target).is_file(), target
    items=sorted(p for p in stage.rglob('*') if p.is_file())
    sizes=[p.stat().st_size for p in items]
    assert len(items)<=1000 and sum(sizes)<500_000_000 and max(sizes)<200_000_000
    assert all(len(str(p.relative_to(stage)))<=240 for p in items)
    archive=out / f'MANNA-{root_release}-itch-html5.zip'
    temp=Path(tmp)/archive.name
    with ZipFile(temp,'w',compression=ZIP_DEFLATED,compresslevel=6) as z:
        for p in items: z.write(p,p.relative_to(stage).as_posix())
    with ZipFile(temp) as z:
        assert z.testzip() is None and {'index.html','game.html','itch-landing.css','assets/itch-hero.jpg'} <= set(z.namelist())
        assert not any(n.startswith(('promo/','press/')) or n.endswith(('.webmanifest','/sw.js')) or n=='sw.js' for n in z.namelist())
    shutil.copy2(temp,archive)
    print(f'{archive}: {len(items)} files; {sum(sizes)/1e6:.1f} MB extracted; {archive.stat().st_size/1e6:.1f} MB ZIP')
    print('SHA256:',hashlib.sha256(archive.read_bytes()).hexdigest())
