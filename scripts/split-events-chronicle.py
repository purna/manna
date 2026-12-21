#!/usr/bin/env python3
"""Split the story-event locale files into per-year chronicle files.

The Story Chronicle will eventually span 14,400 days (40 in-game years).
Instead of one big locales/events/<lang>.json, write:

  locales/events/<lang>/common.json     UI strings (story.chronicle, ...)
  locales/events/<lang>/year-NN.json    event texts for in-game year NN

Each event belongs to the year of its `day` in STORY_SEQUENCE
(12 months x 30 days per year). Regenerate after editing the events
catalogues:  python3 scripts/split-events-chronicle.py
"""
import json, re, pathlib, collections, shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / 'v5/js/game/00-story-data.js'
LANGS = ['en', 'es']
YEARS = 40

def events_by_year():
    """Map event id -> in-game year, parsed from STORY_SEQUENCE."""
    out = {}
    for m in re.finditer(r'\{"id":\s*"([^"]+)",\s*"day":\s*(\d+)', DATA.read_text()):
        ev, day = m.group(1), int(m.group(2))
        out[ev] = min(YEARS, (day - 1) // 360 + 1)
    return out

def main():
    year_of = events_by_year()
    manifest = json.loads((ROOT / 'v5/locales/locales.json').read_text())
    for lang in LANGS:
        src = json.loads((ROOT / f'v5/locales/events/{lang}.json').read_text())
        common, years = {}, collections.defaultdict(dict)
        for key, text in src.items():
            m = re.match(r'story\.([^.]+)\.', key)
            ev = m.group(1) if m else None
            if ev and ev in year_of:
                years[year_of[ev]][key] = text
            else:
                common[key] = text
        base = ROOT / f'v5/locales/events/{lang}'
        base.mkdir(parents=True, exist_ok=True)
        (base / 'common.json').write_text(json.dumps(common, ensure_ascii=False, indent=2) + '\n')
        for y in sorted(years):
            (base / f'year-{y:02d}.json').write_text(
                json.dumps(years[y], ensure_ascii=False, indent=2) + '\n')
        # point the manifest at the split catalogue
        manifest[lang]['events'] = f'events/{lang}/common.json'
        manifest[lang]['eventsDir'] = f'events/{lang}'
        print(f'{lang}: common {len(common)} keys, '
              f'{len(years)} year files ({", ".join(str(y) for y in sorted(years))})')
    (ROOT / 'v5/locales/locales.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    # mirror into the deployed dist copy
    for rel in ['locales/locales.json']:
        dst = ROOT / 'v5/dist' / rel
        if dst.parent.exists():
            shutil.copy2(ROOT / 'v5' / rel, dst)
    dist_events = ROOT / 'v5/dist/locales/events'
    if dist_events.exists():
        for lang in LANGS:
            (dist_events / lang).mkdir(parents=True, exist_ok=True)
            shutil.copy2(ROOT / f'v5/locales/events/{lang}/common.json',
                         dist_events / lang / 'common.json')
            for f in (ROOT / f'v5/locales/events/{lang}').glob('year-*.json'):
                shutil.copy2(f, dist_events / lang / f.name)
    print('dist synced')

if __name__ == '__main__':
    main()
