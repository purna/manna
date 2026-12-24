#!/usr/bin/env python3
"""Bundle the Israelites' route (Numbers 33) for the current game.

Reads examples/locations/camp-*.json (named halts with coordinates and camp qualities; the nine supplementary
Numbers 33 dossiers receive stable appended runtime orders) and writes:

  <current>/js/locations-route.js   window.MANNA_ROUTE = { halts: [...] }
The regular build stages the deployed copy.

Halts at playable stations are snapped onto the game's own STATIONS
coordinates so the route line meets the station pins. Regenerate after
editing the location JSONs:  python3 scripts/build-locations-route.py
"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
GAME = ROOT / json.loads((ROOT / 'scripts/game-version.json').read_text())['version']

def station_coords():
    """id -> (ax, ay) parsed from STATIONS in current js/game/01-boot-core.js."""
    out = {}
    src = (GAME / 'js/game/01-boot-core.js').read_text()
    block = src[src.index('const STATIONS'):]
    for m in re.finditer(r"id:'([a-z-]+)', name:'([^']+)', ax:(\d+), ay:(\d+)", block):
        out[m.group(1)] = (int(m.group(3)), int(m.group(4)))
    return out

# Preserve the original 35 runtime order numbers for saves/editor references.
# The geographic atlas uses canonical Numbers 33 order, not this legacy index.
SUPPLEMENTARY = ['by-red-sea','rissah','kehelathah','mount-shapher','haradah','hor-haggidgad','jotbathah','abronah','ezion-geber']

def main():
    stations = station_coords()
    halts = []
    for f in sorted((ROOT / 'examples/locations').glob('camp-*.json')):
        j = json.loads(f.read_text())
        c = j.get('coordinates') or {}
        ax, ay = c.get('ax'), c.get('ay')
        sid = j.get('stationId')
        if sid in stations:
            ax, ay = stations[sid]          # keep the route on the station pins
        q = j.get('campQualities') or {}
        halts.append({
            'order': j.get('marchOrder') or (36+SUPPLEMENTARY.index(j['id']) if j['id'] in SUPPLEMENTARY else None), 'id': j.get('id'), 'name': j.get('name'),
            'ax': ax, 'ay': ay, 'station': sid or None,
            'biome': (j.get('terrain') or {}).get('biome'),
            'qualities': {k: q.get(k, 0) for k in ('water','pasture','wood','stone','shelter') if q.get(k) is not None},
            'capacity': j.get('capacitySouls'), 'region': j.get('region'),
            'summary': j.get('summary'), 'scripture': j.get('scripture')
        })
    halts = [h for h in halts if h['order'] and h['ax'] is not None]
    halts.sort(key=lambda h: h['order'])
    payload = 'window.MANNA_ROUTE = ' + json.dumps({'halts': halts}, ensure_ascii=False) + ';\n'
    dst = GAME / 'js/locations-route.js'
    dst.write_text('/* Generated from examples/locations/camp-*.json — keep in sync. */\n' + payload)
    print(f'{len(halts)} halts, orders {halts[0]["order"]}..{halts[-1]["order"]}')

if __name__ == '__main__':
    main()
