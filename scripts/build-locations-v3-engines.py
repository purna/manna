#!/usr/bin/env python3
"""Create versioned WFC adapters from the existing generated location engines.
The legacy engines stay unchanged for locations-viewer.html and v2."""
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent/'examples'/'location'
def change(s,a,b):
    if s.count(a)!=1: raise ValueError((s.count(a),a[:80]))
    return s.replace(a,b)
for name in ('locations','cities'):
    target=ROOT/f'{name}-3d-v3.js'
    if target.exists() and target.read_text().startswith('/* Maintained v3 editor adapter:'):
        print(f'Keeping maintained {target.name}; the legacy generator cannot recreate the shared editor adapter.')
        continue
    src=(ROOT/f'{name}-3d.js').read_text()
    src=change(src,'/* GENERATED FILE - do not edit by hand; run scripts/extract-3d-engines.py */','/* GENERATED v3 adapter — run scripts/build-locations-v3-engines.py */')
    src=change(src,'const LGRID=(cx,cz)=>gridChar(clampCell(cx),clampCell(cz));',
      'const LGRID=(cx,cz)=>CURSITE.wfc?window.MannaLocationWFC.codeAt(CURSITE.wfc,cx-CURSITE.gx,cz-CURSITE.gy):gridChar(clampCell(cx),clampCell(cz));')
    src=change(src,'const cl=locate(site);','CURSITE={};const cl=site.wfcOrigin||locate(site);')
    src=change(src,'gx:cl[0],gy:cl[1],','gx:cl[0],gy:cl[1],wfc:site.wfcTerrain||null,tabernacle:site.tabernacle,')
    src=change(src,'seed=(SEEDOV!=null?SEEDOV:(1+hashStr(CURSITE.id)%99989));',
      'seed=CURSITE.wfc?CURSITE.wfc.seed:(SEEDOV!=null?SEEDOV:(1+hashStr(CURSITE.id)%99989));')
    src=change(src,'function wirePointer(){const el=R.domElement;let pd=null;',
      'let PAN_MODE=false;\nfunction wirePointer(){const el=R.domElement;let pd=null;')
    src=change(src,'if(e.shiftKey||e.buttons===2)panBy(dx,dy);','if(PAN_MODE||e.shiftKey||e.buttons===2)panBy(dx,dy);')
    src=change(src,'pan:panByWorld,regen:regen};','pan:panByWorld,regen:regen,setPanMode:value=>{PAN_MODE=!!value}};')
    src=change(src,'function hashStr(s){','const manualWorldLevel=(x,z)=>CURSITE.wfc?window.MannaLocationWFC.levelAt(CURSITE.wfc,Math.floor(x/4),Math.floor(z/4)):null;\nconst manualTileLevel=(x,z)=>manualWorldLevel(x-N/2,z-N/2);\nfunction hashStr(s){')
    if name=='locations':
        src=change(src,'if(Math.hypot(x-mid,z-mid)<9||(PD&&Math.hypot(x-ox,z-oz)<pr+3.5)||kind[x][z]){L=0;ms=false}',
          'const manual=manualTileLevel(x,z);if(manual!==null){L=manual;ms=false}\n    if(Math.hypot(x-mid,z-mid)<9||(PD&&Math.hypot(x-ox,z-oz)<pr+3.5)||kind[x][z]){L=0;ms=false}')
        src=change(src,"function rawH(x,z){const amp=bio('amp',x,z)", "function rawH(x,z){const manual=manualWorldLevel(x,z);if(manual!==null)return G+LV*manual;const amp=bio('amp',x,z)")
        src=change(src,'SINAI_SITE=CURSITE.id==="sinai";','SINAI_SITE=CURSITE.id==="sinai"&&!CURSITE.wfc;')
        src=change(src,'  try{gen()}catch(e){console.error("Manna3D gen failed",e);return false}',
          '  try{gen()}catch(e){console.error("Manna3D gen failed",e);return false}\n  zoom=CURSITE.wfc?.28:.85;proj()')
        src=change(src,'function resetView(){yaw=yawT=PI/4;zoom=.85;tgt.x=0;tgt.z=.5;proj()}',
          'function resetView(){yaw=yawT=PI/4;zoom=CURSITE.wfc?.28:.85;tgt.x=0;tgt.z=.5;proj()}')
    else:
        src=change(src,'if(flat(x,z)||gtype[x][z]===2){L=0;ms=false}',
          'const manual=manualTileLevel(x,z);if(manual!==null){L=manual;ms=false}\n  if(flat(x,z)||gtype[x][z]===2){L=0;ms=false}')
        # A viewer opens a selected site directly, so don't allocate and discard
        # an unrelated default camp before the first open.
        src=change(src,'useTerrain("camp");\n// ======================= adapter:', '// Terrain is allocated lazily when a location is opened.\n// ======================= adapter:')
        src=change(src,'const sd=1+hashStr(CURSITE.id||"city")%99989;',
          'const sd=CURSITE.wfc?CURSITE.wfc.seed:1+hashStr(CURSITE.id||"city")%99989;')
        # The original siege outskirts were always generic sand regardless of
        # the edited biome. Sample the same WFC map across the whole mesh.
        src=change(src,'function H(x,z){if(!HG)return 0;','''const outerCode=(x,z)=>LGRID(CURSITE.gx+Math.floor(x/4),CURSITE.gy+Math.floor(z/4));
function H(x,z){if(!HG)return 0;''')
        src=change(src,'return hgAt(x,z)*(1-k)+o*k}',
          '''if(CURSITE.wfc){const b=outerCode(x,z),amp=AMPEX[b]||.3,water=WATEX[b]||0;
          const manual=manualWorldLevel(x,z);const relief=water?-.08:manual!==null?LVH*manual:(.25+amp*1.85*(.5+.5*Math.sin(x*.16+1)*Math.cos(z*.17)))+(b==="M"?1.7:b==="H"?.6:0);
          return hgAt(x,z)*(1-k)+relief*k}
          return hgAt(x,z)*(1-k)+o*k}''')
        src=change(src,'else{const f=.9+.14*Math.min(1,Math.max(0,h)/1.6);r2=outC[0]*f;g2=outC[1]*f;b2=outC[2]*f}',
          '''else{const f=.9+.14*Math.min(1,Math.max(0,h)/1.6);
          const b=outerCode(x,z),w=CURSITE.wfc?(WATEX[b]||0):0,green=CURSITE.wfc?(GRASEX[b]||0):0,rock=CURSITE.wfc?(ROCEX[b]||0):0;
          r2=(outC[0]*(1-green)+.56*green)*(1-rock)+.68*rock;g2=(outC[1]*(1-green)+.74*green)*(1-rock)+.58*rock;b2=(outC[2]*(1-green)+.37*green)*(1-rock)+.43*rock;
          if(w){r2=.18;g2=.47;b2=.60}r2*=f;g2*=f;b2*=f}''')
        src=change(src,'  // rebuild terrain for this site (cached TERRS are site-specific now)',
          '  PD=false;ox=-99;oz=-99;pr=0;\n  // rebuild terrain for this site (cached TERRS are site-specific now)')
        src=change(src,'yaw=yawT=PI/4;zoom=.8;tgt.x=0;tgt.z=0;userMoved=0;focus=null;shake=0;',
          'yaw=yawT=PI/4;zoom=CURSITE.wfc?.45:.8;tgt.x=0;tgt.z=0;userMoved=0;focus=null;shake=0;')
        src=change(src,'function resetView(){yaw=yawT=PI/4;zoom=.8;tgt.x=0;tgt.z=0;proj()}',
          'function resetView(){yaw=yawT=PI/4;zoom=CURSITE.wfc?.45:.8;tgt.x=0;tgt.z=0;proj()}')
    (ROOT/f'{name}-3d-v3.js').write_text(src)
