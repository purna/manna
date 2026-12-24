# MANNA 0.9 performance and campaign playtesting

24 December 2026, local v9 only. V9 is the active local distribution; v8 is retained for rollback. The soundtrack is unchanged and deferred.

## Performance changes

- High-performance mode selects a coarse rendering mesh derived from identical vertex positions, normals, colours and mapped textures, with every original seam vertex still connected. The dense meshes remain the sole raycast targets. No terrain heights, collision, water/cliff placement, camp simulation, pathfinding or scene objects are removed. Full-quality mode uses original rendering triangles. Both index geometries are disposed on stream rebuild; material and vertices remain shared.
- Low mode skips the expensive world-space procedural fragment noise; shared repeating sand detail and baked slopes/colour remain. Full-mode detail remains unchanged.
- Frozen modal backdrops redraw at most 5 Hz, plus transitions and pending rebuilds. Hidden tabs skip rendering; open field and defense dock remain responsive. FPS sampling uses real elapsed frame time (the capped simulation delta is still used for gameplay). Paused/background time no longer biases the Auto governor.
- Auto engages after two samples below 24 fps, only restores full quality after ten consecutive samples at 45+ fps. This avoids quality oscillation without blocking manual overrides.

## Measured evidence

**Real Apple M1 Metal (headless Chrome)**, six-second stationary render-only windows, not full gameplay frame rate and not physical mobile hardware. Hardware and draw samples are in [reports](playtest/reports/).

| CSS viewport | Full | High performance | Submitted triangles (low) |
|---|---:|---:|---:|
| 1280×900 | 42.7 fps | 58.4 fps | 855,430 |
| 390×844 (phone-sized, Mac) | 49.8 fps | 58.3 fps | 458,514 |
| 844×390 (landscape, Mac) | not completed | 58.2 fps | 901,622 |

The multi-case hardware browser closed during the fourth case for unknown reasons; fresh isolated low-mode runs at both phone sizes completed without lost WebGL context. Long/session-stability acceptance remains open. Initial software baseline was noisy (optional final screenshot timed out after all six measurement rows). Compare repeatable submitted triangles rather than promising FPS from software timing: low detail before vs after desktop 1,714,166 → 841,784 (51% fewer), phone-sized 1,317,312 → 458,468 (65% fewer), landscape 1,760,424 → 901,536 (49% fewer). Model-loading state differed slightly between samples. Four distinct screen raycasts per viewport matched exactly in both modes.

The M1 measured render-only target is near 60 FPS in high-performance mode. Representative iPhone/Android and Windows machines, full 20–30m run, memory pressure/thermal behaviour and frame stability under actual movement, crowded camps and battles are still required. No physical-phone claims.

## Campaign progression

Six controlled scenarios in the actual game modules (renderer, movement, raid outcomes and landmark visits use fixtures). Four favourable/mixed runs won on day **3360**, all **66** story events & **478** court sessions / **956** petitions, all eight landmark visits and six named encounter unlocks. The favourable run recorded 691 controlled raid transitions, no ordinary shortages; each mixed run recorded 69 losses and recovered. Severe repeated losses failed on day 14, neglected stores failed on day 10, as intended. These are simulated outcomes, not manually played victories.

Actual built browser UI with substituted field renderer advanced dates to each authored narrative event; selected, confirmed and acknowledged all **66** story events including final epilogue, opened and inquired at all **six** named war councils on their dates, and reached the final ending screen. Late court completed two real petitions and adjourned; Passover, Day of Atonement and Tabernacles showed their assignment cards; move-camp confirmation and cancel; damaged save recovered with day 101 and 17 wood / 9 stone / 42 water. This is date-jump UI coverage, not continuous manual travel.

A separate real tactical engine fixture completed a practice encounter (8-second in-game battle, 44 recorded frames). Mobile result and replay controls stayed circular; play/pause, seek, zoom, restart, return and single identical settlement callback verified. This is a practice encounter fixture, not manual completion of six named battles.

The v8→v9 local worker update was accepted in an isolated profile; old MANNA cache removed, unrelated Holy Week test cache retained, saved resources and day preserved; recovered damaged primary from previous backup and rejected invalid input. Cold offline entry in all four languages loaded final-year narrative and law files without page errors. No actual user save was read or changed.

[Private playtest pack](playtest/README.md): bilingual testing script, four **synthetic** checkpoint saves, anonymous local-feedback form, exact campaign and performance evidence. Import only in a separate browser profile/origin. No participants recruited. Manual full continuous playthrough, all six tactical engagements personally played, all route traversal, physical devices and assistive-tech reviews remain required; do not mark full release acceptance yet.

## Reproduction

```sh
(cd v9 && ../node_modules/.bin/vite build && npm test)
node v9/tests/campaign-fast-forward.cjs
node v9/tests/campaign-fast-forward.cjs --mixed --seed=4102
PLAYWRIGHT_PATH=/Users/nigelmorris/node_modules/playwright node v9/tests/campaign-checkpoints-browser.cjs
PLAYWRIGHT_PATH=/Users/nigelmorris/node_modules/playwright node v9/tests/upgrade-offline-browser.cjs
PLAYWRIGHT_PATH=/Users/nigelmorris/node_modules/playwright PERF_BACKEND=metal PERF_VIEW=phone-sized PERF_ONLY_LOW=1 node v9/tests/performance-browser.cjs
```

Final regression after the performance build: 356 unit/game tests, 624 mobile field layouts, 384 mobile panel layouts, 56 accessibility layouts, Journey tap/gesture/controller tests in four locales, and real tactical practice replay all passed.

## Final candidate regression (24 December)

All six named encounters completed separate real tactical-engine UI result/replay/settlement checks. Corrected the unsupported large-outpost roster placeholder and crowded encounter-spawn fallback; transparent pre-rendered unit portraits avoid synchronous GPU readback. 359/359 game tests passed. This is limited deployment fixture coverage, not an uninterrupted manual campaign or a balance guarantee. See [final report](FINAL_0_9_QA.md). The first 20-minute Metal render-only soak ended when the browser closed before the first sample; the independent retry also closed after approximately 27 seconds, before the first sample. Both attempts were inconclusive; long-duration acceptance remains open.
