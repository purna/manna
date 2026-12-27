# 1.0 post-release regression — December 27

- Progressive symbolic camp tent counts follow actual population and family projects, with terrain-safe placement and reserved repair sites.
- The defense field uses the surveyed camp layout and exact piece identities; damage persists in the campaign, including destroyed and nonlethal civic structures.
- Assign Camp clans to repair at dusk after confirming the day's work plan. One clan performs one repair work unit. Materials are consumed only on completion; no work occurs on Sabbath or travel days. Destroyed pieces do not respawn at dawn. Repair queues travel with the camp and are saved.

# MANNA — Feature tracker

## Beta status — 1.0.0-beta.1 (24 December 2026)

Work in `v10/`. This is the private beta development baseline, copied from the latest v9 source. V9 remains the default root release and its files are preserved. Use the beta-specific commands in [README.md](README.md) and [beta acceptance checklist](BETA_ACCEPTANCE.md). All older version headings and evidence below are historical; new results must be recorded against v10. Keep save and accessibility keys compatible, and do not publish without owner approval.


## v9 mobile-polish preview

Journey tap routes, target approach, drag/pinch/recenter, survival touch actions and optional analog controller implemented. See [MOBILE_JOURNEY.md](MOBILE_JOURNEY.md). V8 is retained for rollback; v9 is the default local candidate.

v8 inherits the same model pack in the main camp and tactical scenes. Early targets use tents and supplies. Named city targets use fortified walls, gates and masonry.

## Current v8 milestone (23 December 2026)

Status: local implementation complete and release candidate regression-tested on 24 December 2026; independent content and real-device review remain outstanding. The copied 0.7.0 mechanics are the baseline, not newly completed 0.8.0 features.

| Workstream | Status | Exit evidence |
|---|---|---|
| Active source/build | In progress | Root dev, tests, review tools, terrain and distribution use v8; fresh local package and save checks |
| Scriptural/educational review | Open | 66 events, 40 annual summaries, 42 itinerary references, 613 laws and associated cases signed off with citations |
| Annual observances | Implemented locally | Passover, Unleavened Bread, Firstfruits, Weeks, Trumpets, Atonement, Tabernacles, eighth day, New Moon, conditional Second Passover; four languages and Chronicle history |
| Campaign progression | Open | Nine remaining editor-only waypoints assessed/integrated as appropriate; no future-location spoilers or duplicate rewards |
| Economy and defense balance | Open | Three mixed seeds plus favourable/severe/neglect, live store reconciliation, defense staffing and manual raid outcomes |
| Localisation and access | Open | Four-language source-key and chronology QA, native-language review and mobile RTL checks |
| Manual/real-device checks | Open | Actual playthrough evidence, legacy save migration and offline/update smoke |

See [0.8 acceptance plan](../docs/MANNA_0_8_ACCEPTANCE.md) for tasks, owners to assign, and gates.

## Inherited v7 verification snapshot (22 December 2026)

The following is retained early v7 evidence, not a current v8 release report. More recent v7 checks appear in [v7 testing](../v7/TESTING.md). “Automated verified” proves the named behavior in tests, not full graphical playability.

| System | Current status | Evidence / remaining |
|---|---|---|
| Story Chronicle | Implemented, automated verified | 66 story events, 147 responses and 40 annual summaries in EN/ES; stable IDs, save recap, final day and chronological system gates. Scripture/editorial sign-off remains. |
| Daily camp | Implemented, automated verified | Morning crew allocation and forecast, finite water/wood/stone, wool/household delivery, five collection histories, first-week departure reserve, manna/Sabbath gates. Resource priority redistribution is planned. |
| Court / Codex | Implemented, automated verified | Court after Jethro; progressively eligible law pool, correct/incorrect and randomization, 613-entry register, 1,226 generated practice variants, 60 authored scenarios including 30 battle-exemption fact patterns, 628 legacy combinations. One exemption hearing is featured after the law is restated. Expand other fact-specific applicability cases. |
| Journey progression | Implemented, tested in isolated browser | Eight chronological landmark tasks; no premature Sinai guidance; daily/landmark resource and arrival checklist, completion feedback, journal, saved arrival acknowledgement and recovery. More optional tasks planned. |
| Sanctuary / census | Implemented, automated verified | Assembly → preparation (D36) → Tabernacle (D85) → priesthood (D86) → census (D92); old saves maintained. |
| Battle / defense | Implemented, controlled QA | Six exact story unlocks, independent raids, inquiry, tribal muster, camp defense and recovery; real graphical combat and mixed-run balance remain open. |
| Terrain and scene authoring | Implemented, automated and isolated browser verified | 67 exportable scenes, 42 Numbers 33 sites, full WFC, coast lock, 0–8 heights, paint metadata, 5×5 visible game region window with 3×3 active simulation, importer conflict/anchor protection. Physical WebGL performance and nine editor-only camps remain. |
| Geography and map | Implemented, tested | Illustrated full-panel maps, 42 reference locations disclosed in chronological groups on the route; actual visits only in the local Wilderness view, circular region navigation, Saudi/Midian default or Traditional Sinai, source-linked site descriptions. These are hypotheses, not proven coordinates. |
| Localisation and HUD | Implemented, targeted browser verified | Both languages audited, dynamic UI translated, mini clock aligned right, Journey desktop/mobile completion messages confirmed. Continue long-run bilingual checks. |
| Reading accessibility | Implemented | 100/120/140% panel text; English/Spanish/Hebrew optional read-aloud, normal/slow speed and preview. Browser/OS voices required. |
| Build and offline | Implemented, local verified | v0.7.0 from v7 into flat dist/, correct Pages URL, scoped offline cache, worker-sensitive revision. Actual latest Pages deployment remains to be verified by owner after push. |
| Balancing | Open; reproduced issue | Favourable 40-year fixture wins; mixed fixture fails day 1057, order 100→0 after 57 stolen units despite healthy camp. Next: proportional penalties, recovery/growth and strategy tests. |

Regression: **172 game tests + 10 viewer tests passed**, plus favourable day-3360 and mixed day-1057 campaign results. Latest desktop/mobile smoke substituted GPU rendering; physical phone and graphical tactical verification are open.

## Prior implementation evidence (historical)

Statuses: Planned, In progress, Implemented (unverified), Verified, Blocked. “Verified” means an automated test or a recorded manual check proves it.

| Feature / area | Status | Acceptance criteria | Evidence / checks | Next action |
|---|---|---|---|---|
| Camp tabs | Implemented (unverified) | Camp opens on Overview. Build and organise holds placement, supply and blueprint tools. Tabs support keyboard navigation. Tribe cards open crew assignments and preselect a tribe for building. | Vite build and Node suite. | Check the tabs and tribe actions in a browser. |
| Court ladder + gate rail + stage acts | Verified | Difficulty climbs by journey year (casual→scholar→elder→shofet, no player picker); the rail's 1·2·3·4 spans open the bench, the standing verdict and the adjourned summary; Attack/Defend work from any open panel (Defend raises the watch, Attack opens the wilderness map with all available foe camps); "Return to the camp" is a quiet pill. | Headless Chromium: ladder outputs `casual,casual,scholar,elder,shofet,shofet` across years; chip text "Difficulty Casual · renown ×0.75" in year 1 and "Elder of the Gate · ×1.25" in year 5; rail click trace `{nav:1,span:1,doc:1}` with `can-go` honored; Defend opens "Set the watch" muster storing `state.watchOrder`; Attack opens the map on the Amalekite dossier; `npm test` 49/49. | Play a full shofet-year sitting. |
| Station route map | Implemented, tested | The main map opens with numbered reference stations revealed through the current story date, distinguishes recorded visits and itinerary-only locations, and provides selectable markers, rows and route hypotheses. The Journey panel shares the route renderer. | Pages build and Node suite. | Desktop and mobile route markers and station rows verified. |
| Exodus journey overview | Implemented (unverified) | Isometric Egypt, Red Sea Crossing and wilderness on one schematic route. Region buttons open close-ups and the wilderness location menu centres visited stations, stored camps and foe camps. | Vite build and Node suite. | Check region selection and zoom in a browser. |
| Map: two-column sheet + brand | Verified | The wilderness map shows the relief chart and the tapped station's story side-by-side without page scroll on desktop; ≤860px stacks; the sheet's Return is a small centred button. Favicon is a pillar-of-fire SVG + fresh .ico + apple-touch icon; social tags point at a designed 1200×630 og-card.png with type/dimensions/alt. | Headless Chromium 1280px: two columns (557/359px), card 402px with a stress dossier, `sheetScroll:0`, favicon links `favicon.svg → apple-touch-icon.png → favicon.ico`; 390px stack single-column, Return 155px, no document scroll; `npm run build` ships `favicon.svg/apple-touch-icon.png/og-card.png` to dist. | — |
| Practice raider camps | Implemented (unverified) | Opening Attack adds two selectable outposts at the current wilderness stop and nearby visited stops. Defeated outposts stay cleared. | Node placement regression and Pages build. | Complete a practice assault in the browser. |
| Tribal materials and camp building | Implemented (unverified) | Muster forecasts available stores and building capacity. Per-tribe contributions balance camp construction with reserves, projects, unrest and growth. Placed pens and grain stores appear on the raid board. | Node suite and Pages build. | Play through several levies and a month-end report. |
| Resource collection history | Verified (automated) | Projected Stores opens five independently scaled charts. Last 7 game days, current year by month and whole journey by year. Actual gross daily crew collections, including household shares; gaps distinguish missing data from zero. | Muster tests cover exact delivery, duplicate prevention, range aggregation, save normalization and UI controls; Pages build passes. | Check on a physical phone. |
| Daily muster shortfall actions | Implemented (unverified) | Need cards assign idle crews up to the remaining shortfall, respecting tribe capacity and role restrictions. Food shows assigned crews, forecast harvest, stores and required food, with a shortcut to adjust assignments. | Pages build and Node suite. | Check the morning muster in a browser. |
| Camp defense tools | Implemented (unverified) | Explicit world pan mode. Defend offers placement, repair, coverage and standing watch, with a shortcut from Camp. Tactical raid damage carries back to the camp. | Pages build and Node suite. | Check panning and repairs in a browser. |
| Attack map and Moses’ inquiry | Implemented (unverified) | Campaign encounters appear as camps or fortified cities. Edom and Moab have passage counsel. The target card offers Moses’ counsel, direct deployment with the recommended host, and optional custom muster. The tactical board shows gold deployment tiles, 3D troop previews, and detailed camps and cities on terrain sampled from the world. | Node inquiry regression and Pages build. | Play a camp and a later city encounter. |
| Tribal muster (attack &amp; defend troops) | Verified | The wilderness map pins foe camps; tapping one musters the army tribe by tribe in a popup; Defend (monthly raid briefing and night-raid panel) opens the same popup to choose defenders; committed men size the tactical reserve, Levi sits the levy out, casualties fall by muster share, and the draft is remembered between battles. | Live browser session: map pin → dossier → war council → muster (odds and squads update live), siege opened with reserve scaled (2,000 full host vs 666/899 part-hosts); raid defense mustered 2,200 men at 70% and resolved; Esc closes just the popup; `node --check` all modules, `npm run build` and `npm test` 48/49 (1 pre-existing environment failure). | Play through a full siege with a part-mustered host. |
| Mobile HUD: right-edge button column | Verified | On ≤820px the HUD's circle buttons stack vertically along the right edge (44px), on ≤560px at 40px, clear of the survival card; desktop keeps the row. | Computed-style checks in same-origin iframes at 715px and 400px (`flex-direction:column`, `align-items:flex-end`, right 8px, tops 88px/76px); 1280px viewport confirmed unchanged (`row`). | Visual pass on a real phone. |
| 40-year Exodus campaign | Implemented (unverified) | 42 Numbers 33 stations in canonical order (four interactive opening visits, 38 wilderness destinations); the supplemental post-crossing tutorial is not counted. The full canonical route is required for new campaign completion. | `tests/journey.test.mjs` covers arrival, blessing, advance and victory; `npm run build` passes. | Manual browser run through station 1 and day-end. |
| Pillar of Cloud & Fire | Implemented (unverified) | Pillar stands at the next station, glides onward, becomes fire at night, remains visible through fog, and drives the compass. | Pillar test verifies target movement and cloud/fire switch; build passes. | Visual check for scale/colour in the running scene. |
| Survival vitals | Implemented (unverified) | Wellbeing, fed, water, warmth, stamina and faith update; starvation/dehydration/cold damage wellbeing; rest/food restore. | Survival tuning test; existing hydration/weather tests pass. | Browser check of HUD updates and death at zero. |
| Survival actions | Implemented (unverified) | Eat manna (F), drink (R), draw water/warm at fire (E), sprint (Shift), with mobile buttons. | Static reference check; action methods implemented. | Manual check of each action and mobile buttons. |
| Living camp | Implemented (unverified) | Camp has tents, fire, market stalls and a crowd of Israelites; camp needs persist. | Scene creation path in `SceneManager.createCampPeople`. | Visual/performance check. |
| Journey HUD & compass | Implemented (unverified) | Year, station, distance, cardinal direction and rotating pillar arrow update in motion. | Guidance math covered by journey tests; DOM references validated. | Browser check at several headings. |
| Story / station UI | Implemented (unverified) | Prologue, station scripture/narrative/blessing modal, victory and ending modals. | HTML references exist; UI methods implemented. | Manual check of each modal. |
| Save/load v2 | Implemented (unverified) | New vitals/journey fields save and load; v1 saves merge forward. | Existing save migration and reference tests pass. | Save in play, reload, continue. |
| Audio & credits | Implemented; listening QA open | Seven contextual original music loops and four one-shots; music, effects, ambience and narration controls. | Existing mixer, saved preferences and credits preserved. | Manual phone/headphone playback check. |
| Core economy loop | Implemented (unverified) | Reserve food, sell/buy surplus, evening temptations, Sabbath. | Existing survival tests pass. | Manual playtest. |
| Tribes & households | Implemented (unverified) | Tribe/household tuning affects speed, quota, spawn count, starting resources. | `js/tribes.json` valid; existing tests. | Balance pass after play. |
| Weather | Verified | Four-day forecast cycle, heat/wind/rain effects, shelter, Sabbath rest. | `tests/migration.test.mjs` weather tests pass. | — |
| Terrain/collision grounding | Verified | Cached surface height matches rendered tiles; collisions resolve without NaN. | Existing terrain/collision tests pass. | — |
| 1 km terrain streaming | Implemented (unverified) | 3×3 sections stream around the player; heights ground the player, stations and pickups; real DEM fallback. | `tests/terrain.test.mjs`; build passes. | Browser check with real tiles/CORS. |
| Wadi Rum biome scatter | Implemented (unverified) | Palms, acacias, tamarisk, shrubs, boulders, outcrops, wadis and massifs populate sections. | Terrain tests verify vegetation and wadi/massif generation. | Visual/performance check. |
| Explored map & JSON tiles | Implemented (unverified) | Visited 1 km sections are recorded, drawn with fog-of-war and real satellite imagery, saved, and cached as JSON records. | `tests/map.test.mjs`; build passes. | Browser map/save check. |
| Moses movement & Walk refocus | Verified | Moses spawns on free ground south of the tabernacle fence (was trapped inside the blocked K_TAB footprint); selecting Walk clears the pan offset and glides the camera in close on him; zoom animates toward its target. | `placePlayerAtCamp` used by all spawn paths; smoke-tested in a live browser session (fresh start, save load, walking, Walk-button zoom); 40 tests + build pass. | Playtest exploring away from camp. |
| PWA update prompt | Verified | Updated service workers wait behind a “Reload” banner; the shell only swaps when the player accepts. | `sw.js` message flow + registration verified in a live browser session (banner shown with a waiting worker); accept flow re-bound outside registration timing with a fallback skip-waiting. | — |
| Resource-flight feedback | Implemented (unverified) | Gathered manna/wood visibly fly to the camp stores with arrival feedback; reduced motion falls back to text pops. | `spawnFlight/updateFlights/drawFlights` wired into manna, wood and citizen deposits; smoke-tested in a live browser session. | Visual polish pass. |
| Camp construction guidance | Implemented (unverified) | Shows material shortfalls and stored defenses on each card, with direct gathering controls and collapsible layout tools. | Build and Node suite. | Check a fresh camp and a camp with stored defenses in the browser. |
| Camp layout editor polish | Implemented (unverified) | Moves snap to a half-tile grid, footprint preview shows blocking reasons live, and undo/redo covers moves and blueprint restores. | Layout banner/redo smoke-tested in a live browser session; static ref check passes. | Full click-through pass. |
| Raid scout intel & coverage | Implemented (unverified) | Raid panel shows approach quadrants (exposed marking), expected losses on failure and per-option costs; HUD/Camp show an always-visible coverage chip. | Rendered raid scout panel smoke-tested in a live browser session (`raidersApproach`, `expectedRaidLoss`, `coverageStatus`). | Playtest of raid outcomes. |
| Determinism (terrain/save/raids) | Verified | Same terrain seed replays identical heights; saves round-trip; raid rolls follow a deterministic LCG stream. | `tests/determinism.test.mjs` (4 tests). | — |
| Mobile share-sheet export | Implemented (unverified) | Exporting a save uses the Web Share sheet where files can be shared, otherwise falls back to a JSON download. | Fallback path smoke-tested in a live browser session; Web Share path needs a real device. | Device check. |
| Runtime GLB integration | Planned | Load GLBs with procedural fallback/colliders. | Procedural geometry still used. | Integrate GLTFLoader and validate scale/origin. |
| Rocks & stone gathering | Implemented (unverified) | Six boulder nodes in the wilderness yield stone (no regen); stone feeds sentry/tower builds; stone flights to stores. | `gatherStone`, `rockNodes`, HUD stone chip verified in a live browser session. | Balance pass on node yields. |
| Tribal quarters (Numbers 2) | Implemented (unverified) | Twelve tribes pitch tents around the tabernacle — Levi inner ring, Judah/Joseph/Reuben/Dan quadrants — with tribe pennants and per-tribe tent counts in Camp. | `buildDecor` quarter layout verified in a live browser session. | Visual pass at other stations. |
| Tabernacle | Implemented (unverified) | Level linen courtyard with a centered tent, equal rear and side clearances and an east approach past the altar. Building inside the court is blocked. | `drawTabernacle` + court exclusion verified in a live browser session. | — |
| Camp migration | Implemented (unverified) | When an area is harvested out, the camp packs up (defenses into the watch store) and re-pitches at a new site; the site persists in saves. | Migration round-trip verified in a live browser session; `camp:{x,y}` restored by `applySaveData`. | Playtest of week-end trigger pacing. |
| Army & named battles | Implemented (unverified) | Amalekites (Ex 17), Sihon, Og and Midianites (Num 21/31) camps spawn along the journey; battles open a war council (send army / Moses & staff / withdraw) with deterministic rolls, spoils and casualties. | Battle overlay verified in a live browser session; rolls ride the raid seed stream (`MannaCore.rollRaid`). | Playtest of all four foes. |
| Standing watch and tactical defense | Implemented | Sentry posts and watchtowers stay placed. Raids open directly into deployment with the saved watch, then the horn starts the raid. A sighting mobilises the rest of the watch. | Node defense tests and production build. | Browser playthrough. |
| Isometric view system | Verified | Desert-Outpost-style camera: quarter-turn yaw rotation (Q/X or bottom-right panel), wheel/button zoom, drag-to-pan with click suppression; the 3D scene rotates through the WebGL camera; WASD stays screen-relative. | Rotation, zoom, drag-pan and click-to-walk verified in a live browser session. | Full click-through at zoom extremes. |
| Desert Outpost world engine (WebGL) | Verified | The world renders through a Three.js orthographic camera on `#gl` (terrain, camp, landmarks, pillar, entities); the legacy tilemap renderer and its grids are removed; click/build targeting raycasts via `screenToWorld`; camp rebuilds via `build()`/`markRebuild()` on month, arrival, migration and structure changes; day/night sky keyframes light the scene. | Live browser session: terrain/camp/Tabernacle render, tents fire at night, pillar of fire, Sinai/Rephidim/shore landmarks, manna and node pickups, build/layout/save-load round-trip; `npm test` 40/40; `npm run build` passes. | Playtest raids/battles and later stations under the new renderer. |
| Muster redesign | Verified | Overview table first (no side rail); clicking a tribe opens its page with a left-hand tribe rail, deploy slider and labelled per-role cells with hand-drawn icons. | Rail hiding, row navigation and remap verified in a live browser session; `npm test` 40/40. | — |
| Judgement test bench | Verified | `judgement-test.html` boots the game's own City Gate module (selectable court round, petition count and difficulty) with the same `applyGateResult` feedback math; a “What the journey reads” panel mirrors Standing→faith, renown→score, band→harvest/treasury. | Live browser session: fresh term judged, verdicts and journey feedback rendered, related-law modal opens. | Full playtest of all difficulties. |
| Performance & animation controls | Verified | Settings offers Animations Full/Quiet/Off (Off freezes the scene clock) and High performance Auto/On/Off with a live fps readout; Auto engages below 24 fps for two seconds (pixel ratio 1, shadows off, particles throttled) and recovers above 34 fps. | Live browser session: toggles changed pixel ratio, `sunL.castShadow` and shadow map; auto engage observed at 20 fps. | Device check on a low-end machine. |
| Remappable controls | Implemented (unverified) | Action keys (eat, drink, interact, camp, map, view turns) live in Settings with click-to-rebind, stolen-binding handling and defaults reset; bindings persist in app settings, not the journey save; action-bar keycaps update live. | Remap to ‘g’, persistence and reset verified in a live browser session. | — |

## Tactical siege battles (js/siege.js)

Status: Implemented (unverified beyond smoke tests)

The siege combat system ported from `examples/desert-siege-13.html`:

- **Monthly raid on the camp** — at each month's close the camp is raided for
  grain (manna) and flocks: a defend battle on a tactical grid built from the
  real camp (tents → tents, sentry posts → walls, watchtowers → towers, the
  tabernacle as the hall, plus four stores sized to the actual manna and
  livestock). The player deploys squads from a reserve, commands stances
  (charge/hold/fall back per troop type), and defends the stores against
  planner-selected approach waves (weakest cover edge first), decoys, arson,
  fleeing carriers, fire spread on the wind and watchtower warning. Stolen
  manna/flocks are carved from the real stores; raiders pitch a raider camp
  with the plunder (state.raiderCamp, persisted in saves) and the player can
  strike the camp with an attack battle to recover it (Raider camp chip).
- **Destroyed towers draw their own ruin** — cracked stump, scattered
  masonry and the fallen crown, settling over about a second (`drawTowerRuin`).
- **The six wilderness battles** unlock once the corresponding narrative
  outcome is acknowledged (SIEGE_BATTLES in js/game/06-encounters.js):
  Rephidim Y1M2D5, Hormah I Y2M5D4, Arad Y40M6D1, Jahaz Y40M7D1,
  Edrei Y40M7D3, Midian Y40M10D1. The foe pitches camp via the existing
  red-tents war council and the battle is fought as a tactical assault (attack)
  — or a defense of the camp for foes that march out on Israel — replacing the
  old single dice roll. Victory applies the foe's spoils through the shared
  applyBattleVictory path; failure follows applyBattleFailure. Win or lose, the
  battle window stays open on an outcome panel (explicit attack
  succeeded/failed verdict) until the player returns to camp; the camp is
  paused for the whole battle.
- Suits squads: victory condition, reserve economics and casualties scale with
  army/population (menPerSquad capped at 900 men).
- Battle rolls ride the deterministic raid seed stream (state.raidSeed → mulberry32).

Verification: `npm test` 40/40; `npm run build` passes; live smoke of raid,
retaliation raid (recovery) and the scheduled Rephidim assault through the war
council; save round-trip of raiderCamp/pendingSiegeRaid.

| Story Chronicle and linear wilderness events | Implemented (browser verification pending) | 66 chronological milestones with EN/ES localized decisions, one-time effects on tribal morale/health/faith, persisted outcomes, read-only Chronicle, final Jordan epilogue at year 40. | `tests/story-events.test.mjs`; complete calendar simulated. | Play new and migrated journeys in both languages; tune impact sizes and long quiet years. |

- Hebrew localization is available as a review draft with RTL menus, offline font, individual court locales and an offline Hebrew text QA page. Native-speaker review remains a release requirement.

- Arabic localization preview: RTL interface, Arabic narrative/court and UI catalogues, sourced Arabic Bible excerpts and separate Arabic text QA.

- Camp needs and projected stores use duotone headings, resource/status/metric icons and construction cards; ordinary campaign tents and flock pens are managed by the tribes.

- Historical prologue: Rameses, Succoth, Etham and Pi-Hahiroth remain accessible from the start with Scripture references and Read more; their map markers are visually distinct and do not count as campaign visits. The Red Sea Shore remains a playable post-crossing recovery location.

- Morning muster: Auto assign balances available crews across essential supplies, camp service, watch and useful construction materials; players can edit or undo before confirming. When deliveries are already recorded it prepares the next day without a duplicate collection.

- Limited pre-manna forage is an ordinary food gameplay abstraction. The food role remains assignable, auto assignment gathers the available rations, and the crew receipt caps collections across reload and relocation. Manna remains unavailable until its story decision is acknowledged.

- The campaign labels military assignment units as clans, without repeating the internal headcount. Tactical squads and actual casualties remain separate.

- Foraging now explicitly trades labour: three crews per ration initially and five from Day 4, with the daily scarcity limit explained in the provision heading. Manna gathering is substantially more productive.

- A free starter sentry post can be built without Watch crews; the total number of free sentry posts cannot exceed confirmed eligible Watch crews, subject to the existing twelve-defense cap. Existing and stored posts are never deleted.

- Upgrade availability is calculated from the actual next-level cost for each placed defense. A blocked upgrade shows why, with no material or level changes.

- Strict sentry allowance: one per eligible confirmed Watch crew, including zero if no guard duty. Stored posts are preserved and deployable only within the current field limit.

- Growing camp: up to 32 tents and eight pens per tribe within a bounded, population-scaled footprint. Larger camps track eight rather than four defensive approaches, require posts farther out, and can support more defenses.

- Mobile defense dock: Add defenses contains watchtower and sentry; Controls contains upgrade, repair, protection highlight and Watch; Overview retains coverage, materials and staffing. The single bounded scrolling area and camera rail remain accessible. Survival and gathered-today panels collapse together; phones default to compact HUD unless a saved preference exists.
