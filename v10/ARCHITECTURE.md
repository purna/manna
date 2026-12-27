# MANNA — Architecture

## Current runtime — 1.0.0 (26 December 2026)

Work in `v10/`. This is the owner-approved 1.0 release source; v9 remains preserved for rollback. Use the root build/test commands and the [release acceptance checklist](BETA_ACCEPTANCE.md). All older version headings and evidence below are historical; new results must be recorded against v10. Keep save and accessibility keys compatible, and do not publish without owner approval.


The v8 Three.js scenes share a lazy glTF model cache in `js/building-models.js`. The camp and siege scenes fit those models into the current tile footprints and show their built-in geometry until the asset loads. The build stages the browser-sized kit from `assets/game-models`. Regenerate it from the local model authoring project with `node v8/scripts/prepare-building-models.mjs` from the repository root (requires macOS `sips` and `cwebp`).

### Canonical station terrain

The 42 individual editor-compatible source scenes and manifest live in `examples/location/stations/`. A build-generated catalog and merged terrain layer stream those authored patches into v10; all scene JSON files are also bundled for the opening previews and offline use. The authored locations are illustrative game geography, not a claim of archaeological certainty. The four opening stops are explicitly acknowledged; the wilderness route visits the remaining 38 in Numbers 33 order. The supplemental Red Sea Shore tutorial is not a 43rd canonical station.

### Beta audio and promotional media

`27-audio-mixer.js` chooses a contextual original music loop and crossfades between title, dawn/day/night, camp, sacred and danger. One-shot stingers are invoked at actual resolution (not replay or reopening). `assets/audio/music/game-audio-manifest.json` records source and export checksums. `promo/` contains four scored landscape and four portrait video variants; `press-kit/build.py` builds four localized press pages and ZIPs after Vite creates the game runtime precache, excluding videos and press downloads. Local WAVs and previous media remain in the ignored production archive. The landing pages include a language-specific Press Kit section with direct ZIP download. Press media remains outside the game settings. The itch.io package launches the game directly, with PWA installation and worker registration disabled only in that export.

### Beta resource ownership

The existing Three.js r128 classic renderer also supplies GLTFLoader-r128. Group-owned procedural resources are tracked synchronously before async cached model attachments. Rebuilds and pool removal dispose only owned allocations; shared primitives, palette materials and glTF template resources survive. Detached nested fire/smoke are pruned using scene ancestry.

## Current v8 development runtime (0.8.0)

The authoritative player entry is `v8/index.html`, with classic scripts in `js/game/00-story-*.js` and `01-boot-core.js` through `24-reading.js` loaded in dependency order. Vite copies assets and locale catalogues, rewrites classic script revisions, hashes the worker and builds `v8/dist`. The root build script stages the promotional language landing in `dist/index.html` and the game shell in `dist/game.html`, preserving the same origin and runtime asset paths. The preview copy `v8/landing.html` and four language pages are synchronized from the root during builds. The earlier module-based implementation notes below are historical.

| Responsibility | Current modules |
|---|---|
| Game clock, state and world | `01-boot-core.js`, `03-world.js`, `04-state.js`, `07-time.js` |
| Story content/scheduler and UI | `00-story-data.js`, `00-story-core.js`, `20-story-events.js`, `locales/events/`; fixed IDs/days, acknowledgement and saved effects |
| Recurring appointed times | `00-story-core.js`, `20-story-events.js`, `07-time.js`, `locales/*/observances.json` | Known dates after priesthood; compact annual schedule and idempotent dusk outcomes |
| Camp and resource management | `05-havens.js`, `09-gameplay.js`, `10-muster.js`, `19-muster.js`; daily deliveries and bounded collection history |
| Station progression and objectives | `04-state.js`, `11-survival.js`, `21-journey-tasks.js`; objective readiness from live state, real outcomes on dusk/arrival; `12-save.js` persists bounded `journeyDayOutcomes` and `pendingStationDeparture` |
| Court / raids | `08-trials.js`, `city-gate/`, `06-encounters.js`, `js/siege.js`, `js/weekly.js`; story-based legal and combat eligibility |
| Camera, rendering, controls | `02-engine.js`, `13-draw.js`, `14-entities.js`, `15-hud.js`, `16-input.js`, `17-overlays.js`, `18-loop.js` |
| Geography / authoring | `js/location-map.js`, `js/location-map.json`, `js/journey-geography.js`, `js/terrain-scene.js`, `js/location-terrain-scenes.js`; selected route is cartographic, simulation coordinates remain stable |
| Four-language UI | `js/i18n.js`, `locales/locales.json`, EN/ES/HE/AR domain JSON; locale boot finishes before dynamic UI |
| Reading accessibility | `24-reading.js`, `css/reading.css`, EN/ES/HE/AR `reading.json`; browser-local independent preferences, typography scale only in sheets, on-demand browser speech of visible text |
| Saves and offline shell | `12-save.js`, existing browser save keys/rolling backup, versioned payload, `sw.js` Manna-owned cache namespace and revision |

### Game progression and terrain

The campaign calendar is 12 months × 7 days × 40 years. Story gates require both canonical game day and acknowledgement. The active landmark comes from the chronological station picker; early tasks prepare departure and sustain camp before the first eligible arrival. Story decisions cannot replace canonical events. The final Jordan epilogue is the win gate. Court templates are filtered by introduced scripture, and the six named foes unlock independently from monthly raids. The sanctuary mesh and priesthood/census UI progress with acknowledged events.

The full synthetic geography is 108×108 biome cells (100 m per cell; 4×4 game tiles), implemented as a 9×9 supergrid of 48-tile regions (25 m per tile). Active simulation is 3×3 (144×144 tiles) in window-local coordinates; the visible 5×5 window adds 16 lightweight outer regions in interior areas and clips at map edges. The outer region uses the same absolute geography and height lookup, does not add gameplay entities or raycast targets, and uses lower resolution for mobile/performance mode. Existing walking recenter and camp-migration limits apply. Imports accept the existing 28×28 absolute-cell scene format with 0–8 dry heights, preserve protected anchors and reject conflicting overlapping patches. No automatic bulk merge.

### Current verification and open risks

The first v8 build inherits the v7 state schema, localization, story IDs, synthetic geography, save keys and runtime architecture. Keep all these compatible unless an explicit migration is necessary. The older day-1057 collapse was corrected in the v7 balance pass; controlled favourable and mixed runs subsequently completed day 3360. Re-run those fixtures against the active source rather than treating inherited evidence as v8 verification. See [testing](TESTING.md) and the [0.8 acceptance plan](../docs/MANNA_0_8_ACCEPTANCE.md). Physical-device GPU and full manual gameplay remain open.

## Historical architecture notes — earlier implementations

## Runtime (historical)

Campaign sheets use one shared scroll body and fixed action footer, with titles and navigation outside the scroll area. The camp rail and tribe cards share that body; selected tribes show one card, while All tribes shows the full list. On very short screens with large text, the sheet itself scrolls instead of nesting a scrollable body. Story choices and the narrative share one body.

The build uses a content revision for classic script URLs and the service worker cache, keeping HTML and its event handlers in sync during updates.

Camp’s Overview and Build and organise tabs share the existing camp state, actions and scroll area.

The Attack map resolves Moses’ inquiry on the target card. Recommended deployment and custom muster both enter the same tactical engine. Battlefields sample the encounter’s terrain tiles and elevations. The deployment overlay uses the same tile checks as placement, and troop cards render previews from the tactical models.

Crew plans pool food and water. Wood and stone are split at dusk between the shared camp store and each tribe’s reserve using the contribution set at muster. Tribal reserve materials fund monthly household projects, and repeated heavy levies can stall growth. Placed pens and grain stores supply the locations used on the tactical raid board.

Daily crew harvests append one compact row `[day, manna, water, wood, stone, wool]` to `state.collectionHistory` after actual delivery. This is gross collection before household levies, consumption and water storage caps, not a store balance. Saves retain valid recorded days (maximum 3,360); old saves start empty and the chart distinguishes unrecorded from zero. The Projected Stores history view aggregates these rows into daily, monthly or yearly totals without changing crew allocation.

The Defend panel drives the field placement, repair and coverage tools. Monthly raids use the saved watch (or a default share) and open in deployment. The available reserve is split between ready squads and reinforcements released on first sighting. Defenses keep their placements across weeks. Monthly raids exchange each defense’s condition with the tactical board, using its index in the frozen camp layout to return damage to the original structure.

A Vite + Three.js browser game. The source lives in `js/` and is bundled by Vite. Root `index.html` is the development entry; `npm run build` writes `dist/`.

The shipped game also runs directly from the inline script in `index.html` (self-contained, no module build): it loads `js/iso-core.js` for save/share validation and `plugins/three.min.js` for the world engine.

### World engine (Desert Outpost migration)

The world renders through a Three.js `WebGLRenderer` + `OrthographicCamera` on a `#gl` canvas layered under the 2D overlay `#c`, which still draws the HUD, labels and weather. Key pieces in the inline script:

- **Coordinate system**: `WT(i) = i - N/2 + .5` maps tile indices to world units; `W2S()`/`screenToWorld()` convert between screen and world through the camera ray; `gyAt(x,y)` returns blended ground height.
- **World data**: `ter/TH/gtype/kind/lvl/palm/dune` grids (water, grass, tree/structure occupancy, dune tints) generated by `buildTerrain()` (WFC desert, ponds, oases, station clearings) and mutated by `flattenAt()` for the camp/stations.
- **Ground mesh**: `rebuildGround()` builds one vertex-colour plane geometry blended from the terrain palette; rebuilt when the world seed or camp site changes.
- **Camp build**: `build()` runs the Desert Outpost pipeline each rebuild — Tabernacle on a reserved flat pad, ten starting pitches per tribal quarter, same-tribe merged long tents, sentry walls/towers, pens/flocks, dressing and dunes — driven by `markRebuild()` from month turns, station arrivals, camp migration and structure changes; `syncGrid()` mirrors structures and tents into the `kind` collision grid.
- **Entities**: pooled `THREE.Group`s (`PEO3`, `STN3`, towers, tents, fires, pillar, manna, flocks) with `skyAt()` light keyframes, `moveFlocks()`, `animateAmbient()` and `draw(dt)` as the single frame entry that renders the scene then the overlay.
- **Camera**: quarter-turn `view.rot` yaw (Q/X or panel), wheel zoom, drag-pan on `#c` with click suppression; WASD walk stays screen-relative.

```
index.html
  styles/main.css + survival.css + journey.css
  js/main.js
    LoadingScreenManager
    Game
      AudioManager, WeatherManager, PlayerManager, SceneManager,
      UIManager, ParticleManager, SaveManager, MarketSimulation,
      DayNightManager, WildernessManager, JourneyManager, PillarManager
```

## Main systems

| Concern | Files | Notes |
|---|---|---|
| Boot / loop | `js/main.js`, `js/Game.js` | Scene, render loop, day/year timer, survival drain, actions, win/loss |
| 40-year journey | `js/JourneyManager.js`, `js/config.js` | Eight stations, year tracking, pillar target, compass guidance, blessings, victory |
| Pillar of Cloud & Fire | `js/PillarManager.js`, `js/DayNightManager.js` | Cloud by day, fire by night, distant fog-ignoring shaft, point light, ground halo |
| Survival | `js/Game.js`, `js/config.js`, `js/UIManager.js` | Wellbeing, hunger/fed, hydration, warmth, stamina, faith; eat/drink/fill/warm actions |
| Player | `js/PlayerManager.js` | Moses robe/headwrap/staff, walking animation, sprint/stamina, terrain grounding, collisions |
| Terrain cache | `js/TerrainStore.js` | Persists 1 km sections as JSON records in IndexedDB; loads automatically |
| Explored map | `js/MapManager.js` | Explored-section summaries, Esri satellite basemap and fog-of-war canvas |
| Terrain | `js/TerrainStreamer.js` | 1 km section streaming, Wadi Rum procedural terrain, Terrarium/SRTM adapter, wadi carving, vegetation and rock scatter |
| World | `js/SceneManager.js` | Landmarks, eight station monuments, camp crowd, pickups, legacy tile fallback |
| Persistence | `js/SaveManager.js`, `js/GameState.js` | localForage save v2; v1 saves merge forward safely |
| Wilderness economy | `js/WildernessManager.js`, `js/wilderness-day-cycle.js` | Tithe, Sabbath, Golden Calf, Bronze Serpent, camp needs |
| Day/night | `js/DayNightManager.js` | Sky/fog/light lerp, sun/moon, torch, stars, pillar fire blend |
| Audio | `js/AudioManager.js`, `assets/audio/` | Howler music/SFX |
| Tuning | `js/tribes.json`, `js/config.js` | Tribes/households; survival and station data |

## Journey data flow

1. `Game.startGame()` resets `GameState.journey` and survival stats, then `JourneyManager.getTarget()` places `PillarManager` over station 1.
2. `Game.animate()` runs `JourneyManager.update()` while playing. When the player is within `config.journey.arriveRadius`, `arrive()` pauses the day, applies the station blessing and opens the story modal.
3. `Game.advanceStation()` → `JourneyManager.advance()` marks the station complete, advances the index, moves/glides the pillar, relocates the day's manna around the new camp, and resumes play.
4. The final station calls `Game.victory()`. Reaching the fortieth year before then calls `Game.journeyEnding()`.

## Terrain streaming

`Game` enables `TerrainStreamer` from `config.terrain.real`. Each 1 km section is compressed into a 96-unit game tile. The streamer:

1. builds the first 3×3 ring before landmarks/player creation (`initAsync`),
2. optionally fetches real Terrarium elevation tiles and applies them to the ring,
3. streams new sections around the player as they walk,
4. samples height for the player, pickups, stations and clicks from the active grid,
5. scatters biome-specific plants and rocks per section.

If external tiles are unavailable, a deterministic Wadi Rum model supplies sandstone massifs, dunes, wadis, an oasis and vegetation. Heights are normalised around `terrain.real.baseElevation`.

## Map and terrain persistence

The full Numbers 33 reference route is rendered by `js/game/11-survival.js` from `js/journey-geography.js`; actual visits are mapped by stable atlas IDs, and unmatched reference locations are explicitly itinerary-only. The embedded Natural Earth 1:50m physical-vector extract is generated by scripts/build-journey-basemap.py and remains offline; its modern geography is independent of the synthetic world and does not alter gameplay, chronology or saves. The playable Exodus map in `js/game/15-hud.js` uses one canvas for the schematic journey overview, the illustrated Egypt and Red Sea Crossing close-ups, and the wilderness relief from `js/location-map.json`. The region menu and canvas share selection state. Wilderness focus projects the selected pin to the centre of the chart using existing station and camp records.

- `TerrainStore` keys records by `terrain:<tx>:<tz>` and stores height arrays plus source metadata.
- `TerrainStreamer` checks the JSON cache before real DEM, then writes either the DEM or the procedural fallback record.
- `MapManager` stores a lightweight summary per explored section in `GameState.map` (min/max/avg, 4×4 thumbnail, source, visits).
- The map canvas is drawn on demand. Explored sections use Esri World Imagery tiles; unknown sections are covered by fog.
- Meshes unload when distant, but JSON records remain available for later reloads.

## Save shape (v3)

`GameState` persists player vitals (`health`, `hydration`, `hunger`, `warmth`, `stamina`, `faith`, `waterskin`), `world.day` (interpreted as the year in the journey UI), `map` (explored sections), and the existing market/wilderness/session data. Loading merges saved nested objects onto defaults, so older saves keep working.

## Asset notes

- Terrain, characters and landmarks are procedural Three.js geometry. Blender `.blend`/`.glb` assets in `models/` remain available for future runtime integration.
- Published paths kept stable: `assets/audio/`, `fonts/`, `js/tribes.json`, `plugins/`, `favicon.ico`.
- The Vite config copies those runtime assets into `dist/` on build.

## V5.2.5 — Story Chronicle

`js/game/00-story-data.js` defines the 66 authored dates, chapter/icon identifiers and numeric decisions;
`00-story-core.js` is the pure chronological scheduler, save migration and
bounded effects model. `20-story-events.js` renders the shared event overlay,
persists pending/confirmed/acknowledged phases under the existing save lock,
and opens the read-only Camp Chronicle. The day loop checks for due events
before work; location arrival no longer triggers or ends the story.
The single authoritative morale metric is 100 minus tribal unrest. A separate
per-tribe health value responds to story choices and daily food/water conditions,
and can strain growth; existing player survival health remains unchanged by
story health effects. Both event languages are under `locales/events/`; the
normal Vite asset copy and revision hashing include them. Legacy flags are
preserved, earlier missed events become read-only recaps, and no historical
reward or penalty is replayed.

### Hebrew reading direction

The locale registry adds `he` with direction `rtl`. `js/i18n.js` sets both HTML language and direction on startup/switch; `css/hebrew.css` supplies the bundled Noto Sans Hebrew font and handles directional controls. Geographic canvas coordinates, compass directions and key assignments are not mirrored. The City Gate display adapter keeps independent per-locale dictionaries and reconstructed case text, leaving saved decisions, IDs and scoring unchanged. Hebrew Bible references may use different verse numbering; the locale keeps a per-law reference map for displayed Hebrew excerpts.

Arabic (`ar`) reuses the RTL layout and has a bundled Noto Sans Arabic font. The court adapter initializes independent locale dictionaries, including the Arabic Bible excerpt/reference records. Language changes affect rendered text and reading direction only, not campaign state, game controls or map coordinates.

- Campaign civic buildings: base tents remain representative, capped extra pitches and flock pens reconcile on workday dawn, fresh camp and legacy loads. Automatic pieces are tagged in saves, excluded from paid growth bonuses and share blueprints, and participate in tactical raid losses. Defense planning is a UI freeze independent of the playing renderer.

- Defense drafts are transient UI coordinates, never deployed structures, saves, watch staffing or raid protection. The preview shares final placement validation and delegates confirmation to the existing construction path.

- The day harvest receipt saves confirmed crew counts and start hour. The gathering visualization reads only this receipt and recorded totals; its figures have no impact on resources or population. Restored daily display values use the ledger rather than recreating any delivery.

- Remote defenses keep world positions across window changes and saves; the tactical camp board includes only posts physically inside its 28-tile field. The warning system tests real distance against staffed level-dependent radii, including distant outposts.

### Terrain-safe placements and chronological geography

The shared placement ground predicate checks water, elevation continuity, rocky tiles and dunes across each object footprint. Automatic placement, camp grammar, build validation, and map-window redraw use the same rule. Journey geography remains offline; its itinerary is disclosed as a chronological prefix of the Numbers 33 locations using existing story-event dates. Undated wilderness halts are disclosed together at the return to Kadesh rather than assigning fabricated dates. Recorded visits remain independent of story dates.

- The geographic itinerary separates historical stations 1–4 from actual gameplay visits; the prefix always contains at least four historical records. The existing shore landmark is a post-crossing recovery objective, not a requirement to replay the crossing.

- Auto muster builds a separate deterministic draft from crew caps, current finite sources and the existing household/material contribution functions. Future-day forecasting uses a planning snapshot and leaves the game date and delivery receipt unchanged.

- The existing food resource ID (manna) is retained in saves. foodCrewHarvest selects capped provisions or genuine manna according to the narrative gate; pre-manna collections join protected provisions and never spawn manna pickups.

- Clan is player-facing terminology only: COMPANY_SIZE and the save/defense staffing arithmetic remain unchanged.

- remainingNewDefenseSlots centralizes free-sentry staffing limits for toolbox, construction forecasts, preview and final confirmation. Existing paid redeployment bypasses new construction limits.

- Defense capacity is a population-scaled bound; actual new sentries and upgrades are additionally gated by confirmed crew requirements. A post with partial staffing has the effective detection and strength of its supported level. Upgraded local posts retain a standing clan and muster additional clans into field squads; remote posts rally at the edge without duplicating reserves.

- Defense dock tabs/fold are transient UI state in 10-muster.js, wired in 17-overlays.js. A ResizeObserver tracks the stage navigation clearance, CSS hides the dock while an armed tool/placement preview is visible on mobile, and one panel body owns all scrolling. HUD collapse reuses its saved preference and controls both survival and collection cards.
