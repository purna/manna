# MANNA 0.8.0 — Local release candidate

**Date:** 24 December 2026. **Version:** v8 / 0.8.0. **Implementation status:** complete locally. **Public release:** not pushed or deployed. v7 remains the unchanged rollback source. This report distinguishes automated and browser-assisted testing from independent editorial sign-off and a manual 40-year playthrough.

## Implemented
- The complete 40-year chronological story (66 events, 75 sourced passage spans), 23 leadership dilemmas and 54 practical choices, actual camp visits for the 42 Numbers 33 stations, nine supplemental canonical camps, separate historical prologue and two illustrative route hypotheses.
- Ten recurring appointed times, including monthly New Moon and teaching-only land-dependent or conditional rites. See [calendar](../v8/ANNUAL_OBSERVANCES.md).
- Meaningful crew, resource and relocation trade-offs, daily dusk store balances, Sabbath preparation, finite watch staffing, guard capacities, camp growth, defense planning/upgrade/repair and replay integrity.
- Four languages, more readable biblical/source explanations, 613 law-register study notices and 58 exact draft related-passage context associations. No claim that all 613 historical legal applications were independently verified.
- Touch-accessible pace (1/2/4/8×) in Settings → Controls, safe simulation substeps and return to normal for critical wellbeing or camp ration shortages. Fixed the pre-manna provisions HUD and Hebrew/Arabic food feedback.

## Verification
| Check | Result |
|---|---|
| Game regression | 341 tests, pass |
| Terrain editor regression | 19 tests, pass |
| Favourable plus three mixed seeds | All reached Year 40/day 3360; 66 stories, no ordinary shortages; 131 travel-related shortages per tested run |
| Severe raids / neglect | Failed as designed, days 14 and 10 respectively |
| Dialogue QA | 2,034 structured cards; 1,914 distinct legal variants |
| Source review ledger | 2,739 source items, including 10 recurring observances; independent review statuses remain honest |
| Scripture audit | All 613 EN/ES reading excerpts matched; 75 story spans valid; 134 legacy and 20 authored citation bounds verified; the later Solomon reference is separate |
| Browser-assisted gameplay | Real WebGL desktop opening rendered on isolated Chromium (SwiftShader), real story choice/confirmation, auto-assign, day-one crew delivery and pace selector; >1M rendered triangles, no page errors. This is not a full manual campaign. |
| Defence UI | Guard-based upgrade, capacity, camp growth; 320px all four locales including 140% text, controls and placement verified with substituted world renderer. |
| Battle replay | Actual tactical simulation, pause/scrub/zoom/return; result settled once, unchanged. |
| Camp ending, appointed times, court | Failure explanation, mobile text layout, Passover/Atonement/Sukkot and linked law context at 320/390/1280px; real court correct answer retained across all four languages. |
| Save/PWA | Real v7 worker to v8 worker update, retained synthetic older save (day 101, wood 17, stone 9, water 42), corrupted primary fell back to backup, rejected malformed input, preserved unrelated cache, cold offline direct launch in EN/ES/HE/AR including Year 40 catalogue. World renderer substituted for this isolated test. |
| Distribution | Pages, Chrome unpacked and Facebook local packages built; four Facebook adapter tests pass. Real Meta upload/review and public deployment not performed. |

## Reproduce
`npm test`; `npm run test:viewer`; `npm run test:campaign` with favourable/default, `-- --mixed`, `-- --mixed --seed=4102`, `-- --mixed --seed=6209`, `-- --severe`, `-- --neglect`; `npm run review:ledger && npm run test:dialogues`; `npm run review:text && npm run test:text`; `npm run build:pages && node scripts/test-pages-entry.mjs`. Browser upgrade: `PLAYWRIGHT_PATH=/path/to/playwright node scripts/test-v8-release-browser.cjs` (isolated HTTP server, v7/dist and dist required; no user's saved browser data touched). Scripture: see [SCRIPTURE_QA](../v8/SCRIPTURE_QA.md).

## Explicit remaining acceptance before public beta
The local engineering milestone is closed; do not label the build fully independently validated. Native-language review (especially Hebrew/Arabic), independent subject-matter review of the ledger (including 555 law entries without individual applicability assessment and 58 draft related context pointers), real iOS/Android touch/performance testing, and a complete human-driven campaign including the six named battles remain outstanding. These are acceptance/release-polish checks with explicit owners, not evidence of hidden completed work. No automatic publishing; the owner decides release timing and whether to proceed to 0.9. Avoid adding new major campaign mechanics during polish unless requested.
