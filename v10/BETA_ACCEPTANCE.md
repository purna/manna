# MANNA 1.0.0-beta.1 — acceptance checklist

Opened 24 December 2026. This is a private development candidate, not a public release. The stable root build remains 0.9.0 (v9). Record new evidence in the table below or in playtest/reports; inherited v9 results are context only.

## Release gates

| Gate | Required evidence | Status |
|---|---|---|
| B01 Baseline | Same gameplay content, versioned builds, full regression, no stable-file changes | Passed local baseline |
| B02 Continuous campaign | One hands-on 40-year campaign with real decisions, visits, meals, raids and each of six named battles; dated save checkpoints and epilogue | Open |
| B03 Balance | Favourable, mixed, severe and neglect fixtures; manual fair-loss, camp growth, economy, recovery and battle results; do not count fixture outcomes as manual victories | Controlled fixtures passed; manual open |
| B04 Devices and accessibility | Actual iPhone Safari, Android Chrome and desktop, portrait/landscape; real touch, scrolling, keyboard and assistive tech; no clipped controls at enlarged text | Open |
| B05 Stability | 20–30 minute active gameplay soak on representative hardware; frame-rate samples, memory/thermal observations, no crashes or growing leaks | Open |
| B06 Saves and offline | 0.9→beta update, backup recovery, cancel/reset, import/export, four cold offline language entries, unrelated caches preserved | Update/recovery/offline passed; manual import/export and reset open |
| B07 Content and language | Independent biblical/timeline/legal review, native-speaker Spanish, Hebrew, Arabic editorial acceptance, accurate labels and references | Open |
| B08 Original soundtrack | 11 original Sound cues installed, provenance and levels documented; owner approved title theme. Manual listening/device QA remains | Implemented; listening QA open |
| B09 Packaging and launch | Web/PWA, Chrome and Facebook local verification; actual platform validation where applicable, final screenshot/trailer/press material, opt-in feedback | Local package checks passed; platform/launch open |
| B10 Approval | Owner accepts evidence and explicitly directs promotion/publication | Not approved |

## Manual session sequence

Use a separate test browser profile and a local origin, not the owner's active game. Export the current campaign before importing anything. Start with a clean journey and use accelerated timing only when not exercising the relevant real interaction. Keep the same save throughout the continuous run; checkpoint fixtures are supplemental diagnostic coverage only.

1. Opening and Year 1: confirm instructions, supplies, tap-to-move, gather/dusk, Sabbath, auto-assign/undo, building and relocation, story choices, raid defense and inspection. Verify court unlock after Jethro and the first real case.
2. Continue through Sinai, tablets, sanctuary, priesthood and census. Inspect observance scheduling, yearly cycle, Chronicle, tribe management and source passages.
3. Continue through the wilderness, reviewing leadership consequences, camp growth, all station requirements and supplies after moves. Observe named encounter gates; play the six named encounters when available, including replay and returning to camp. Note any loss or survival imbalance.
4. Reach Year 40, finish the story sequence and inspect the epilogue. Verify save/reload continuity and final outcomes.
5. On physical phones, repeat opening, first assignment, field movement, HUD collapse, court, journey map, report, settings and placement with 100/140% text where supported. Test scrolling with fingers, not the desktop wheel. Test offline cold-launch and service-worker update with explicit consent.
6. During active play, capture performance observations at regular intervals and record any freeze, unexpected reload, overheating or memory increase.

For each session record: build/version, device/browser/OS, language, viewport, input type, text size, save/date, steps, expected/observed behavior, severity, and reproduction screenshot or log. Never include personal save data in public reports.

## Severity and promotion

- Blocking: lost/corrupted progress, campaign cannot advance, startup/updates fail, inaccessible critical controls, severe performance failure.
- Major: materially incorrect progression or balance, incorrect source attribution, substantial mobile/accounting/interaction issue.
- Minor: cosmetic/layout polish without blocked gameplay.

Resolve blocking and major issues before promotion; explicitly record accepted minor limitations. Rebuild beta packages after fixes. Leave the root selector on v9 until owner approval. Do not deploy or upload package artifacts externally.

## Evidence

24 December 2026, 1.0.0-beta.1:
- [Regression](playtest/reports/beta.1/regression.txt): 362/362 tests passed.
- [Packages](playtest/reports/beta.1/packages.txt): flat beta Pages build, all four locale routes and cache entries; Chrome MV3 metadata and packaged assets; Facebook ZIP (627 files, 23.7 MB) and 4/4 package/adapter tests. No actual platform submission. Stable v9 root and v9 preview entry plus Chrome preview checks also passed.
- [Campaigns](playtest/reports/beta.1/campaigns.txt): favourable and mixed seed 4102 both won at day 3360, all 66 story decisions, eight controlled station visits and six named encounter opportunities; no ordinary short days. Mixed fixture had 69 controlled losses. Severe raids ended day 14, neglect day 10 as expected. Outcomes were controlled, not a continuous manual campaign or battle-balance certification.
- [Upgrade and offline](playtest/reports/beta.1/upgrade-offline.txt): actual isolated v9→beta service-worker update; day 101, wood 17, stone 9, water 42 and saved accessibility preference preserved; unrelated cache retained and old game cache removed. Corruption fallback recovered backup; all four cold offline languages loaded law and Year 40 catalogue; zero page errors. Renderer replaced for this UI-only check.
- [Mobile Journey](playtest/reports/beta.1/mobile-journey.txt): four languages, three emulated viewport sizes, actual tap route, pan/pinch and controller checks passed with zero page errors. Physical phones remain untested.
- Root selector remains v9, root metadata 0.9.0. The beta installs/launches from a version-local preview; no deployment.
- Existing CSS minifier warning for malformed legacy Court container query and large main bundle warning are carried into the beta backlog. Classic script copy warnings are expected for the build's non-module assets.

Inherited v9 results in FINAL_0_9_QA.md are not beta passes. 

## Beta map and stability follow-up (24 December)

- Streamlined map: a single five-region row (icon-only on mobile with selected caption), visible uncluttered chart, individually expandable legend and location lists, selected encounter essentials and collapsible background/reward details. Short labels are localized; exact army, council, lore and campaign rules remain unchanged.
- [Map checks](playtest/reports/beta.1/compact-map.txt): 56 responsive combinations in four languages at 100/140% text; select markers/list items, disclosure, counsel, reading and route options. Synthetic practice-map pins; no campaign mutations. [Lore checks](playtest/reports/beta.1/map-lore.txt): 168 responsive articles and 28 inline passages; no page errors. [Regression](playtest/reports/beta.1/map-regression.txt): 362/362. [Local packages](playtest/reports/beta.1/map-packages.txt) verified.
- A 20-minute automated active gameplay soak was launched in a disposable Chrome profile using real Apple M1 Metal WebGL and the beta build. [Retry report](playtest/reports/beta.1/active-soak.json). The first run and temporary one-shot retry both closed the browser early (approximately 28 and 13 seconds after the game began); neither obtained a sustained active gameplay sample. They did reach the actual opening choice and first assignment in fresh saves. [First attempt](playtest/reports/beta.1/active-soak-attempt1.json). Cause not verified; not evidence of a game crash or a passing soak. No physical Android was attached; Xcode listed only simulators. Normal hands-on testing can record actual performance using `game.html?lang=en&playtest=1`, then Pause → Download playtest report.
- [Private physical-device and manual playtest instructions](playtest/README.md) updated for beta. Real devices and continuous manual play remain open.

- [Manual report export smoke](playtest/reports/beta.1/manual-report-export.txt): actual M1 WebGL opening, first story, crew assignment, Pause report download; default game remains unchanged. Two samples covering 9.5 seconds elapsed and six seconds of active play; no page errors. This validates the recorder, not a long-duration pass.

## Rendering and War Council follow-up (24 December)
- [Before](playtest/reports/beta.1/rebuild-before.json): live Apple M1 Metal WebGL geometry allocations climbed 346 → 663 → 990 → 1,326 → 1,662 in four repeat rebuilds. [After](playtest/reports/beta.1/rebuild-after.json): 374 → 402 → 417 → 426 → 426 → 426 → 426; textures plateaued at 44, no context loss or page errors. The difference is GPU resource count, not bytes of memory, and is a short synthetic stationary scene; not proof of long-duration stability. Procedural groups now free only their own resources, not shared primitives/materials or cached glTF templates. Detached nested fire/smoke registries are pruned; decor fire meshes remain attached; four smoke actors persist across rebuilds.
- Single r128 Three.js runtime; local MIT-licensed classic loader replaces the duplicate bundled library. Previously generated module 545,995 bytes; new module 2,088 + classic loader 97,711 bytes = 99,799 bytes (81.7% smaller uncompressed specific script payload). The [actual model check](playtest/reports/beta.1/rebuild-model-check.txt) verified a shelter decoded into the same THREE namespace, with procedural fallback hidden only after successful load.
- Corrected invalid legacy Court container query. [Chromium/WebKit docket](playtest/reports/beta.1/court-docket.txt): four columns at 300px, eight at 600px. Build no longer emitted the CSS syntax or large module warning.
- [365/365 game tests](playtest/reports/beta.1/resource-regression.txt), all local package checks. The alternate real Metal bundled-Chromium [active play retest](playtest/reports/beta.1/active-soak-after-resource-fix.json) recorded 60 elapsed seconds, 50 active seconds, opening decisions through Day 2, no errors or context loss in the saved samples. The process later no longer existed and the report lacked a terminal result. The scheduled 20-minute check was closed after this finding; a sustained pass remains open.
- Attack now opens a dedicated War Council with only wilderness chart, target chooser, short assigned/needed meter, advice and side-by-side deployment choices. The historical region tabs live exclusively in the normal Map atlas. Reward, contextual narrative and Read more remain available in the optional details. [56 responsive War Council checks](playtest/reports/beta.1/attack-picker.txt) and [168 atlas readings / 28 passage opens](playtest/reports/beta.1/attack-picker-lore.txt) passed four locales at 100% and 140% text scale. No changes to deployment rules or the stable v9 distribution.
- A temporary loopback-only preview was provided at http://127.0.0.1:5512/index.html?lang=en on the tester's Mac for one hour; no public publish. After it expires, use the root `npm run preview:beta` command.

### 25 December 2026 media evidence
11 original tracks and four localized scored trailer pairs installed in v10. All 367 game tests, Pages/Chrome/Facebook package checks, 12 responsive press layouts, native video media decoding and isolated browser music selection passed. Release still requires physical mobile and sustained/manual campaign testing; source rights review for legacy effects remains.
