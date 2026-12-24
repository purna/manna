"""Embed an offline, borderless regional extract of Natural Earth 1:50m physical vectors.

Inputs: official ne_50m_land.geojson, ne_50m_lakes.geojson and
ne_50m_rivers_lake_centerlines.geojson, named land.geojson, lakes.geojson and
rivers_lake_centerlines.geojson in the supplied directory.
Natural Earth public-domain data: https://www.naturalearthdata.com/downloads/50m-physical-vectors/
Modern physical geography is illustrative; no modern political boundaries or reservoirs.
"""
import json, sys
from pathlib import Path
src=Path(sys.argv[1])
root=Path(__file__).resolve().parents[1]
version=json.loads((root/'scripts/game-version.json').read_text())['version']
target=root/version/'js/journey-geography.js'
# Extra margin permits tall/landscape windows and pan without artificial edges.
WEST,EAST,SOUTH,NORTH=20,45,18,40
def clip_ring(ring):
    pts=ring[:-1] if ring[0]==ring[-1] else ring
    for axis,bound,sign in [(0,WEST,1),(0,EAST,-1),(1,SOUTH,1),(1,NORTH,-1)]:
        if not pts:return []
        out=[]
        for a,b in zip(pts[-1:]+pts[:-1],pts):
            ai=(a[axis]-bound)*sign>=0;bi=(b[axis]-bound)*sign>=0
            if ai!=bi:
                t=(bound-a[axis])/(b[axis]-a[axis])
                out.append([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])
            if bi:out.append(b)
        pts=out
    return [[round(lat,4),round(lon,4)] for lon,lat in pts] if len(pts)>=3 else []
def shapes(layer):
    return json.loads((src/(layer+'.geojson')).read_text())['features']
land=[]
for f in shapes('land'):
    g=f['geometry']; polys=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
    for polygon in polys:
        ring=clip_ring(polygon[0])
        if ring:land.append(ring)
lakes=[]
for f in shapes('lakes'):
    if f['properties'].get('name') not in ('Dead Sea','Sea of Galilee'):continue
    g=f['geometry'];polys=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
    for polygon in polys:
        ring=clip_ring(polygon[0])
        if ring:lakes.append(ring)
rivers=[]
for f in shapes('rivers_lake_centerlines'):
    if f['properties'].get('featurecla')!='River' or f['properties'].get('name') not in ('Nile','Jordan'):continue
    g=f['geometry'];lines=[g['coordinates']] if g['type']=='LineString' else g['coordinates']
    for line in lines:
        if any(WEST<=lon<=EAST and SOUTH<=lat<=NORTH for lon,lat in line):
            rivers.append([[round(lat,4),round(lon,4)] for lon,lat in line])
data={'source':'Natural Earth 1:50m physical vectors','bounds':[WEST,SOUTH,EAST,NORTH],'land':land,'lakes':lakes,'rivers':rivers}
s=target.read_text()
start='  // BEGIN GENERATED NATURAL EARTH BASEMAP\n'
end='  // END GENERATED NATURAL EARTH BASEMAP\n'
block=start+'  const BASEMAP = '+json.dumps(data,separators=(',',':'))+';\n'+end
if start in s:s=s[:s.index(start)]+block+s[s.index(end)+len(end):]
else:s=s.replace('  root.MannaJourneyGeography=',block+'  root.MannaJourneyGeography=').replace('coordinate,itinerary});','coordinate,itinerary,basemap:BASEMAP});')
target.write_text(s)
print(f'Natural Earth: {len(land)} land polygons, {len(lakes)} lake polygons, {len(rivers)} river lines; {len(block)} bytes')
