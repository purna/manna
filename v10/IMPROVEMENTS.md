# MANNA — Improvements

## Beta priorities — 1.0.0-beta.1 (24 December 2026)

Work in `v10/`. This is the private beta development baseline, copied from the latest v9 source. V9 remains the default root release and its files are preserved. Use the beta-specific commands in [README.md](README.md) and [beta acceptance checklist](BETA_ACCEPTANCE.md). All older version headings and evidence below are historical; new results must be recorded against v10. Keep save and accessibility keys compatible, and do not publish without owner approval.


The inherited campaign uses the camp and fortified-city layouts with the prepared model pack. Compare both types of raid in a live browser as part of the next gameplay pass.

## Priorities from early v7 — historical, 21 December 2026

See [implementation plan](../docs/IMPLEMENTATION_PLAN.md) for ordered acceptance criteria.

- [ ] Proportional raid-loss penalties, order/faith recovery and sustainable flock/population growth. Mixed run fails reproducibly on day 1057 despite food and water security.
- [ ] Resource-priority controls in Projected Stores; show trade-offs, retain minimum subsistence cover and derive forecast from actual assignments.
- [ ] Expand optional station-specific objectives; integrate remaining nine Numbers waypoints into gameplay deliberately without breaking dates or saves.
- [ ] Review scriptural references, law case applicability and both locale catalogues.
- [ ] Real tactical camp/city combat; physical-device WebGL performance, keyboard/touch and long-run gameplay; verify the exact published release.

**Completed since the earlier list:** 66 bilingual chronological decisions, 40 annual Chronicle summaries, progressive story-based mechanics, all six named encounters tied to narrative, 613-law Codex and campaign gates, collection history, all 42 Numbers locations in editor, 5×5 visible terrain and 0–8 height imports, visited-only illustrated maps/route preference, bilingual Journey task checklist and completion history, cache isolation and flat v7 release build. 258 game and 19 editor tests pass. Automated results do not prove real-device performance.

## Current v8 work — 23 December 2026

- [ ] Re-run baseline checks after switching all active tooling to v8.
- [ ] Complete the four-language scriptural and legal review; track uncertain geography and fictional gameplay.
- [ ] Integrate remaining appropriate itinerary sites and review progression without future spoilers.
- [ ] Confirm sustained economy/guard-force trade-offs and balance, plus actual manual combat and safe pacing.
- [ ] Validate physical-device layout, accessibility, save migration and offline startup.

The detailed acceptance matrix is in [MANNA 0.8 acceptance plan](../docs/MANNA_0_8_ACCEPTANCE.md). Older checklist items below are implementation history; confirm whether already completed in the inherited v7 baseline before reworking them.

## Earlier improvement log — historical reference

## Completed in the Exodus overhaul

- [x] **Camp tabs** separate the overview from building and layout tools.
- [x] **Exodus journey overview** with isometric Egypt and Red Sea Crossing close-ups and selectable wilderness locations.
- [x] **PWA update prompt**: updated builds wait behind a “Reload” banner instead of silently swapping the shell (`sw.js` + registration).
- [x] **Resource-flight feedback**: gathered manna and wood arc to the camp stores, with arrival sparkles and basket pops; reduced motion falls back to text pops.
- [x] **Layout editor polish**: half-tile grid snapping, live footprint preview with blocking reasons, and undo/redo for moves and blueprint restores.
- [x] **Raid scout intel**: approach quadrants with exposed marking, expected losses when a defense fails, per-option failure costs, and an always-visible HUD/Camp coverage chip.
- [x] **Determinism tests**: `tests/determinism.test.mjs` covers terrain replay, save/load round-trips and the centralised raid roll (`MannaCore.rollRaid`).
- [x] **Mobile share sheet**: save export uses the Web Share sheet where files can be shared, else downloads the JSON.
- [x] **40-year campaign loop**: eight stations, year tracking, Pillar guidance, blessings, victory and a fortieth-year ending.
- [x] **Pillar of Cloud & Fire**: day/night visual, fog-ignoring shaft, point light, halo, smooth movement between stations.
- [x] **Survival layer**: wellbeing, fed, water, warmth, stamina and faith, with starvation/dehydration/cold damage and rest recovery.
- [x] **Actions**: eat manna (`F`), drink (`R`), draw water/warm at fire (`E`), sprint (`Shift`), plus mobile buttons.
- [x] **Journey HUD**: year, next station, distance, cardinal direction and rotating pillar compass.
- [x] **Story presentation**: prologue, scripture/station modals, victory/ending summaries, themed menu.
- [x] **Living camp**: crowd of Israelites, tents, fire and market stalls.
- [x] **Night sky and atmosphere**: stars, stronger firelight, camp crowd idle motion.
- [x] **Save v2**: new fields persist and older saves merge forward.
- [x] **Automated checks**: journey/pillar tests plus the existing terrain/weather/survival suite (26 tests).
- [x] **1 km terrain streaming**: Wadi Rum pilot with real Terrarium/SRTM adapter and deterministic fallback.
- [x] **Biome scatter**: palms, acacias, tamarisk, shrubs, boulders, layered outcrops, dry wadis.
- [x] **Real terrain grounding**: initial 3×3 ring awaited before landmarks/player creation.

## Next (terrain)
- [ ] **More pilot regions**: AlUla/Hegra, Sinai, Petra/Dana, Yemen highlands; region-specific procedural fallbacks.
- [ ] **Higher-resolution regional DEM**: replace 30 m Terrarium where national lidar is available.
- [ ] **Wadi hydrology**: flow-accumulation bake and occasional pools.
- [ ] **Satellite-derived ground colour** and rock/stratigraphy textures.
- [ ] **Smooth real-DEM updates** for sections loaded after the player arrives.

## Next (gameplay)
- [ ] **Station trials**: require a concrete task at each station (fill waterskin, gather quota, choose faith/doubt) before the pillar moves.
- [ ] **Quail and manna events**: occasional quail flocks, double-manna day before Sabbath, spoilage warnings.
- [ ] **Faith consequences**: low faith affects camp morale, murmuring events, and divine aid; high faith unlocks dawn blessings.
- [ ] **Camp followers on the move**: a small procession follows the pillar between stations.
- [ ] **Balance pass**: playtest hunger/thirst/warmth over 10+ years; tune day length, sprint, and station spacing.

## Next (UX / accessibility)
- [ ] **Onboarding checklist** for the first station with contextual tips.
- [ ] **Minimap / route line** in addition to the compass.
- [ ] **Reduced-motion option** for the pillar, stars and camp bob.
- [ ] **Screen-reader labels** for the vitals and compass; colour-independent status text.
- [ ] **Separate music/SFX sliders** with persistence.

## Next (visuals / technical)
- [ ] **Runtime GLB integration** for the character, tents, trees and landmarks; keep procedural fallbacks.
- [ ] **Walk animation polish**: staff planting, robe sway, dust timing.
- [ ] **Instancing/LOD** for station stones, palms and rocks on mobile.
- [ ] **Automated browser smoke test** once preview automation is reliable.
- [ ] **Performance budget**: measure station/camp crowd cost on low-end devices.

## Story Chronicle follow-up

- [ ] Live English/Spanish playthrough of new and migrated saves, including court and muster transitions, compact screens and end-of-campaign.
- [ ] Refactor remaining `locales/fragments` markup/concatenation call sites to placeholder-based normal translations; do not translate the shared extraction worksheet directly.
- [ ] Review story-specific names on map and battle dossiers against historical timeline; geography/encounter mechanics remain independent of story.

- Hebrew localization: native-speaker editorial review (especially legal vocabulary, scriptural context, plurals and names), physical mobile RTL testing, and Hebrew device voice verification before marking the translation release-ready. Use the Hebrew text QA page to record corrections.

- Review Arabic prose with a native reader and subject-matter reviewer; verify real Arabic device voice and physical-phone reading comfort before release.
