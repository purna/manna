# MANNA — Implementation plan

Updated: 23 December 2026
Current development source: `v8/` · game version **0.8.0 (local release candidate)** · flat Pages output: `dist/`.
Design authority: [Source of Truth](SOURCE_OF_TRUTH.md); current verification: [Testing guide](../v8/TESTING.md).

**Release sequencing:** see the [final roadmap to 1.0 Beta](MANNA_BETA_ROADMAP.md) for milestone scope, acceptance criteria, audio/branding and public release tasks. This plan retains the detailed engineering record.

## Current position

The owner created v8 from the 0.7.0 baseline on 23 December 2026 and approved starting the 0.8 milestone. All new implementation belongs in v8. The active [0.8 acceptance plan](MANNA_0_8_ACCEPTANCE.md) supersedes outdated task status below; the [release report](MANNA_0_8_RELEASE_REPORT.md) records the completed local implementation checks and outstanding external acceptance.

The complete 40-year story sequence and core settlement loop are implemented. The game has an internally consistent, story-gated opening, functional daily crew management, judgement, migration, seasonal and tactical systems, bilingual narrative decisions and an illustrated journey map. The latest local build has expanded 5×5 visible terrain and a Journey objective checklist. The remaining work is **balance, hands-on gameplay quality, fuller geographical and educational coverage, and release verification**, not another rebuild of the campaign engine.

The game calendar has twelve seven-day game months per year (84 game days per year; 3,360 total). A game week is one compressed month; morning muster and dusk consumption are daily. The earlier four-weeks-per-month proposal is not the current game calendar. Biblical dates are distinguished from compressed game dates and uncertain geography.

## Progress against the original campaign plan

| Phase | Status | Implemented / remaining |
|---|---|---|
| 0. Baseline and state | Implemented | Shared state, saved campaign and migration, deterministic seed and active source inventory. Keep documentation current. |
| 1. Calendar and resolver | Implemented; automated QA | Daily dawn/dusk and monthly weekly-condition resolver, 40 years, idempotent narrative sequencing. Longer pacing and difficult strategies need validation. |
| 2. Camp condition | Implemented; balance open | Five health, food, water, faith and order tracks, distinct personal vitals, breakdown report and zero-track ending. Proportional raid penalties and gradual health and water recovery. |
| 3. Workforce and resources | Implemented; tuning open | Daily tribal crews, food/water/wood/stone/wool and finite sources, household contributions, rest/faith, projected stores and historical charts. Improve prioritisation and forecast decisions. |
| 4. Population and flocks | Implemented; balance open | Tribe totals, monthly growth, casualties and resource pressure; estimated population until census. Flock growth tapers near capacity; playtest demand separately. |
| 5. Law and judgement | Implemented; educational review open | Court begins after Jethro, expands by acknowledged legal milestones; bilingual cases, randomized ordering and distinct feedback. 613-law Codex and practice coverage, not 613 bespoke disputes. |
| 6. Watch, raids and recovery | Implemented; balance and real combat QA open | Three-level sentries and four-level watchtowers, actual stationed Watch companies, early/late detection and paused raid council; night and monthly raids share a playable tactical field, meaningful staffing limits, fire damage, persistent ruins and loss/recovery reports. Full manual campaign balance remains open. |
| 7. Migration and named battles | Implemented; route expansion open | Eight playable landmark stops, 35 existing simulation halts, story-locked six named opportunities, camp relocation and retained history. Nine canonical itinerary sites remain editor-only. |
| 8. Interface and onboarding | Implemented; playtesting open | Brown/gold responsive UI, Journey objective panel, bilingual completion feedback, maps, Chronicle, crew forecast, remappable controls. Physical-device and full tactical playtests remain. |
| 9. Release and regression | Local build verified; release sign-off open | 258 game tests and 19 viewer tests pass. Favourable and mixed campaigns reach Year 40. Build exports directly to dist; owner publishes. Actual deployed revision must be checked. |

## Story, terrain and educational work completed

- 66 ordered decisions, 147 choices, 70–130-word bilingual introductions and 40 annual Chronicle summaries. Narrative outcomes remain fixed, decisions affect camp condition, and historical legacy recaps do not replay effects.
- Opening progression: day 1 departure provisions and ordinary camp; manna day 8, Sabbath day 9; Jethro judges day 14; commandments day 16, covenant day 17; sanctuary preparations day 36, Tabernacle day 85, priesthood day 86, census day 92. All applicable gates require acknowledgement.
- Landmark visits: shoreline day 2, Marah day 3, Elim day 4, Wilderness of Sin day 8, Rephidim day 11, Sinai day 15, Kadesh day 113 and Moab day 3326 in the controlled arrival fixture. Final Jordan epilogue day 3360. No future landmark instructions or automatic legacy visits.
- Named battle unlock dates: Amalek/Rephidim day 12; First Hormah day 116; Arad day 3312; Sihon/Jahaz day 3319; Og/Edrei day 3321; Midian day 3340. Ordinary raids and optional practices are separate.
- The Mosaic Law study has 613 catalogue entries, 1,226 procedural practice variants, 30 authored hearing scenarios and 628 older case/wording combinations; these are separate measures. The v7 campaign additionally has 30 bilingual, authored battle-exemption scenarios, bringing its authored hearings to 60; it features one at the first eligible sitting after Deuteronomy law restatement. The campaign filters cases according to introduced scripture. Spanish translations and answer feedback are implemented.
- Locations viewer: 67 exportable scenes (44 camps including the 42 Numbers 33 locations plus Arnon/Paran, 7 battles, 16 practices), geographic sources and candidate map links, WFC full-scene regeneration and coastline lock, terrain thumbnails, pan/zoom/rotate, overlay controls, voxel heights 0–8, validated paint and individual/all exports. Explicit import into the v7 registry preserves fixed anchors and rejects incompatible overlaps.
- The game now draws 25 visible regions in an interior 5×5 window: detailed active 3×3 plus 16 affordable outer regions; near world boundaries it clips to the map. Active simulation and existing camp-travel limits remain unchanged. The illustrated route defaults to Saudi/Midian with Traditional Sinai optional; only recorded visits appear.
- Journey: active landmark requirements and camp objective checklist, readiness versus actual completion, progress counters, localized green completion feedback, bounded daily outcomes and recent completed tasks. A saved arrival panel resumes without replaying rewards or skipping migration.
- Promoted the active source to v7 (0.7.0); retained the corrected root Pages layout and URLs, Spanish UI fixes, HUD clock alignment, and offline asset cache isolation. Worker changes rotate the offline revision. No duplicate version directories are distributed.

## Inherited v7 verification snapshot

| Measure | Favourable 40-year fixture | Mixed-strategy fixture |
|---|---|---|
| Result | Victory, day 3360 | Victory, day 3360 |
| Daily musters / shortage days | 3359 / 0 | 3359 / 0 |
| Distinct story decisions | 66 | 66 |
| Court sittings / petitions | 478 / 956, all correct | 478 / 956, 136 wrong |
| Controlled raid or battle outcomes | 479, all successful | 479, 47 losses |
| Final weekly condition | All tracks 100 | All tracks 100; lowest order 84 |
| Final population / livestock | 1,307,186 / 12,649 | 1,299,152 / 11,888 |

Before this pass, the mixed fixture lost at day 1057 after a minor raid dropped order from 100 to zero. It now wins at day 3360 on both tested seeds. Four successive heavy defeats still cause unrest on day 35. Leaving stores unstaffed causes defeat on day 25. These are controlled game outcomes, not historical estimates.

Recorded v7 regression: 258/258 game tests, 19/19 terrain-editor tests, flat production build and diff check pass. English desktop (1440×900) and Spanish mobile (390×844) isolated browser checks verified 25 region meshes, checklist, completion notification and history, no horizontal overflow or page errors with GPU rendering substituted. Actual WebGL frame rate, physical phones, complete manual combat and public deployment after the latest push remain unverified. The accelerated campaign uses actual clock, economy, court and narrative logic with controlled walking, oasis and tactical results.

## Next implementation stages (priority order)

### 1. Campaign balance and recovery — first pass verified

- [x] Record opening and pre-raid stocks; calculate the share lost. Keep actual goods and casualties exact.
- [x] Bound minor losses; leave repeated defeats consequential.
- [x] Tune growth and recovery. Pens raise the flock capacity; new births taper as herds approach it.
- [x] Verify small, moderate and severe losses, partial recovery, and legacy weekly conditions.
- [x] Run favourable, two seeded mixed, neglected and severe-loss fixtures. Good and mixed play won; repeated heavy raids and neglect still lost.

Remaining balance QA: real tactical defense and recovery, then playtest demand. Food and water quotas still follow the authored calendar; tribal morale is separate from camp order.

### 2. Make camp and journey decisions more interesting — next

- [x] Add Collection priority in Projected Stores. Preview one idle or reassigned crew and the exact stock trade-off; protect food, water and the sixth-day Sabbath reserve. Watch and camp crews are unchanged.
- [x] Add a recommended next action, direct forecast and construction shortcuts, projected readiness, evening shortage feedback and recent shortage review.
- [x] Add an optional seven-day provisioning challenge and three one-time construction objectives (tent, pen, sentry post or watchtower), recorded only on genuine completion.
- [x] Introduce meaningful leadership trade-offs in 23 practical story events (54 mixed choices), without changing scriptural chronology or clear moral decisions. Preserve legacy outcomes.
- [x] Show practical consequences alongside eight authored civil Judgement topics and camp elder discipline, while keeping legal correctness distinct.
- [ ] Use collection-history charts to compare demand, gross deliveries, reserves and shortage trends.

- [x] Explain all 147 current and 34 retired story decisions in outcomes and Chronicle (both languages), with recorded stat changes and biblical account kept distinct.
- [x] Separate local quarry reserves from gathered stone and restrict stone to defensive building; only water depletion or optional exhausted timber may prompt resource relocation.
- [x] Tie offensive strength to confirmed military Watch crews; select whole companies of 100 men and preserve exact historical casualties. Warn before voluntary Sabbath attacks or new defence construction; apply actual morale (for attacks), tribal health loss and illness only upon confirmed action.
- [x] Explain campaign endings with observed recent losses, the actual failed condition and targeted prevention advice.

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
- [ ] Owner pushes current source. Verify successful Pages deployment by commit SHA and fresh public browser, not by the version label alone; test both languages, update banner, root path, assets and Day 1 progression.

Exit: local tests and controlled campaigns pass, real-device and full tactical walkthroughs signed off; published source and visitor-facing build match.

## References and change history

- [Story plan and earlier QA record](patches/MANNA_STORY_EVENTS_IMPLEMENTATION_PLAN.md)
- [Terrain scene import guide](patches/MANNA_TERRAIN_SCENE_IMPORT.md)
- [Features](../v8/FEATURES.md), [Architecture](../v8/ARCHITECTURE.md), [Testing](../v8/TESTING.md), [Changelog](../v8/CHANGELOG.md)
- [Original 2 December weekly implementation plan](archive/2026-12-02-weekly-campaign-docs/IMPLEMENTATION_PLAN-2026-12-02-baseline.md) (historical only; superseded by the current status and priorities).
