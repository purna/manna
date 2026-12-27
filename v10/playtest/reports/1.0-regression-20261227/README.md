# 27 December MANNA 1.0 regression

This is evidence for the 1.0 build **before the 42-stop campaign expansion**. The following are automated, isolated profiles; they are not manual physical-phone or human full campaign playthroughs.

- 12 seeded controlled campaign simulations passed: four favourable and four mixed completed Day 3360 / Year 40, each acknowledging all 66 story events. Two severe-raid scenarios ended at Day 14; two neglected-store scenarios at Day 10 as expected. Movement and tactical outcomes in these accelerated simulations are fixtures.
- Desktop active play: four minutes with real Apple M1 ANGLE Metal, 154 seconds of actual playing, 39 UI actions, eight samples, no JS/WebGL/context-loss errors or crash. Reached Day 2. This was a bounded headless automated session; interactive FPS/device performance still needs human acceptance.
- Pre-expansion 370 unit/integration tests passed. Focused 59 combat and 12 Hebrew/Arabic catalogue tests passed. Real Amalek victory settled exactly once; a separate actual raid produced defeat with two tents destroyed, 20% goods saved, matching replay/receipt. Chrome terminated on the subsequent receipt reload, so not every named scenario or reload was reverified in this session.
- Corrected raid receipts displaying zero souls lost; now display persisted losses and actual nonzero damage. Removed only confirmed unused helpers and four unused distribution plugin copies, retaining save compatibility and old releases.
- Camp growth regression: actual controlled healthy camp pitch counts 120 (year 1), 139 (year 10), 163 (year 20), 225 (year 40), on flat and constrained coastal terrain. Nine placement/raid timing tests passed.
- New camp repair tests verify exact world identity, no default rebuilding, saved queue, actual Camp-clan work and one-time costs, Sabbath/travel restriction, streaming and relocation. Targeted suite 24/24 passed.
- The expanded 42-stop route and corresponding scenes require fresh build, progression and browser validation. These older simulation outcomes cannot be interpreted as testing the new route.

## Expanded route and camp integration

- Canonical 42 independent terrain source scenes, manifest and 67,200 real WFC geometry samples validated with dry camp centers; preserved the existing Sinai authoring. Loaded Rameses, Pi-hahirot, Sinai and Moab in the actual 3D Location Tool and exported Oboth successfully.
- Two new controlled Year 40 campaigns completed all 42 canonical visits in order plus supplemental shore and all 66 narrative events.
- Actual real-WebGL 138×138 defense survey preserved remote tower identity and terrain, then reset the offensive battlefield to 28×28; no GL errors.
- Browser integration: all four opening terrain previews acknowledged individually; correct shore and Marah anchors; no automatic visit credit. Destroyed tent survived actual save import, all four languages display repair status, zero clans meant zero repair, confirmed Camp clan restored the tent and deducted materials once.
- Rebuilt web distribution and itch.io browser archive (683 files, 56.1 MB extracted, 35.8 MB compressed). Sandbox-frame smoke passed across all four language options (WebGL initialized, animation loop held). No itch.io upload was performed.

- Final combined regression rerun: **389/389 passed**, no failures. Targeted browser checks and build entry validation also passed.
