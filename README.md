# MANNA — Forty Years in the Wilderness

MANNA is a single-player, Exodus-inspired wilderness survival, settlement-management and educational strategy game. Lead the Israelites as Moses, allocate tribal crews, keep the camp fed and protected, judge disputes according to Mosaic law, and guide the people towards the Holy Land.

## Play

- [Play MANNA](https://purna.github.io/manna/)
- [GitHub repository](https://github.com/purna/manna)
- [English](en.html) · [Español](es.html) · [עברית](he.html) · [العربية](ar.html)
- [Watch the trailer](promo/manna-promo.mp4)

[![MANNA promotional video poster](promo/manna-promo-poster.jpg)](promo/manna-promo.mp4)

**Current development milestone: [v10 / 1.0.0-beta.1](v10/README.md), private beta.** Use `npm run dev:beta`, `npm run test:beta` and `npm run build:beta`. The stable local distribution remains v9 until separately approved for promotion. See [beta acceptance](v10/BETA_ACCEPTANCE.md).

**Stable local distribution: v9 (0.9.0), promoted on 24 December 2026.** [Final local QA](v9/FINAL_0_9_QA.md). The owner requested the local promotion; the root Pages build now exports v9 directly to `dist/`, with the illustrated landing at `dist/index.html` and playable shell at `dist/game.html`. English, Spanish, Hebrew and Arabic pages and legacy landing links remain compatible. V8 is retained as the rollback source. The original soundtrack is deferred, and physical-device, continuous manual campaign and long-duration stability acceptance remain open. The public site changes only after a successful GitHub Pages deployment; no remote push or deployment has been made.

**Share and install:** the game has landscape and portrait screenshot cards, Facebook/X sharing links, search metadata and a complete offline web-app cache. The normal site, a local unpacked Chrome extension, and a Facebook Instant Games upload candidate are built separately. See [installation and sharing](docs/INSTALL_AND_SHARE.md), [Chrome extension](extensions/chrome/README.md) and [Facebook packaging](docs/FACEBOOK_INSTANT_GAMES.md).

## Release roadmap

[Final roadmap: 0.7 → 0.8 → 0.9 → 1.0 Beta](docs/MANNA_BETA_ROADMAP.md) — gameplay and Scripture audit, music and brand, physical-device testing, promotional assets and release gates.

## Current game status

| System | Current state |
| --- | --- |
| Wilderness campaign | A 40-year game calendar (3,360 game days), streamed 3D isometric terrain with a 5×5 visible region window (high-detail playable 3×3 plus a lower-detail outer ring), changing camp sites, full-panel editable SVG map artwork with live terrain, route and marker overlays, Pillar of Cloud and Fire, and wilderness stations. The journey map reveals recorded camps and stations rather than future stops; choose the Saudi / Midian (default) or Traditional Sinai geographic interpretation in Settings. |
| Journey objectives | The Journey button opens a bilingual checklist of the current landmark and daily camp objectives, with live resource requirements, completion feedback, and recent confirmed task history. The system records actual outcomes without additional gameplay rewards or revealing future locations. |
| Tribal and camp management | Daily crew assignments, finite local resources, provisions carried out of Egypt, manna and Sabbath rules unlocked at their story milestones, water requirements, household contributions, fatigue, morale, health and weekly camp conditions. |
| Stores and construction | Projected Stores forecasts the next delivery and construction capacity. Five collection-history charts record actual manna, water, wood, stone and wool over the journey. Tents, pens, stores, sentry posts and towers support the camp. |
| Judgement and Mosaic law | City Gate hearings unlock after Jethro’s counsel, and the case pool grows as the source laws are introduced in the story. Randomised questions/answers, distinct correct/incorrect feedback, source references and increasing difficulty. The linked Mosaic Law study includes a 613-commandment catalogue; the procedural exercises cover those law IDs rather than claiming 613 bespoke court scenarios. |
| Story Chronicle | 66 scheduled narrative decisions across the campaign, with translated English and Spanish introductions, choices and outcomes. All 40 years have bilingual summaries, geography, gameplay focus and timetable; actual recorded station visits appear separately from narrative settings. |
| Named tactical encounters | Six encounters follow their story milestones: Rephidim, First Hormah, Arad, Jahaz, Edrei and Midian. First Hormah has its own foe ID; Jahaz and Edrei can both occur in the same month. Ordinary raids remain separate. |
| Sanctuary and census | The camp begins with an ordinary assembly area. Tabernacle preparations, the complete sanctuary, priestly blessings and the first formal census appear only at their acknowledged narrative milestones. Population estimates are shown before the census. |
| Localisation and saves | English/Spanish/Hebrew/Arabic launch options, local browser saves, JSON import/export, rolling backups, retained pre-Chronicle save and compatibility with earlier saves. |
| Terrain authoring | The [Locations Viewer v3](examples/location/) provides 67 sourced location/encounter cards, full terrain thumbnails, sea-locked 40×40 WFC generation, pan/rotate/zoom, continuous raise/lower/smooth/sharpen and biome painting, graduated foothills and source-linked summits, 0–8 height levels, undo, individual JSON and all-scene ZIP export, with Egypt / Red Sea Crossing / Wilderness filters. Imported biome and elevation edits feed the game’s procedural terrain; water and fixed gameplay landmarks are protected. See [Examples and studies](#examples-and-studies) for the other working demos. |

## Development and verification

From the repository root:

```bash
npm install
npm run dev          # develop v9 with Vite
npm test             # v9 game regression tests
npm run test:viewer  # WFC viewer, coast lock and voxel tests
npm run test:campaign
npm run build:pages  # v9 production build → dist/
python3 -m http.server 5500 --directory dist
```

Open [http://localhost:5500/](http://localhost:5500/) to choose a language and launch the game. Direct play is available at `/game.html?lang=en` (or `es`, `he`, `ar`). The in-game Settings still allow switching languages. The game needs HTTP to load its translation and other game data reliably.

The geographical atlas contains both 42-station Numbers 33 route hypotheses. The terrain editor now includes all 42 Numbers 33 camps in canonical order plus Arnon and Paran, seven battle scenes and 16 practice scenes. Nine of the Numbers 33 sites are new exportable editor terrain scenes; the simulation still uses the previous 35 authored halts (including eight interactive story stations) until those additional halts are integrated into the campaign. The route preference changes the illustrated geography, not the stable synthetic terrain coordinates or existing campaign saves.

The inherited v7 regression and controlled accelerated campaign are described below. Current v9 results are recorded in [final candidate QA](v9/FINAL_0_9_QA.md). These checks do not represent a complete real-device graphical playthrough.

- A documented v7 regression pass covers the game and registered terrain scenes: 268/268 game tests pass in the latest pass; 19/19 viewer tests passed in the previous terrain pass. The controlled 40-year accelerated campaign also validates story-gated landmark and court progression.
- The controlled accelerated campaign reached Year 40, day 3,360, resolved all 66 story events, verified the six named encounter unlock days, all eight chronological landmark-arrival fixtures and exercised 479 regular raid transitions and 478 court sessions (956 petitions, with the pre-Jethro court skipped) without food or water shortages. Tactical outcomes, walking and arrival resource thresholds were fixtures, not AI combat victories or a graphical playthrough.
- Isolated browser tests checked the story/Chronicle, Spanish mobile layouts, collection history, terrain sculpting and export. Actual physical-phone performance and full graphical combat still need a dedicated playtest.

### Camp defense and raids

Both night and monthly raids pause the campaign and open a defense council. The early warning and available Watch companies depend on staffed sentries and watchtowers, which can be upgraded. Play a tactical defense with the actual camp layout, fight or negotiate tribute, and review the detailed losses before returning. Late detection can mean flocks are already missing. Destruction and recoverable loot are carried back into the campaign.

### Terrain and timeline authoring

Open the [Locations Viewer v3](examples/location/), edit a site and export terrain JSON. Preview or apply the export against the **v9** registry:

```bash
npm run terrain:import -- ~/Downloads/manna-terrain-yam-suf.json --dry-run
npm run terrain:import -- ~/Downloads/manna-terrain-yam-suf.json
npm run terrain:list
npm run build
```

Import changes only the tracked v9 terrain override registry; conflicting overlapping edits are rejected. The authored geography remains intact. See the [terrain import guide](docs/patches/MANNA_TERRAIN_SCENE_IMPORT.md).

After editing source story translations or location dossiers, update the current source with:

```bash
python3 scripts/split-events-chronicle.py
python3 scripts/build-locations-route.py
```

Then rebuild normally rather than editing generated files in `dist/`.

## Dialogue review

The 0.8 biblical/gameplay review ledger is available as [JSON](docs/v8-review-ledger.json) and [CSV](docs/v8-review-ledger.csv). It contains 2,729 source-linked review items (66 story events, 40 years, 42 stations, 613 laws, 1,914 generated legal variants, plus encounter and UI records). Rebuild via `npm run review:ledger`. Pending review is not a verified biblical claim.

Open [Dialogue review & timeline](examples/dialogue-review.html) directly in a browser. Browse the active v9 dialogue catalogue by gameplay group, read every generated court variant and story choice, reveal feedback in English or Spanish, and examine exact repetitions in one controlled 40-year mixed-strategy sample. Conditional encounters are distinguished from authored dates. Review notes stay local and can be exported. Refresh with `npm run review:dialogues` and validate with `npm run test:dialogues`.

## Examples and studies

Working studies and authoring tools live in [`examples/`](examples/), each folder with its own index — start at the [examples index](examples/index.html):

| Folder | What's inside |
| --- | --- |
| [Locations of the Journey · v3](examples/location/) | The terrain-authoring viewer: 67 sourced location/encounter cards, WFC terrain generation, continuous raise/lower/smooth/sharpen and biome painting, graduated foothills and source-linked summits, pan/rotate/zoom, undo and JSON export for `npm run terrain:import`. Opens directly. |
| [The Judgements](examples/judgements/) | The City Gate hearing engine and the [Mosaic Law study](examples/judgements/mosaic-law/) (613-commandment catalogue). |
| [Judges at the City Gate — demo](examples/judgement/) | A standalone courtroom bench: sixteen petitions judged under Mosaic law, with covenant standing and judicial record. Opens directly. |
| [Pillar of Cloud & Fire](examples/pillar/index.html) | The Exodus 13:21–22 pillar studies — [v3](examples/pillar/pillar_of_cloud_fire_exodus_13_21_22_v3.html) (current), plus v1/v2 and the original [Pillar of Fire](examples/pillar/Pillar%20of%20Fire.html) sketch. |
| [Desert Siege](examples/seige/index.html) | The enemy-camp and city-assault studies behind the battle engine — [Desert Siege 14](examples/seige/desert-siege-14.html) (the named example) and [Desert Siege 17](examples/seige/Desert%20Siege-17.html) (the vendored siege engine), plus earlier iterations. |
| [Desert Outpost](examples/desert-outpost/index.html) | The isometric camp studies the scene engine grew from — [Desert Outpost 11](examples/desert-outpost/Desert%20Outpost_v11.html) is the visual reference for in-game camp scenes. |
| [Maps of the Journey](examples/map/index.html) | Bronze-Age cartographic atlas studies — [Map 04](examples/map/map_04.html) is the named example behind the game's route charts. |
| [Location data](examples/locations/) | The authored scene JSON for every halt of the march (`camp-`, `battle-`, `practice-`). |

Open these pages over HTTP (e.g. `npm run dev`'s server or `python3 -m http.server 5500`) rather than as `file://` URLs — the viewer fetches location JSON.

## Priorities / known limits

- **Campaign balance verified in simulation.** Both favourable and mixed runs reach Year 40; repeated severe defeats and neglected supplies still cause losses. Collection priority is now in Projected Stores. Journey now includes recommended actions, a seven-day provisioning challenge, optional construction goals and shortage feedback. Next: collection charts for demand, reserves and shortages.
- Add resource-priority controls in Projected Stores and expand optional Journey tasks with transparent trade-offs.
- Complete real graphical tactical battles, full keyboard/touch and physical mobile playtesting, and longer mixed-strategy campaigns.
- Review educational content and disputed biblical geographical identifications. Candidate map links are not proof of exact historical locations.
- Author more varied law-specific hearing scenarios and continue checking English/Spanish content coverage.
- Verify GitHub Pages deployment and the live site after the owner publishes the accepted build.

## Project structure

- [v9 source](v9/) · [feature tracker](v9/FEATURES.md) · [architecture](v9/ARCHITECTURE.md) · [testing guide](v9/TESTING.md) · [final 0.9 QA](v9/FINAL_0_9_QA.md)
- [Story events implementation plan](docs/patches/MANNA_STORY_EVENTS_IMPLEMENTATION_PLAN.md)
- [Mosaic Law study](examples/judgements/mosaic-law/)
- [Earlier project direction](docs/SOURCE_OF_TRUTH.md) and [campaign plan](docs/IMPLEMENTATION_PLAN.md)
- `v1/` → `v8/`: historical development versions retained; v9 is the stable distribution source; v10 is the beta development source.

## Bilingual text QA

Open [MANNA text QA](examples/text-qa.html) directly in a browser. Review the effective English and Spanish text, grouped by feature, with file/key provenance and links to Bible references. Mark an entry as reviewed, needs improvement, translation issue, or Scripture check; add notes or proposed wording and export the review as JSON/CSV. Marks stay in this browser and are not game edits. Use `npm run review:text` to refresh the inventory after editing; run `npm run test:text` to validate it. The dialogue timeline remains available separately.

See [Inherited Scripture QA](v8/SCRIPTURE_QA.md) for the checked Bible editions, citation counts and remaining interpretation review.

### Hebrew language preview

Use **Settings → Accessibility → Language → עברית**, or open [the Hebrew game information page](he.html). The game uses right-to-left reading order, a bundled Noto Sans Hebrew font, and Hebrew speech when the device supplies a Hebrew voice. The Hebrew text is a localization draft for review, not an approved native-speaker edition. English and Spanish remain unchanged as language options.

Open [Hebrew text QA](examples/text-qa-he.html) to compare English against Hebrew, mark missing or unclear translations, check the original Tanakh excerpts and references, and export review notes. No review marks change gameplay or locale files. Run `npm run review:text && npm run test:text` after editing catalogues.

### Arabic language preview

Select **Settings → Accessibility → Language → العربية**, or open [Arabic landing page](ar.html). Review English/Arabic side-by-side via [Arabic text QA](examples/text-qa-ar.html). The Arabic version uses the shared right-to-left layout, local Arabic font and the device's Arabic voice when available. All source game keys and yearly files are present; Arabic prose is a machine-assisted review draft. The Arabic Bible readings use the public-domain Smith–Van Dyck edition, not machine-generated quotes.
