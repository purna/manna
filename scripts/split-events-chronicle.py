#!/usr/bin/env python3
"""Split the story-event locale files into per-year chronicle files.

The Story Chronicle spans the 3,360-day, 40-year campaign.
Instead of one big locales/events/<lang>.json, write:

  locales/events/<lang>/common.json     UI strings (story.chronicle, ...)
  locales/events/<lang>/year-NN.json    event texts for in-game year NN

Each event belongs to the year of its `day` in STORY_SEQUENCE
(12 months x 7 game days per year). All 40 year files are emitted;
every year includes a translated planning summary and narrative geography.
Regenerate after editing the events catalogues:  python3 scripts/split-events-chronicle.py
"""
import json, re, pathlib, collections

ROOT = pathlib.Path(__file__).resolve().parent.parent
GAME = ROOT / json.loads((ROOT / 'scripts/game-version.json').read_text())['version']
DATA = GAME / 'js/game/00-story-data.js'
LANGS = [lang for lang in json.loads((GAME / 'locales/locales.json').read_text())
         if (GAME / f'locales/events/{lang}.json').is_file()]
# Match the actual game calendar, not an ordinary 360-day calendar.
BOOT = GAME / 'js/game/01-boot-core.js'
def calendar_constant(name):
    return int(re.search(r'const ' + name + r'\s*=\s*(\d+);', BOOT.read_text()).group(1))

YEARS = calendar_constant('TOTAL_YEARS')
DAYS_PER_MONTH = calendar_constant('DAYS_PER_MONTH')
DAYS_PER_YEAR = DAYS_PER_MONTH * calendar_constant('MONTHS_PER_YEAR')

def events_by_day():
    """Map event id -> exact absolute game day, parsed from STORY_SEQUENCE."""
    out = {}
    for m in re.finditer(r'\{"id":\s*"([^"]+)",\s*"day":\s*(\d+)', DATA.read_text()):
        ev, day = m.group(1), int(m.group(2))
        if not 1 <= day <= YEARS * DAYS_PER_YEAR or ev in out:
            raise ValueError(f'Invalid or duplicate event {ev}: day {day}')
        out[ev] = day
    return out

def events_by_year():
    return {ev: (day-1)//DAYS_PER_YEAR+1 for ev, day in events_by_day().items()}

def runtime_timetable():
    # Keep authored annual prose independent of game scheduling, but make each
    # yearly JSON useful as a planning reference even outside the Chronicle.
    encounters = (GAME / 'js/game/06-encounters.js').read_text()
    table = encounters.split('const SIEGE_BATTLES = {', 1)[1].split('};', 1)[0]
    schedule = collections.defaultdict(list)
    days = events_by_day()
    for story_id, name in re.findall(r"'([a-z-]+)':\s*\{[^}]*?name:'([^']+)'", table):
        day = days[story_id]
        y = (day-1)//DAYS_PER_YEAR+1
        m = (day-1)%DAYS_PER_YEAR//DAYS_PER_MONTH+1
        d = (day-1)%DAYS_PER_MONTH+1
        schedule[y].append((m,d,name))
    if sum(map(len,schedule.values())) != 6:
        raise ValueError('Expected all six narrative-linked encounters')
    trials = (GAME / 'js/game/08-trials.js').read_text()
    court = trials.split('function courtDifficulty(round){',1)[1].split('}',1)[0]
    tiers = [(int(y), name) for y, name in re.findall(r"if \(y <= (\d+)\) return '([^']+)';",court)]
    fallback = re.findall(r"return '([^']+)';",court)[-1]
    return schedule, tiers, fallback

def annual_timetable(src, lang, year, schedule, tiers, fallback):
    encounter_names = json.loads((GAME / f'locales/{lang}/encounters.json').read_text())
    level = next((name for limit,name in tiers if year <= limit), fallback)
    court = src['story.annualCourt'].format(level=src[f'story.court.{level}'])
    options = [src['story.annualEncounterLine'].format(m=m,d=d,name=encounter_names.get(name,name))
               for m,d,name in sorted(schedule[year])]
    listed = '; '.join(options) if options else src['story.annualNoScheduledEncounters']
    return court + ' ' + src['story.annualEncounters'] + ': ' + listed + '. ' + src['story.annualEncounterNote']

def main():
    year_of = events_by_year()
    schedule, tiers, fallback = runtime_timetable()
    manifest = json.loads((GAME / 'locales/locales.json').read_text())
    for lang in LANGS:
        source_path = GAME / f'locales/events/{lang}.json'
        src = json.loads(source_path.read_text())
        # These strings are generated from runtime data, not author guesses.
        for y in range(1, YEARS+1):
            src[f'story.year.{y:02d}.timetable'] = annual_timetable(src, lang, y, schedule, tiers, fallback)
        source_path.write_text(json.dumps(src,ensure_ascii=False,indent=2)+'\n')
        common, years = {}, collections.defaultdict(dict)
        for key, text in src.items():
            m = re.match(r'story\.([^.]+)\.', key)
            ev = m.group(1) if m else None
            annual = re.fullmatch(r'story\.year\.(\d{2})\.(title|summary|focus|locations|timetable)', key)
            if annual:
                y = int(annual.group(1))
                if not 1 <= y <= YEARS:
                    raise ValueError(f'Invalid annual summary key {key}')
                years[y][key] = text
            elif ev and ev in year_of:
                years[year_of[ev]][key] = text
            else:
                common[key] = text
        base = GAME / f'locales/events/{lang}'
        base.mkdir(parents=True, exist_ok=True)
        (base / 'common.json').write_text(json.dumps(common, ensure_ascii=False, indent=2) + '\n')
        for y in range(1, YEARS + 1):
            for field in ('title','summary','focus','locations','timetable'):
                key = f'story.year.{y:02d}.{field}'
                if not years[y].get(key):
                    raise ValueError(f'{lang}: missing {key}')
            (base / f'year-{y:02d}.json').write_text(
                json.dumps(years[y], ensure_ascii=False, indent=2) + '\n')
        # point the manifest at the split catalogue
        manifest[lang]['events'] = f'events/{lang}/common.json'
        manifest[lang]['eventsDir'] = f'events/{lang}'
        populated = sorted(set(year_of.values()))
        print(f'{lang}: common {len(common)} keys, {YEARS} populated year files; '
              f'{len(year_of)} scheduled story milestones across years {", ".join(map(str, populated))}')
    (GAME / 'locales/locales.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    # Build/publish copies are generated by the normal npm run build workflow.

if __name__ == '__main__':
    main()
