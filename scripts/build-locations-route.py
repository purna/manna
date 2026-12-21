#!/usr/bin/env python3
"""Bundle the Israelites' route (Numbers 33) for the v5 game.

Reads examples/locations/camp-*.json (the 35 named halts, each with a
marchOrder, coordinates and camp qualities) and writes:

  v5/js/locations-route.js          window.MANNA_ROUTE = { halts: [...] }
  v5/dist/js/locations-route.js     deployed copy

Halts at playable stations are snapped onto the game's own STATIONS
coordinates so the route line meets the station pins. Regenerate after
editing the location JSONs:  python3 scripts/build-locations-route.py
"""
import json, pathlib, re, shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent

def station_coords():
    """id -> (ax, ay) parsed from STATIONS in v5/js/game/01-boot-core.js."""
    out = {}
    src = (ROOT / 'v5/js/game/01-boot-core.js').read_text()
    block = src[src.index('const STATIONS'):]
    for m in re.finditer(r"id:'([a-z-]+)', name:'([^']+)', ax:(\d+), ay:(\d+)", block):
        out[m.group(1)] = (int(m.group(3)), int(m.group(4)))
    return out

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
            'order': j.get('marchOrder'), 'id': j.get('id'), 'name': j.get('name'),
            'ax': ax, 'ay': ay, 'station': sid or None,
            'biome': (j.get('terrain') or {}).get('biome'),
            'qualities': {k: q.get(k, 0) for k in ('water','pasture','wood','stone','shelter') if q.get(k) is not None},
            'capacity': j.get('capacitySouls'), 'region': j.get('region'),
            'summary': j.get('summary')
        })
    halts = [h for h in halts if h['order'] and h['ax'] is not None]
    halts.sort(key=lambda h: h['order'])
    payload = 'window.MANNA_ROUTE = ' + json.dumps({'halts': halts}, ensure_ascii=False) + ';\n'
    for p in ['v5/js/locations-route.js', 'v5/dist/js/locations-route.js']:
        dst = ROOT / p
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_text('/* Generated from examples/locations/camp-*.json — keep in sync. */\n' + payload)
    print(f'{len(halts)} halts, orders {halts[0]["order"]}..{halts[-1]["order"]}')

if __name__ == '__main__':
    main()
