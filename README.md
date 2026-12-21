# MANNA — Forty Years in the Wilderness

MANNA is a single-player, Exodus-inspired wilderness survival, settlement-management and educational strategy game. Lead the Israelites as Moses, allocate tribal crews, keep the camp fed and protected, judge disputes according to Mosaic law, and guide the people towards the Holy Land.

## Play

- [Play MANNA](https://purna.github.io/manna/)
- [GitHub repository](https://github.com/purna/manna)
- [English](en.html) · [Español](es.html)
- [Watch the trailer](promo/manna-promo.mp4)

[![MANNA promotional video poster](promo/manna-promo-poster.jpg)](promo/manna-promo.mp4)

**Current development build: v6 (game version 2.6.0).** The default Pages build exports it to `dist/v6/` alongside the landing page and trailer. The public site will update only after a successful GitHub Pages deployment. The v5 source remains available for reference; older published v5 game bookmarks redirect to v6 with their language selection preserved.

## Current game status

| System | Current state |
| --- | --- |
| Wilderness campaign | A 40-year game calendar (3,360 game days), streamed 3D isometric terrain, changing camp sites, route map, Pillar of Cloud and Fire, and wilderness stations. |
| Tribal and camp management | Daily crew assignments, finite local resources, manna/water requirements, household contributions, fatigue, morale, health and weekly camp conditions. |
| Stores and construction | Projected Stores forecasts the next delivery and construction capacity. Five collection-history charts record actual manna, water, wood, stone and wool over the journey. Tents, pens, stores, sentry posts and towers support the camp. |
| Judgement and Mosaic law | City Gate hearings with randomised questions/answers, distinct correct/incorrect feedback, source references and increasing difficulty. The linked Mosaic Law study includes a 613-commandment catalogue; the procedural exercises cover those law IDs rather than claiming 613 bespoke court scenarios. |
| Story Chronicle | 66 scheduled narrative decisions across the campaign, with translated English and Spanish introductions, choices and outcomes. All 40 years have bilingual summaries, geography, gameplay focus and timetable; actual recorded station visits appear separately from narrative settings. |
| Named tactical encounters | Six encounters follow their story milestones: Rephidim, First Hormah, Arad, Jahaz, Edrei and Midian. First Hormah has its own foe ID; Jahaz and Edrei can both occur in the same month. Ordinary raids remain separate. |
| Localisation and saves | English/Spanish launch options, local browser saves, JSON import/export, rolling backups, retained pre-Chronicle save and compatibility with earlier saves. |
| Terrain authoring | The [Locations Viewer v3](examples/locations-viewer-v3.html) provides 57 sourced location/encounter cards, full terrain thumbnails, sea-locked 28×28 WFC generation, pan/rotate/zoom, voxel raise/lower brushes, undo and JSON export. Imported biome and elevation edits feed the game’s procedural terrain; water and fixed gameplay landmarks are protected. |

## Development and verification

From the repository root:

```bash
npm install
npm run dev          # develop v6 with Vite
npm test             # v6 game regression tests
npm run test:viewer  # WFC viewer, coast lock and voxel tests
npm run test:campaign
npm run build:pages  # v6 production build → dist/
python3 -m http.server 5500 --directory dist
```

Open [http://localhost:5500/](http://localhost:5500/) for the language landing page. You can also open `/v6/index.html?lang=en` or `/v6/index.html?lang=es`. The game needs HTTP to load its translation and other game data reliably.

The latest local regression pass and controlled accelerated campaign are described below. These checks do not represent a complete real-device graphical playthrough.

- 123 game regression tests and six terrain-viewer tests passed in the v6 development baseline.
- The controlled accelerated campaign reached Year 40, day 3,360, resolved all 66 story events, verified the six named encounter unlock days and exercised 479 regular raid/court transitions. Tactical outcomes and rendering were fixtures, not AI combat victories.
- Isolated browser tests checked the story/Chronicle, Spanish mobile layouts, collection history, terrain sculpting and export. Actual physical-phone performance and full graphical combat still need a dedicated playtest.

### Terrain and timeline authoring

Open the [Locations Viewer v3](examples/locations-viewer-v3.html), edit a site and export terrain JSON. Preview or apply the export against the **v6** registry:

```bash
npm run terrain:import -- ~/Downloads/manna-terrain-yam-suf.json --dry-run
npm run terrain:import -- ~/Downloads/manna-terrain-yam-suf.json
npm run terrain:list
npm run build
```

Import changes only the tracked v6 terrain override registry; conflicting overlapping edits are rejected. The authored geography remains intact. See the [terrain import guide](docs/patches/MANNA_TERRAIN_SCENE_IMPORT.md).

After editing source story translations or location dossiers, update the current source with:

```bash
python3 scripts/split-events-chronicle.py
python3 scripts/build-locations-route.py
```

Then rebuild normally rather than editing generated files in `dist/`.

## Priorities / known limits

- Balance the proportion of stores and livestock lost in raids against weekly order penalties, and review long-term livestock growth. A previous mixed-strategy campaign exposed disproportionately severe order loss despite healthy tribes and adequate food/water.
- Complete real graphical tactical battles, full keyboard/touch and physical mobile playtesting, and longer mixed-strategy campaigns.
- Review educational content and disputed biblical geographical identifications. Candidate map links are not proof of exact historical locations.
- Author more varied law-specific hearing scenarios and continue checking English/Spanish content coverage.
- Verify GitHub Pages deployment and the live site after publishing the v6 build.

## Project structure

- [v6 source](v6/) · [feature tracker](v6/FEATURES.md) · [architecture](v6/ARCHITECTURE.md) · [testing guide](v6/TESTING.md)
- [Story events implementation plan](docs/patches/MANNA_STORY_EVENTS_IMPLEMENTATION_PLAN.md)
- [Mosaic Law study](examples/judgements/mosaic-law/)
- [Earlier project direction](docs/SOURCE_OF_TRUTH.md) and [campaign plan](docs/IMPLEMENTATION_PLAN.md)
- `v1/` → `v5/`: historical development versions retained; v6 is the default source for new work.
