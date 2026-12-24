# MANNA — Testing guide

## Beta verification — 1.0.0-beta.1 (24 December 2026)

Work in `v10/`. This is the private beta development baseline, copied from the latest v9 source. V9 remains the default root release and its files are preserved. Use the beta-specific commands in [README.md](README.md) and [beta acceptance checklist](BETA_ACCEPTANCE.md). All older version headings and evidence below are historical; new results must be recorded against v10. Keep save and accessibility keys compatible, and do not publish without owner approval.


## 0.9.0 private candidate (24 December 2026)

See [final candidate QA](FINAL_0_9_QA.md) for actual results, package paths and outstanding physical/manual acceptance. Use `npm run build:v9:preview` and `npm run test:v9:preview` for version-local packages; root release now selects v9.

## Active 0.8.0 baseline verification (23 December 2026)

The new v8 source is copied from v7. The checks below retain v7 history; they do not certify the new version. Use the [0.8 acceptance plan](../docs/MANNA_0_8_ACCEPTANCE.md) and record actual v8 results separately.

From the repository root, run `npm test`, `npm run test:viewer`, `npm run test:campaign` (including mixed, severe and neglect fixtures), `npm run review:text && npm run test:text`, `npm run review:dialogues && npm run test:dialogues`, and `npm run build:pages`. Check generated flat `dist/` locally at `http://localhost:5500/` and `/game.html?lang=en`, `es`, `he`, `ar`. Verify the runtime version, save migration, offline update and package consistency. Record the exact date, command, count, result and remaining limitations before claiming success. A rendered UI fixture is not a physical-device or full manual combat test.

### Verified v8 baseline and first gameplay change

23 December 2026, local Node 24.13.0 / isolated Chromium:
- 326 game tests and 19 terrain-viewer tests passed. Fresh flat Pages build and entry-point/cache checks passed; Chrome MV3 package and four Facebook adapter/package tests passed. Facebook ZIP is 0.8.0; neither distribution was uploaded.
- Review inventories: 2,729 ledger rows, 2,034 dialogue cards / 1,914 legal variants, 12,716 text QA rows, all 613 Scripture fields in English/Spanish/Hebrew/Arabic. Inventory is not independent editorial approval.
- Favourable and mixed seeds 123456, 4102, 6209 reached day 3360 with all 66 scheduled story events, eight landmark visits and no unrelated shortages. 131 short days arose from travel or the following Sabbath. Severe raids failed on day 14 due to unrest, while neglected supplies failed on day 10; three severe food shortages followed looting. Controlled battle and travel fixtures are not manually played battles.
- Dusk supply history records demand, consumption, shortages and closing reserves, one record per actual meal; no backfill into legacy saves. Verified fixture/normalization, all six campaign paths, and actual game-shell DOM in isolated Chromium at widths 320, 390 and 1280, with no horizontal overflow or page errors. Renderer substitution was used for this UI check; physical devices and actual offline v7→v8 upgrade still need testing.

### 24 December 2026 — journey recovery verification

After reconnecting the Mac, confirmed all v8 source changes survived. Added the nine missing map lore articles and matching four-language descriptions; both localization regressions were resolved. All **328** game tests passed, Pages build and entry validation passed, and the final distribution route, save code and lore data matched their source byte for byte. The favourable controlled campaign reached Day 3360 with all 66 story decisions and no shortages unrelated to travel or the following Sabbath. Manual physical-device and complete journey playthrough remain open.

### 24 December 2026 — Biblical chronology and story source panels

All 329 game tests passed; 26 story-specific tests include all 66 events, 75 checked passage spans, four edition link formats and date-note availability. Isolated Chromium loaded the actual game shell with substituted world renderer, checked three story dates in EN/ES/HE/AR at 320, 390 and 1280 px (36 layout combinations), no page errors or horizontal overflow. Review ledger was regenerated; 2,729 rows, 2,034 dialogue cards, 12,807 text QA rows, all 613 Scripture excerpt fields in four locales. These checks do not constitute full narrative/legal interpretation or native-language approval.

### 24 December 2026 — Leadership dilemma expansion

330 game tests passed, including all 54 practical benefit/cost choices, legacy chosen outcomes, translations and independent water relief. Both favorable and mixed controlled campaigns reached day 3360 with all 66 events, eight landmarks and no ordinary shortages; 131 shortages came from travel or the following Sabbath. Isolated game-shell DOM checks of Rephidim, seventy elders and second census, across four locales at 320/390/1280 px (36 layouts), passed with no page errors or horizontal overflow. QA catalogues and flat Pages artifact were rebuilt; 12,927 unique text QA entries, 2,034 dialogue cards and 2,729 review ledger rows. Manual gameplay and native-language editorial review remain pending.

## Inherited v7 verification records

- Single-scroll and crew-only gathering: isolated Chromium verified 66 panel/viewport checks per language (264 total) at desktop, phone, and short landscape with large text. Camp selection shows the matching tribe; All tribes reaches the final card and Return remains accessible at desktop. No nested or horizontal scrolling was found in the checked panels. Two new regression tests block personal campaign gathering and removed workshop buttons; all 283 pre-existing tests passed. The graphical world renderer was substituted for the layout checks.

- Promotional trailer revisions: all four 28-second cuts decoded at 1280 × 720, 24 fps, with 44.1 kHz soundtrack and zero clipped PCM samples. Reviewed frames during text reveals and at full hold, including Hebrew and Arabic right-to-left layout.

- Gallery: actual v7 browser screenshots (real Three.js software rendering) of demo gameplay, management, court, maps, story and tactical battles. Localized gallery controls tested at desktop and phone viewport sizes, including touch and RTL. Four active PWA manifests verified with Chrome DevTools; Arabic cold offline launch passed.

- Default language landing: isolated Chromium checked all six root/alias/localized Pages entry pages at 1440, 390, 320 and landscape 844px widths. Hebrew online launch and Arabic offline launch reached the game; the PWA precached 579 URLs and Chrome reported no installability errors (renderer substituted).

## Earlier regression and release checks (v0.7.0, 22 December 2026)

Run from the repository root:

```sh
npm test
npm run test:viewer
npm run test:campaign
npm run test:campaign -- --mixed
npm run test:campaign -- --mixed --seed=4102
npm run test:campaign -- --severe
npm run test:campaign -- --neglect
npm run build:pages
python3 -m http.server 5500 --directory dist
```

Terrain texture QA: all 9 active and 16 horizon meshes have a common image map and aligned UVs in normal and high-performance modes, including recentering. Isolated WebGL rendering of the full 25-region terrain (production geometry sampled at tile corners) visibly textured every region and the shader-free map probe retained contrast; full hardware/mobile frame rate remains unverified.

Latest local result: **258/258 game tests and 19/19 editor tests passed**, flat Pages production output and diff check passed. Regression families: chronology gates (food, court, route, sanctuary); event scheduler, localization, named battles, land/map, terrain validator/horizon, crew forecast/collection, court rules/register, siege/defense, journey objectives and saved arrival, offline cache, deterministic weekly and save migration.

The accelerated campaign uses the actual game clock, daily crew/consumption, court and story scheduler, but controlled arrival, oasis and battle outcome fixtures. Favourable result: day 3360 victory, all 66 events, 3359 fed musters, 478 courts/956 petitions, 479 outcomes, 8 landmark arrivals and 6 named unlock days. Mixed result (both seeds): victory at day 3360, no shortages, 66 events, 956 petitions (136 wrong), 479 controlled raids (47 losses), order low of 84 and final order 100. Heavy repeated raids: unrest loss at day 35, four defeats. Unstaffed stores: loss at day 25.

### Social sharing across four languages (23 December 2026)

- Isolated Chromium checked all eight locale/orientation preview pages, localized Open Graph metadata and links, desktop and portrait sharing from the actual start menu, live language switching, native-share and clipboard fallback (mocked, no posts), and 320/390/1440 px layouts. Both image sizes are verified. Social crawler previews must be checked after deployment.

### Hebrew and Arabic responsive audit (23 December 2026)

- 21 actual built UI states per language at 1440×900, 1024×768 (140% text), 390×844, 320×640 (140%), and 844×390 landscape: **210 layout checks**. Covers start, settings, camp, tribes/needs/stores/history, guide/tribe and all-tribes views, watch and defence, war council, map, raid and outcome, story and consequence, live hearing/verdict and journey end. Isolated Chromium with WebGL renderer substituted; real DOM, fonts, map and scroll cues. No measured horizontal overflow or page errors after fixes.
- The promotional landing and four language pages fit 1440, 390, 320 and 844-pixel viewports; every language page points to the correct game launch locale. Both offline text QA tools passed normal filtering, marking, export/import and mobile overflow checks.
- Actual mobile hardware, screen readers, native speech output and native-speaker text review remain separate release checks.

### Current hands-on QA checklist

- Location editor: camp and battle adapters passed isolated browser input checks with an actual shared terrain mesh and substituted WebGL renderer: isometric raise, 3D raise/lower and paint, return to overview and export. Both exported patches were merged together into an isolated registry; the game resolver loaded their exact explicit paint and height values. Actual GPU rendering remains a hands-on check.

- Journey guidance: verify projected readiness and recommended shortcut, seven completed days (no inferred legacy days), new construction goals (not re-pitched structures), shortage toast and recent shortage review. Actual built UI shortcut and warning checks passed at EN desktop and ES mobile widths, with the 3D renderer substituted.

- Projected Stores: choose a Collection priority, review the crew source and stock changes, then cancel or apply. Verify protected rations, sixth-day reserves, depleted sources and no second delivery. The built UI passed isolated Chrome checks in English desktop and Spanish mobile widths with the 3D renderer substituted.

- Fresh Day 1 in both languages: departure provisions and camp assembly, no Mount Sinai spoiler or manna; choose first event, assign crews, review Projected Stores and daily forecast; correct success toast/history after a fully supplied dusk.
- Landmarks unlock with relevant day + story acknowledgement; arrive, receive blessing once, reload before Continue, verify recorded arrival and migration without duplicate gain. Map shows visited places only; choose both geographical hypotheses.
- Check Days 8/9 food/Sabbath, Day 14 court, Days 36/85/86 sanctuary/priesthood and Day 92 census. Test the six named battles at their authored dates, plus monthly raid and recovery flow.
- Use pan and zoom across the 5×5 window, walk toward edges and observe streaming. Ensure ground, collision, camp layout, protected anchors, mobile performance mode. Test an individual imported scene after dry-run; confirm conflicting overlap refusal.
- Verify Spanish text and keyboard/touch controls at desktop and phone widths, fixed panel footers, HUD clock and real task feedback. Isolated Chromium tested 1440×900 EN and 390×844 ES with renderer substituted, zero horizontal overflow or page errors. Full graphical and physical-phone QA is still open.
- Test new, legacy, corrupt-primary backup and imported saves; reload in story, court, station and raid flows; verify no duplicate resource or outcome effects. Check offline cache and acceptance of updates without removing sibling-project data.
- After owner push, identify exact deployed SHA, visit public root and both language paths, verify Day 1 and the latest Journey UI in a fresh browser. Do not identify a new build by semantic version alone.

### Next balance acceptance checks

Play real defense and recovery battles. Check inventory, tribe totals, monthly report and Chronicle agree. Compare crew pressure against calendar-based quotas before making demand population-dependent.

## Earlier test documentation — historical reference

## Automated checks (historical)

```bash
npm run build
npm test
```

`npm test` runs `node --test tests/*.test.mjs`:

- `tests/survival.test.mjs` — food reservation, market, hydration/weather, collisions, 30/60 fps movement, tile grounding.
- `tests/migration.test.mjs` — particle lifecycle, scenery/collider creation, local references, forecast cycle, weather particles, Stats import.
- `tests/journey.test.mjs` — journey start/guidance, station blessing/advance, eight-station victory, pillar cloud/fire and movement, survival tuning.
- `tests/terrain.test.mjs` — 1 km section streaming, deterministic heights, wadis/massifs, vegetation, Wadi Rum projection and player-driven tile loading.
- `tests/map.test.mjs` — explored-section records, real-DEM updates, map reset and JSON section round-trip.
- `tests/v2-core.test.mjs` — share-code encode/decode, save migration and validation rules.
- `tests/determinism.test.mjs` — identical terrain heights across fresh sessions, save/load JSON round-trip plus migration idempotence, and raid-roll determinism through `MannaCore.rollRaid`.

Expected result for the current story release: 123 passing tests. The Vite build should complete with no errors (the existing chunk-size warning is expected).

## Static checks

```bash
python3 -m json.tool js/tribes.json >/dev/null
python3 - <<'PY'
import re, pathlib
html = pathlib.Path('index.html').read_text()
ids = set(re.findall(r'id="([^"]+)"', html))
for f in pathlib.Path('js').glob('*.js'):
    for ref in re.findall(r"getElementById\('([^']+)'\)", f.read_text()):
        if ref not in ids and ref != 'narrativeToasts':
            print('missing', f.name, ref)
PY
```

`narrativeToasts` is created dynamically and is expected to be absent from the HTML.

## Manual browser smoke test

1. `npm run dev`, open `http://localhost:5173/`.
2. Confirm the MANNA menu, then **Begin the Exodus**; close the prologue with **Take up the staff**.
3. Confirm the journey HUD shows Year 1, **The Red Sea Shore**, distance/cardinal and a rotating compass arrow.
4. Walk/steer (`WASD`/arrows), sprint (`Shift`), collect manna, eat (`F`), drink (`R`), fill the waterskin at the Oasis/Split Rock (`E`). Check the journey HUD terrain badge: `Wadi Rum · SRTM DEM` or `Wadi Rum · generated`.
5. Walk toward a new 1 km section and confirm terrain/plants keep streaming in.
6. Follow the pillar; verify the cloud glows by day and becomes fire at night, and that reaching the station opens the story/blessing modal.
7. Press **Continue the journey**; confirm the pillar moves on and the HUD updates.
8. Let the day timer end; verify food reservation, market, evening choices and the next year.
9. Pause/save, reload, continue; verify vitals and journey position restore.
10. Open the map (`M`); confirm explored sections show the real Esri satellite basemap, unknown sections stay dark, and drag/wheel/pinch pan and zoom work. Closing the map persists exploration automatically.
11. Check the About panel, credits, audio toggle and the faith/camp panel. In the HUD resources row confirm the always-visible **Cover** chip updates as you build watchtowers/sentry posts in Camp.
12. Gather manna or wood and watch the resource flight arc to the camp stores; in Camp → Move structures, confirm moves snap to the half-tile grid, the dashed footprint shows blocking reasons, and Undo/Redo replay moves.
13. After publishing an updated build, reload the site once: the update banner should appear while the new worker waits, and clicking **Reload** swaps to the new shell.
14. On a phone (or DevTools device mode), export the journey from Pause → export: the share sheet should offer the save file where Web Share is available.
15. Narrow the viewport to phone width; verify vitals, compass, survival buttons and on-screen arrows remain reachable.

## Known limitations

- External DEM requests are blocked in this environment; the game is verified with the deterministic Wadi Rum provider. The Terrarium/SRTM adapter is built but needs a browser/CORS check.
- Browser preview automation in this environment timed out; the overhaul is verified by build + 26 Node tests and static reference checks, not a recorded browser session.
- Runtime GLB loading is still not wired; all world visuals are procedural.
- Balance has not been playtested across a full 40-year run.

- `tests/story-events.test.mjs` — 66 unique dates, paired English/Spanish keys,
  complete 3,360-day scheduler simulation, strict ordering, bounded effects,
  legacy migration, reload before/after decision, one-time water relief and
  classic-script integration. Browser playthrough remains a separate check.

The root repository's npm test now runs the real V5 test suite. Story-event acceptance evidence and limits are in [the implementation plan](../docs/patches/MANNA_STORY_EVENTS_IMPLEMENTATION_PLAN.md#browser-qa-record--21-december-2026).

### Accelerated full-campaign logic test

Run `npm run test:campaign` from the repository root for the favourable 40-year baseline, and `npm run test:campaign -- --mixed` for a deterministic mixed-decisions stress case. The harness executes the live clock, resource, tribe, weekly, court and story code without rendering; world movement and battle outcomes are controlled fixtures, not tactical AI or terrain verification. See the [campaign QA record](../docs/patches/MANNA_STORY_EVENTS_IMPLEMENTATION_PLAN.md#accelerated-campaign-qa--21-december-2026) for results and balance findings.


### Collection history

In Assign the Tribes → Projected Stores → Collection history, check the empty state before the first delivery. Begin the day, reopen the sheet and confirm the actual gross harvest is recorded once. Compare last seven days, this year by month and the whole journey by year; View exact values lists every period including days recorded. Reload the save and confirm totals do not change, and load an older save to verify that unrecorded data is not shown as zero. EN/ES controls must remain legible at phone widths. `node --test v7/tests/muster*.test.mjs` covers collection, persistence normalization, aggregation and history rendering.

### Leadership trade-offs and Judgement

The 13 practical story events have 34 non-dominated mixed choices and paired EN/ES benefit/cost explanations. Tests check their actual bounded effects and legacy choice restoration without replay. Eight authored civil topics preserve their scripturally correct verdicts while showing the practical camp consequences of each option; actual impact is settled once at adjournment, including after appeal, and legacy cases with no effects remain unchanged. Camp elder actions report actual clamped effects. The v7 regression suite passes 258 tests.

### Journey failure debrief

The ending checks actual damage from cold, nighttime exposure, food/water shortages, illness, exhaustion, raids, rebellion and discipline, records gross loss for seven game days, and gives relevant prevention advice. The weekly report identifies the condition that reached zero and its actual preceding score. The legacy-save report explicitly distinguishes final statistics from missing earlier damage history. Regression coverage is in journey-ending.test.mjs; production browser checks used English desktop and Spanish 390px mobile at 140% text with the GPU renderer substituted.

### Individual story explanations

All 147 current and 34 retired story choices have unique EN/ES consequence explanations; the flat and per-year catalogues match. Outcome and Chronicle display the selected explanation with recorded effects, clearly distinguishing simulated consequences from Scripture. Browser-tested Passover’s negative choice in English and Spanish at 390px/140% text, including -5 morale, 0 health and -3 faith. No numeric effect or historical save change.

### Resource relocation, defence and Sabbath

Dry water sources are valid reasons for relocation or prayer; exhausted timber permits optional relocation only with no reserve. Local stone is uncollected and never added by a move. Stone is consumed only by tower/post construction or repair; a new tower costs 6 wood and 6 stone, a sentry costs 4 wood and 2 stone. Placement is charged once, invalid positions are free, stored defences redeploy without cost, and coverage is recalculated. Bilingual browser fixture verified successful tower placement and 1 of 4 approaches newly covered. Confirmed daily Watch duties determine the voluntary attack pool per tribe; cancelling a Sabbath attack leaves morale unchanged, confirming reduces each eligible morale reading by up to 20 points. Defensive responses remain available.

### Military companies and Sabbath plague

Each campaign company contains 100 fighting men, with eligible capacities rounded down, while individual casualty totals and saved historic headcounts remain unchanged. Confirmed Watch crew allocations determine the offensive company pool; the emergency defense levy is separate. In a browser fixture, one Judah Watch crew supported 3 companies (300 of 373 eligible men) and the standing watch + stepper selected 2 companies (200 men). Declining a valid Sabbath construction left stock, health and sickness unchanged; confirming deducted six wood and six stone, added one tower and increased coverage while reducing tribal health from 80 to 68 and adding four sick citizens. Declining an attack likewise caused no penalty; Spanish confirmation launched 3 companies, reduced morale by 20 points, health by 12 and added four sick citizens. This is a gameplay representation rather than a claim that Scripture specifies those numeric sanctions.

## Playable raid alarms and camp defense

Regression tests cover empty versus stationed posts, upgrade charges and capacities, alarm clock freeze, late theft without duplicate save loss, approach positions, reserve limits, stock exposure, destroyed structures, and recovery of escaped rather than burned goods. A local integrated browser run (graphics substituted) confirmed a late alarm took six flocks and froze the clock at 22:00, zero Watch companies allowed no reserves, a real tactical defeat returned its exact losses and six destroyed tribal tents were removed from the camp and listed in the save; the clock remained unchanged through the result. The monthly council also opened with the clock stopped and Spanish mobile copy rendered. A separate real WebGL tactical fixture with staffed upgraded posts and committed defenders repelled both raider squads before contact with every store secured; the final screenshot was interrupted by a Mac display-link error, but the engine outcome was recorded. Full manual campaign and physical-device playtests remain open.

## Dialogue review audit

Run `npm run review:dialogues` to regenerate the offline examples reviewer using the current version and controlled mixed seed 123456. The generator enumerates the actual court generator signatures, maps story choices to both locale files, inventories literal text and captures sampled appearances from the campaign test. Run `npm run test:dialogues` to check coverage, correct answer IDs and timeline references. The sample contains 956 court appearances, 705 distinct signatures and 210 signatures encountered more than once. Optional/night encounters and citizen behaviour are not modelled by the accelerated fixture. Browser checks verified grouped filtering, revealing correct/incorrect feedback, timeline jumps, Spanish and no horizontal mobile overflow.

## Tribe dossier and muster layout (23 December 2026)

- The selected tribe alone is visible, with a localized heading and full Spanish treasury sentence. In Chrome with the world renderer substituted, switched Benjamin/Reuben, confirmed aid from the correct basket/treasury, cancelled without spending, saw exact receipts and confirmed representative recruitment. English switch and Spanish mobile confirmation passed. Unit tests cover capped effects, blessing gate and daily limit, recall, recruitment, cancellation and duplicate settlement.
- Camp needs uses a separate full-width status row. Projected Stores shows five duotone resource cards with labeled current/incoming/dusk values, distinct shortage and caution status, and unchanged forecast math. Verified actual rendered Spanish layout at 1440, 1024, 390 and 320 pixels including enlarged text; all resource icons visible, no card horizontal overflow, history toggle returns to forecast.
- Full v7 game regression: **262/262 passed**. Flat distribution rebuild passed. Physical-device GPU performance is not part of this UI fixture.

### Quick raid outcome readability

Verified actual Spanish tribute settlement in the built browser with the world renderer substituted: 2 flocks lost at the late alarm, 6 silver paid once, all 12 metrics displayed in four icon-based groups, clock remained paused until Return; next alarm restored normal briefing. At 1440px/390px/320px (140% text on narrowest), cards remained readable with no horizontal overflow. All 262 regression tests passed.

### Camp overview navigation

The tribe rail starts alongside the eight compact icon/condition cards immediately below the tabs. Browser fixture at 1440×1000 verified the two top edges align and Benjamin selection scrolls only the detail list (outer body stays at zero); at 390px and 320px/140% text, the native tribe selector selects the intended detail, no horizontal overflow, and EN/ES labels switch. All 262 tests and flat build passed.

### Consolidated muster and war/defence controls

- Desktop muster: exactly six role buttons, no duplicate selector row; column headers include the live planned output and allocated crew total. Selected role explanation and highlight persist after an actual crew adjustment, toggle by mouse or keyboard, and only one header is pressed. Mobile bulk assignment still works and shows yields with no sideways overflow. Projected attack host remains visible.
- Spanish war council: zero assigned companies disable Muster/Staff, inquiry and ready-host muster work, conditional rewards show three icon metrics, one Withdraw action remains. Desktop and 390/320px browser widths, including enlarged text, no overflow.
- Defend dock: six distinct SVG tools preserved on opening, dynamic label refresh and EN/ES change. Tower and sentry selection armed correctly with no resource debit before placement. Browser fixtures used a substituted world renderer; three responsive widths passed without horizontal overflow or page errors.
- Full game test suite: **263/263 passed**, flat production build succeeded.

### Raid alarm briefing icons

Built Chromium UI with the world renderer substituted: all five scouting headings, both action buttons, title and tribal muster retain duotone SVGs in English and Spanish. At 1440, 390 and 320px (140% text at 320px), no horizontal overflow or page errors. Late alarm highlights two flock losses and absent companies; tribute still costs six silver, pauses the clock through the result, and the next alarm restores the briefing. All 263 game tests passed; flat Pages build succeeded.

### Bilingual editorial QA (23 December 2026)

- Game regression suite: **265/265 passed**, including language switching from Spanish-first boot to revised English map copy and legacy judgement save compatibility.
- Text QA inventory: **12,431 stable entries**, all active locale and yearly event strings matched, 613 bilingual Scripture excerpt rows, no source scan failures. Browser file-open, search, filters, notes, marks, reload persistence, JSON export/import, desktop/390/320px layouts passed. Archive and source-only candidates are explicitly marked; inventory count is not a count of uniquely authored or fully verified passages.
- Scripture audit: zero failures; 613 paired law excerpts, 12 paired tribe verses, Exodus 13:21 in both languages, 66 event references per language, 134 unique legacy citation strings, 20 authored petition references, 41 lore articles. Citation bounds do not establish every legal interpretation. See [SCRIPTURE_QA.md](SCRIPTURE_QA.md).
- Dialogue review regenerated: 2,034 structured cards, all 1,914 legal variants, 5,835 raw source-copy entries and 5,958 timeline records.
- Flat Pages build succeeded; actual map article EN/ES shown in Chromium at 1440, 390, 320px (140% text at 320px) without sideways overflow or page errors; world renderer substituted. Full graphical/physical-phone and independent legal interpretation QA remain open.

### Final language consistency check (23 December 2026)

- **268/268 game tests passed.** All effective English keys have Spanish values with matching interpolation placeholders and no detected common encoding corruption. Expanded AST analysis checks literal, ternary and logical translation-call branches, not only direct string calls.
- Actual built game: Spanish-first court bench, rank/status, verdict and adjournment, English language reversal, then Spanish tribal plan copy and English reversal passed without JavaScript page errors using Chromium with a substituted world renderer. Names and IDs remain distinct; translations do not change the saved facts.
- Refreshed text QA inventory: **12,473** entries (active, authored, archived and source candidates), all active and annual catalogue entries matched; dialogue review refreshed with 1,914 legal variants. Flat Pages build succeeded. Scripture audit remains reproducible; subject-matter legal interpretation and physical-device playthrough are separate checks.

### Hebrew language preview

Verified local build and full Node suite: 275 tests passed. Hebrew tests cover registry direction, English-key/placeholder coverage, startup and reversible English/Spanish/Hebrew switching, all 40 yearly files, court localization and Hebrew reference fields for all 613 register readings. Browser checks in isolated Chromium used the built game with the world renderer substituted; Hebrew startup, font, Settings switching, assignment panels at 1440/390/320px, a live court verdict and English reversal passed. The Hebrew QA inventory contains 12,482 source records, including 7,936 recorded Hebrew values and 613 Hebrew Scripture readings. Source-only candidates and archive entries remain visibly distinct from active gameplay translations. Physical mobile, native Hebrew voice output and native-speaker editorial verification remain outstanding.

### Arabic language preview

281 Node game tests passed, including Arabic RTL startup, locale switching, key/placeholder coverage, 40 yearly catalogues and 613 Arabic Bible readings/references. The local Pages build passed. Built Chromium UI with the world renderer substituted: Arabic startup and offline font, Settings language switching, muster at 1440/390/320px, live court verdict and English reversal passed. Arabic QA file:// review passed search/filter, review flags, JSON export/import and persistence at desktop and 390/320px without horizontal overflow or page errors. The generated QA inventory contains 12,485 source rows and 7,936 recorded Arabic values, including 613 excerpt fields. Physical mobile, actual Arabic voice and native editorial approval remain outstanding.

- Automatic camp regression tests cover simulation pause/resume, guarded manual civic placement, population/flock targets, preservation of paid legacy buildings, and communal stock conservation.

- Defense draft regression checks cover moving, invalid tiles, cancelling, stored levels, Sabbath confirmation and actual input routing.

- Gathering tests verify positive collection of every assigned resource, finite depletion, same-day idempotence, pending next-day changes and visible zero reasons.

- Remote placement tests cover far and invalid tiles, no-cost immediate repositioning, level-dependent alarm distance, and save/share coordinate round trips.

### Full journey chart

The route reference displays all 42 atlas locations for both hypotheses and keeps the eight campaign landmark counter separate. The illustrated atlas regression tests verify all unique pins, actual visit status and unchanged campaign state. Isolated Chromium at 1440×1000 and 390×844 verified the compiled map, pin/row hover and tooltip, selecting Moab, zoom, drag, fit reset, switching route, bottom-left legend overlay and no mobile horizontal overflow or page errors. The WebGL world renderer was substituted; the 2D map was rendered normally.

### Battle deployment readability

Real WebGL Chromium on a sampled coastal battlefield verified all six attack roster previews have transparent corner pixels and non-black model colours. Gold entry cells, green hover and invalid selection were verified through real pointer input; only a valid slot consumed points and the occupied tile ceased to be available. The guide remained visible with orders hidden and fit a 390×844 viewport.

### Natural Earth journey geography

Embedded 41 region-clipped land polygons, three lake polygons and five Nile/Jordan river lines. The source is the public-domain Natural Earth 1:50m physical-vector dataset; modern reservoirs and borders are not included. Verified the local compiled map in desktop and mobile Chromium with all 42 pins, route switching, hover, zoom, pan, reset and no horizontal overflow. Both geographical hypotheses still use the existing atlas coordinates.

### Terrain-safe camp and progressive route (23 December 2026)

298 Node tests passed, including full-footprint shoreline/cliff rejection and procedural hearth/fold generation. Built-game Chromium verified the generated initial camp and a Red Sea Shore migration: 61 and 120 base tent pitches, respectively, seven fixed props per site and 13/19 ground hearth meshes, with no unsafe placement in the inspected data. A migrated hearth matched its actual light/ember anchor. The world WebGL renderer was substituted; the generated terrain, mesh positions and map canvas were real. Route disclosure was checked on days 1, 4, 15, 113, 3277 and 3360 (3, 6, 12, 15, 33 and 42 pins/list entries), then reset to day 1 with no stale Moab selection. Desktop and mobile screenshots, no horizontal overflow or page errors.

- Regression: Day 1 must show four historical stations, all selectable with Scripture details, and no future wilderness markers. Confirm the prologue does not alter visited IDs, score, or story decisions.

- Auto assignment regression checks include capacity, Levi eligibility, food/water shortfalls, sixth-day reserve, exhausted sources, pre-manna restriction, next-day/Sabbath transition, undo and no duplicate collection.

- Verify Day 1–3 forage ceiling 2, Day 4–7 ceiling 1, no manna before the event, auto assign, idempotent receipt, and transition to normal manna/Sabbath rules. Initial ration 12 plus ten potential foraged rations covers seven three-ration days with one spare before other events or losses.

- Verify singular/plural clan labels, no redundant headcount in defense inspector or attack muster, and unchanged underlying capacities and casualty accounting.

- Check 3/6/9/12/15 crews yield 1/2/3/4/5 rations initially and 5/10/15/20 yield 1/2/3/4 from Day 4. Explicit crew transfers increase food but reduce another role, never increasing total capacity.

- Verify first free sentry, blocked second without confirmed Watch, increased allowance with two eligible crews, stored post counting, old over-limit saves and global twelve-defense bound.

- Verify absent, partially affordable and fully affordable upgrades, as well as exact missing materials and no charges on blocked upgrades.

- Regression: zero Watch duty blocks even the first sentry; one confirmed crew allows exactly one, and reduced duty deactivates excess previously placed sentries without deleting them.

- Seeded 480-week schedule checks quiet weeks, one/two-raid majority, occasional three-raid weeks and at most one scheduled raid per night. Check grew camp bounds, 1–4 crew requirement, partial staffing, and post reinforcement budgets.

- Check mobile Add and Controls tabs, Overview, fold/unfold, touch cancel for armed tools, preview confirmation, selected-defense actions, navigation/camera clearance, and shared survival/collection toggle; include EN/ES/HE/AR at 390/320px and enlarged text.

- Verify a confirmed voluntary move discards loose camp/tribal wood and stone, transfers packed defenses without a new charge, and blocks a full collection day across saves. Cancel and unavailable sites leave stores/location unchanged. Sixth-day gathering preserves the second ration after one evening meal; ordinary provisions remain durable. Verify current stores versus gross daily collection in all four languages.

### 24 December 2026 — recurring appointed times

- Added five focused tests for 40-year slots, chronological gate, plan and rest/meal outcomes, overlapping-date idempotence, reload normalisation and four locale catalogues. Full suite passed 335/335.
- Controlled favourable and mixed simulations both won on day 3360, with all 66 story events, 478 court sessions and no ordinary food/water shortage days (131 travel-related days). These are simulated campaign checks, not manual gameplay.
- Checked actual built game layout with substituted WebGL renderer in isolated Chromium: Passover/Unleavened Bread, Atonement and Tabernacles across EN/ES/HE/AR at 320, 390 and 1280 px; no horizontal overflow or page errors. Physical mobile testing remains outstanding.
- Text QA regenerated (12,994 entries), four language entry / local Pages build and offline inventory checked. Biblical source links and compressed gameplay rules documented in ANNUAL_OBSERVANCES.md.

### 24 December 2026 — final 0.8 local candidate

See [release report](../docs/MANNA_0_8_RELEASE_REPORT.md) for completed regression, real-renderer opening and service-worker upgrade evidence, exact counts and outstanding manual/native review.

### v9 mobile collision regression

346 automated game tests passed. See [MOBILE_JOURNEY.md](MOBILE_JOURNEY.md) for the 624+384 browser-layout matrix, test commands, and physical-device limitations.

### v9 audio mix and availability

351 game tests passed; 40 additional Audio settings browser layouts passed in four languages with fake media (no audible output). Existing 1,008 field/panel layout checks still pass. Audio rights inventory and original-music/physical-device limitations: [AUDIO_POLISH.md](AUDIO_POLISH.md).

### v9 accessibility and logo consistency

353 game tests; 56 access settings, 91 brand/landing, 40 audio, 624 field and 384 panel cases passed. Real desktop WebGL opening progression and all five built landing video players passed. See [ACCESSIBILITY.md](ACCESSIBILITY.md). Physical assistive technology/device testing remains outstanding.

### v9 performance and campaign verification

356 game tests passed. See [PERFORMANCE_PLAYTEST.md](PERFORMANCE_PLAYTEST.md) for exact simulated progression vs actual UI coverage, M1 measurements, recovery/offline checks and remaining physical-device/manual campaign limits.
