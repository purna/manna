# MANNA 0.9.0 — Local release candidate QA
24 December 2026. Local implementation and private package verification; not public release acceptance.

## Candidate status
- The owner requested local promotion on 24 December: v9 (0.9.0) is now the default root distribution. V8 source is intact. No commit, remote push or deployment.
- Original soundtrack explicitly deferred; no soundtrack was created or replaced. Existing audio remains subject to clearance before public distribution.
- See [performance and campaign evidence](PERFORMANCE_PLAYTEST.md), [brand identity](BRAND_IDENTITY.md) and [private playtest reports](playtest/reports/).

## Final regression pass
- 359/359 game tests passed.
- Previous browser QA: 1,008 responsive layout combinations, 56 accessibility checks, 91 brand checks, 40 audio checks, touch/navigation and offline-upgrade checks. Browser emulation is not physical hardware.
- Corrected large outpost roster initialization (unsupported placeholder) and a named encounter placement failure in crowded late-game fields. Safe terrain and spacing constraints remain enforced. Added regression tests.
- Replaced synchronous GPU readback on roster menus with ten transparent images rendered from the existing unit models. Asset and roster checks passed.

## Campaign and narrative
Six controlled scenario simulations: four reached day 3360, two intentional failure scenarios ended early. All 66 story events, eight landmark visits and six named encounters unlocked in successful runs. Isolated browser date-jump checkpoints exercised all 66 story decisions/acknowledgments, late court, appointed times, migration cancellation, damaged-save recovery and the epilogue.

All six named encounters separately exercised the real game UI and tactical engine, including council, muster, validated deployment, result, replay and exactly one settlement; no browser page errors. The limited fixture completed Amalek as a victory and Hormah I, Arad, Sihon, Og and Midian as defeats. These are automated result-path checks, **not** six manual victories or a continuous manual campaign, and do not certify battle balance. See [named encounter report](playtest/reports/named-encounters-final.json).

## Private packages
Run from repository root: `npm run build:v9:preview` and `npm run test:v9:preview`.
- `v9/release-preview/dist/`: flat Pages site, four locales, PWA entry points, brand, landing and trailers.
- `v9/release-preview/chrome/dist/`: 0.9.0 MV3 unpacked package; clean browser profile opened the game, loaded the Spanish locale and local Torah data, with no external requests or page/console errors.
- `v9/release-preview/facebook/dist/manna-facebook-0.9.0.zip`: 615 files, about 22 MB; ZIP validation and all four package/adapter checks passed. Browser SDK mock initialized and started Spanish game; actual Meta sandbox/review still pending.
- See [package validation](playtest/reports/packages-final.txt), [Chrome verification](playtest/reports/chrome-preview-final.txt), [Facebook verification](playtest/reports/facebook-preview-final.txt). Preview outputs are generated, ignored dist folders; rebuilding them does not change the active release selector.

## Performance and remaining release gates
Short Apple M1 Metal render-only measurements confirmed high-performance mode near 58 FPS on tested viewports. The 20-minute capped render-only soak initially stopped when its isolated browser closed before the first sample; this is not a passing soak. A single independent retry also lost its isolated browser after approximately 27 seconds, before the first sample. Both attempts stopped at approximately the same elapsed time. Cause unverified; neither is evidence of a MANNA rendering failure or a successful soak. See [attempt 1](playtest/reports/metal-soak-attempt1.json) and [retry](playtest/reports/metal-soak-final.json). Run the bounded test locally in a persistent browser environment to pursue this acceptance gate.
- Physical iOS/Android and Windows testing, real assistive technology and participant accessibility checks, 20–30 minute actual gameplay/thermal/memory validation.
- One uninterrupted manual campaign with actual hands-on key events, battle balance and recorded results, preferably with independent reviewers and native-language editorial checks.
- Original/cleared soundtrack, actual Meta SDK validation if shipping that package, final capture and public release acceptance.

## Local distribution promotion

Root package and selector now target v9; fixed two inherited terrain test fixtures that incorrectly depended on v8. Fresh root regression 359/359, `npm run build:pages` and `node scripts/test-pages-entry.mjs` passed. Root `dist/game.html` declares software version 0.9.0; all four language routes and precache entries validated.

## Raid feedback follow-up (24 December)

Scheduled raid council now places defender selection first. Tactical replay and a separate actual campaign receipt distinguish losses, recoverable supplies, expenditure, casualties and actual damaged/destroyed sites. Report persists across reload until acknowledged; Defend → Overview opens the latest report and Inspect camp damage highlights recorded locations without advancing time. Smoke tests exercised standing-watch and muster paths, replay and one settlement, save reload and inspection on desktop and 390px viewport. In one phone-sized fixture two actual tents were destroyed; both exact locations were recorded and the supply debits matched the tactical preview. 359 unit tests passed; this is automated browser fixture coverage, not a physical-device playthrough.
