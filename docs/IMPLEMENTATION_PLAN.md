# MANNA — Implementation plan

Updated: 21 December 2026  
Current source: `v6/` · game version **0.6.0** · flat Pages output: `dist/`.  
Design authority: [Source of Truth](SOURCE_OF_TRUTH.md); current verification: [Testing guide](../v6/TESTING.md).

## Current position

The complete 40-year story sequence and core settlement loop are implemented. The game has an internally consistent, story-gated opening, functional daily crew management, judgement, migration, seasonal and tactical systems, bilingual narrative decisions and an illustrated journey map. The latest local build has expanded 5×5 visible terrain and a Journey objective checklist. The remaining work is **balance, hands-on gameplay quality, fuller geographical and educational coverage, and release verification**, not another rebuild of the campaign engine.

The game calendar has twelve seven-day game months per year (84 game days per year; 3,360 total). A game week is one compressed month; morning muster and dusk consumption are daily. The earlier four-weeks-per-month proposal is not the current game calendar. Biblical dates are distinguished from compressed game dates and uncertain geography.

## Progress against the original campaign plan

| Phase | Status | Implemented / remaining |
|---|---|---|
| 0. Baseline and state | Implemented | Shared state, saved campaign and migration, deterministic seed and active source inventory. Keep documentation current. |
| 1. Calendar and resolver | Implemented; automated QA | Daily dawn/dusk and monthly weekly-condition resolver, 40 years, idempotent narrative sequencing. Longer pacing and difficult strategies need validation. |
| 2. Camp condition | Implemented; balance open | Five health, food, water, faith and order tracks, distinct personal vitals, breakdown report and zero-track ending. Review disproportionate losses and recovery. |
| 3. Workforce and resources | Implemented; tuning open | Daily tribal crews, food/water/wood/stone/wool and finite sources, household contributions, rest/faith, projected stores and historical charts. Improve prioritisation and forecast decisions. |
| 4. Population and flocks | Implemented; balance open | Tribe totals, monthly growth, casualties and resource pressure; estimated population until census. Calibrate growth, density, carrying capacity and demand. |
| 5. Law and judgement | Implemented; educational review open | Court begins after Jethro, expands by acknowledged legal milestones; bilingual cases, randomized ordering and distinct feedback. 613-law Codex and practice coverage, not 613 bespoke disputes. |
| 6. Watch, raids and recovery | Implemented; balance and real combat QA open | Recruit/allocate defenders, towers and sentries, deploy tactical units, stolen supplies/animals and recovery raids. Correct loss severity relative to inventory and population. |
| 7. Migration and named battles | Implemented; route expansion open | Eight playable landmark stops, 35 existing simulation halts, story-locked six named opportunities, camp relocation and retained history. Nine canonical itinerary sites remain editor-only. |
| 8. Interface and onboarding | Implemented; playtesting open | Brown/gold responsive UI, Journey objective panel, bilingual completion feedback, maps, Chronicle, crew forecast, remappable controls. Physical-device and full tactical playtests remain. |
| 9. Release and regression | Local build verified; release sign-off open | 172 game tests and 10 viewer tests pass. Favourable accelerated campaign wins, mixed campaign fails. Build exports directly to dist; owner publishes. Actual deployed revision must be checked. |

## Story, terrain and educational work completed

- 66 ordered decisions, 147 choices, 70–130-word bilingual introductions and 40 annual Chronicle summaries. Narrative outcomes remain fixed, decisions affect camp condition, and historical legacy recaps do not replay effects.
- Opening progression: day 1 departure provisions and ordinary camp; manna day 8, Sabbath day 9; Jethro judges day 14; commandments day 16, covenant day 17; sanctuary preparations day 36, Tabernacle day 85, priesthood day 86, census day 92. All applicable gates require acknowledgement.
- Landmark visits: shoreline day 2, Marah day 3, Elim day 4, Wilderness of Sin day 8, Rephidim day 11, Sinai day 15, Kadesh day 113 and Moab day 3326 in the controlled arrival fixture. Final Jordan epilogue day 3360. No future landmark instructions or automatic legacy visits.
- Named battle unlock dates: Amalek/Rephidim day 12; First Hormah day 116; Arad day 3312; Sihon/Jahaz day 3319; Og/Edrei day 3321; Midian day 3340. Ordinary raids and optional practices are separate.
- The Mosaic Law study has 613 catalogue entries, 1,226 procedural practice variants, 30 authored hearing scenarios and 628 older case/wording combinations; these are separate measures. The campaign filters cases according to introduced scripture. Spanish translations and answer feedback are implemented.
- Locations viewer: 67 exportable scenes (44 camps including the 42 Numbers 33 locations plus Arnon/Paran, 7 battles, 16 practices), geographic sources and candidate map links, WFC full-scene regeneration and coastline lock, terrain thumbnails, pan/zoom/rotate, overlay controls, voxel heights 0–8, validated paint and individual/all exports. Explicit import into the v6 registry preserves fixed anchors and rejects incompatible overlaps.
- The game now draws 25 visible regions in an interior 5×5 window: detailed active 3×3 plus 16 affordable outer regions; near world boundaries it clips to the map. Active simulation and existing camp-travel limits remain unchanged. The illustrated route defaults to Saudi/Midian with Traditional Sinai optional; only recorded visits appear.
- Journey: active landmark requirements and camp objective checklist, readiness versus actual completion, progress counters, localized green completion feedback, bounded daily outcomes and recent completed tasks. A saved arrival panel resumes without replaying rewards or skipping migration.
- Corrected the semantic version to 0.6.0, root Pages layout and URLs, Spanish UI inconsistencies, HUD clock alignment, and offline asset cache isolation. Worker changes rotate the offline revision. No duplicate version directories are distributed.

## Verification snapshot

| Measure | Favourable 40-year fixture | Mixed-strategy fixture |
|---|---|---|
| Result | Victory, day 3360 | Open unrest, day 1057 (year 13, month 7, day 7) |
| Daily musters / shortage days | 3359 / 0 | 1057 / 0 |
| Distinct story decisions | 66 | 41 |
| Court sittings / petitions | 478 / 956, all correct | 149 / 298, 42 wrong |
| Controlled raid or battle outcomes | 479, all successful | 150, 15 losses |
| Final weekly condition | All tracks 100 | Health, food, water 100; faith 71; order 0 |
| Final population / livestock | 3,326,441 / 9,071,530 | 971,153 / 5,764 |

The mixed fixture's fatal week began at order 100 and ended at zero after 57 stolen units and one controlled lost battle; all three physical camp tracks and tribal morale were 100. The current weekly calculation applies absolute stolen-unit penalties, making small proportional herd losses increasingly catastrophic as livestock grows. The baseline's very large herd also signals an unbalanced growth model. These are reproducible game outcomes, not historical population estimates.

Latest local regression: 172/172 game tests, 10/10 terrain-editor tests, flat production build and diff check pass. English desktop (1440×900) and Spanish mobile (390×844) isolated browser checks verified 25 region meshes, checklist, completion notification and history, no horizontal overflow or page errors with GPU rendering substituted. Actual WebGL frame rate, physical phones, complete manual combat and public deployment after the latest push remain unverified. The accelerated campaign uses actual clock, economy, court and narrative logic with controlled walking, oasis and tactical results.

## Next implementation stages (priority order)

### 1. Campaign balance and recovery — next, highest priority

- [ ] Record pre-raid stores and flock counts and normalize stolen food/livestock using severity relative to available stock. Keep real goods and casualties exact.
- [ ] Bound order and faith penalties for small proportional losses; distinguish serious or repeated losses, retain consequences and meaningful possibility of failure.
- [ ] Scale population/flock growth and demand to camp capacity, health and resources; audit recovery and relationship between tribal morale and global order.
- [ ] Add deterministic small-, moderate- and severe-loss fixtures, recovery and repeated-defeat tests; preserve existing saved data and meaningful end conditions.
- [ ] Run several seeded favourable, mixed, neglected-camp and severe-stress 40-year campaigns. Good management should be viable, imperfect management recoverable, and genuinely unsustainable management still able to fail. Compare yearly population, livestock, condition and resource trends.

Exit: no healthy camp falls from 100 order to zero solely because of a minor proportional raid loss; repeated severe losses or neglect remain consequential.

### 2. Make camp and journey decisions more interesting

- [ ] Add resource priorities in Projected Stores (e.g. food/water safety floor plus one player-selected construction/resource priority). Make crew redistribution transparent; show exactly which yields trade off, rather than free bonuses.
- [ ] Add clearer success/shortage feedback, next useful action and recovery cues; teach the first daily/monthly cycle and mission completion with the new Journey checklist.
- [ ] Add distinct optional historically relevant camp tasks, early objectives and longer-term goals, with no contradictory future instructions or automatic rewards.
- [ ] Use collection-history charts to compare demand, gross deliveries, reserves and shortage trends.

Exit: decisions improve measurable outcomes, priorities cannot silently exceed crew capacity, and the player understands why a task is incomplete.

### 3. Geography, encounters and educational depth

- [ ] Integrate the remaining nine editor-only Numbers 33 waypoints as meaningful journey stops where consistent with Scripture and pacing; do not invent exact dates or proven coordinates. Preserve old route IDs and saves.
- [ ] Add location-specific terrain and resources selectively through validated exports; avoid conflicting scene overlays. Tune 5×5 performance and compare camp versus fortified-city encounters.
- [ ] Review Scripture citations, story order, scenario nuance, Hebrew/English/Spanish names, court cases and the 613-law register. More authored fact-specific law scenarios should teach applicability, not just shuffled wording.
- [ ] Distinguish actual camp visits, story events, optional tactical opportunities and disputed route hypotheses in the UI.

### 4. Gameplay QA and publish

- [ ] Real desktop and physical-phone gameplay, English/Spanish, touch/keyboard, resize, 5×5 zoom/pan/streaming, performance mode and battery/frame-rate checks.
- [ ] Real graphical monthly defense, raider recovery, full camp/city assault and named battle; verify resource loss, casualty, construction-damage and reward reconciliation exactly once.
- [ ] Check new, legacy and corrupted-save recovery, reload midway through story/hearing/station/combat, save export/import and offline update. Preserve other projects' offline data.
- [ ] Owner pushes current source. Verify successful Pages deployment by commit SHA and fresh public browser, not by the unchanged 0.6.0 label; test both languages, update banner, root path, assets and Day 1 progression.

Exit: local tests and controlled campaigns pass, real-device and full tactical walkthroughs signed off; published source and visitor-facing build match.

## References and change history

- [Story plan and earlier QA record](patches/MANNA_STORY_EVENTS_IMPLEMENTATION_PLAN.md)
- [Terrain scene import guide](patches/MANNA_TERRAIN_SCENE_IMPORT.md)
- [Features](../v6/FEATURES.md), [Architecture](../v6/ARCHITECTURE.md), [Testing](../v6/TESTING.md), [Changelog](../v6/CHANGELOG.md)
- [Original 2 December weekly implementation plan](archive/2026-12-02-weekly-campaign-docs/IMPLEMENTATION_PLAN-2026-12-02-baseline.md) (historical only; superseded by the current status and priorities).
