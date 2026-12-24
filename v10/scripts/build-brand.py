"""Build editable, self-contained SVG brand masters from the local Cinzel fonts.
Run from any directory using Python with fontTools. Raster exports are produced
by render-brand.cjs; no external assets or network access required.
"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
P=Path(__file__).resolve().parents[1]
B=P/'assets/graphics/brand'
B.mkdir(parents=True,exist_ok=True)
(B/'concepts').mkdir(exist_ok=True)
GOLD='#E8B84A'; LIGHT='#F6DC94'; INK='#23180F'; DARK='#18100B'; CREAM='#F5E8CA'
# Two complementary forms: a scalloped cloud rising at left, fire at right.
# The broad separation and single internal sweep remain recognizable at 16 px.
cloud='M46 16C37 13 29 19 28 27C17 26 12 35 15 43C5 50 10 63 20 66C17 76 26 83 35 81L46 90C35 76 32 65 36 54C41 41 53 31 46 16Z'
flame='M58 10C53 26 71 33 69 45C77 40 81 33 80 27C95 47 93 62 81 74C75 80 70 84 70 90H51C39 78 37 66 44 54C51 43 62 37 58 25C55 35 46 42 42 45C45 32 57 21 58 10Z'
# Additional simplified flame mark for concept B and paired discs for C.
concept_b='M50 8C47 26 16 47 16 66C16 85 31 94 50 94C69 94 84 82 84 65C84 48 66 32 63 25C65 46 53 51 46 58C40 65 42 72 46 77C28 69 34 53 42 42C51 29 53 20 50 8Z'
def svg(body,box='0 0 100 100',title='MANNA — pillar of cloud and fire'):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" role="img" aria-labelledby="title"><title id="title">{title}</title>{body}</svg>\n'
def pillar(a=GOLD,b=LIGHT):
    return f'<path fill="{a}" d="{cloud}"/><path fill="{b}" d="{flame}"/>'
# Owner-edited favicon is authoritative. Read its two visible fire paths,
# and retain exact full tile artwork for installed/browser icons.
import xml.etree.ElementTree as ET
owner=P/'favicon.svg'
owner_xml=ET.fromstring(owner.read_text())
ns={'s':'http://www.w3.org/2000/svg'}
outer=owner_xml.find('s:path[@class="st3"]',ns)
inner=owner_xml.find('s:path[@class="st4"]',ns)
if outer is None or inner is None:
    raise RuntimeError('Owner favicon path identifiers changed; review before regenerating the transparent symbol.')
def mark(a=GOLD,b='#F0E2C4'):
    return f'<g transform="translate(0 0) scale(1.52)"><path fill="{a}" d="{outer.attrib["d"]}"/><path fill="{b}" d="{inner.attrib["d"]}"/></g>'
def tile(m=mark(),r=20,maskable=False):
    # Maskable: full bleed opaque ground; emblem fits inside 80% safe circle.
    if maskable: return svg(f'<path fill="{INK}" d="M0 0H100V100H0Z"/><g transform="translate(16 16) scale(.68)">{m}</g>')
    return svg(f'<rect x="1" y="1" width="98" height="98" rx="{r}" fill="{INK}"/><rect x="3" y="3" width="94" height="94" rx="{r-2}" fill="none" stroke="#825E28" stroke-width="2"/><g transform="translate(9 9) scale(.82)">{m}</g>')
def out(name,data): (B/name).write_text(data)
out('concepts/a-pillar.svg',tile(pillar()))
out('concepts/b-flame.svg',tile(f'<path fill="{GOLD}" d="{concept_b}"/>'))
out('concepts/c-seal.svg',tile(f'<circle cx="50" cy="50" r="43" fill="none" stroke="{GOLD}" stroke-width="5"/><path fill="{LIGHT}" d="M17 43q7-12 18-10q2-16 17-16q16 0 20 16q13 0 12 13H17Z"/><path fill="{GOLD}" d="M49 47C47 58 33 65 35 75C37 88 62 89 66 75C70 63 53 55 49 47Z"/>'))
out('symbol.svg',svg(mark()))
out('symbol-mono-gold.svg',svg(mark(GOLD,GOLD)))
out('symbol-mono-dark.svg',svg(mark(INK,INK)))
out('symbol-mono-light.svg',svg(mark(CREAM,CREAM)))
# Do not overwrite favicon.svg. Use the exact owner tile for normal icons.
(B/'icon.svg').write_bytes(owner.read_bytes())
# Embed the two-color mark over full-bleed opaque brown; safe mask inset.
out('icon-maskable.svg',svg(f'<rect width="100" height="100" fill="{INK}"/><g transform="translate(15 15) scale(.70)">{mark()}</g>'))
def outlined(text,font_file,size,tracking,baseline,x,fill):
    font=TTFont(P/'fonts'/font_file); gs=font.getGlyphSet(); cmap=font.getBestCmap(); units=font['head'].unitsPerEm; scale=size/units
    widths=[gs[cmap[ord(c)]].width*scale for c in text]
    total=sum(widths)+tracking*(len(text)-1)
    parts=[]
    for c,w in zip(text,widths):
        pen=SVGPathPen(gs); gs[cmap[ord(c)]].draw(TransformPen(pen,(scale,0,0,-scale,x,baseline)))
        if pen.getCommands(): parts.append(f'<path fill="{fill}" d="{pen.getCommands()}"/>')
        x+=w+tracking
    return ''.join(parts),total
def centered(text,f,size,tr,base,cx,fill):
    _,w=outlined(text,f,size,tr,base,0,fill)
    p,_=outlined(text,f,size,tr,base,cx-w/2,fill)
    return p
word='Cinzel-700-normal.ttf'; regular='Cinzel-600-normal.ttf'
out('wordmark.svg',svg(centered('MANNA',word,86,5,74,210,GOLD),'0 0 420 90','MANNA'))
out('wordmark-dark.svg',svg(centered('MANNA',word,86,5,74,210,INK),'0 0 420 90','MANNA'))
out('lockup.svg',svg(f'<g transform="translate(152 2) scale(1.16)">{mark()}</g>'+centered('MANNA',word,83,5,182,210,GOLD)+centered('FORTY YEARS IN THE WILDERNESS',regular,17,1.0,214,210,CREAM),'0 0 420 230','MANNA — Forty Years in the Wilderness'))
out('lockup-horizontal.svg',svg(f'<g transform="translate(3 1) scale(1.15)">{mark()}</g>'+centered('MANNA',word,76,5,72,340,GOLD)+centered('FORTY YEARS IN THE WILDERNESS',regular,16,1,98,340,CREAM),'0 0 560 116','MANNA — Forty Years in the Wilderness'))
out('lockup-light.svg',svg(f'<g transform="translate(152 2) scale(1.16)">{mark("#A67527",INK)}</g>'+centered('MANNA',word,83,5,182,210,INK)+centered('FORTY YEARS IN THE WILDERNESS',regular,17,1,214,210,INK),'0 0 420 230','MANNA — Forty Years in the Wilderness'))
# Preserve prior mark as source-history before replacing current references.
old=P/'assets/graphics/ui/logo.svg'
history=B/'previous-v8-logo.svg'
if not history.exists(): history.write_bytes(old.read_bytes())
old.write_bytes((B/'icon.svg').read_bytes())

