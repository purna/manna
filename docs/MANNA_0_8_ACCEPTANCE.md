# MANNA 0.8.0 — Implementation and acceptance plan

**Started:** 23 December 2026, at the owner's request. **Status:** local 0.8 implementation complete; release candidate verified 24 December 2026. Independent content and physical-device acceptance remain explicit beta gates; not published. **Source:** `v8/`, copied from the local `v7/` (0.7.0) baseline. Keep v7 intact; do not develop both copies. The flat local Pages output is `dist/`; the public site only changes after an authorised push and confirmed deployment. See the [beta roadmap](MANNA_BETA_ROADMAP.md) for sequencing and [v8 testing](../v8/TESTING.md) for evidence.

## Ordered implementation work

| ID | Status | Work and concrete acceptance |
|---|---|---|
| 08-01 | Local build, actual upgrade and recovery verified | Promote v8 in runtime, package and lock versions, build/preview/test, terrain import, QA generators, offline/PWA and optional distribution. Keep canonical URLs and same saved-game namespace. Verify local build contains no historical version directories, four language entry points target the game, metadata identifies 0.8.0, and update/recovery does not erase existing saves. |
| 08-02 | Inventory and automated source audit verified; independent review open | Build a complete review ledger: 66 scheduled story decisions, 147 selectable choices (including 54 practical trade-off choices), 40 annual summaries in each of EN/ES/HE/AR, all 42 Numbers 33 itinerary references, six named tactical encounters, 613 law register entries and case templates. Use stable IDs, actual game timeline, controlling passages, review classification, reviewer and evidence. Check all variants programmatically; citations alone do not prove correctness of rulings. |
| 08-03 | Implemented and source/boundary verified | Establish opening and travel rules, including stations 1–4 as readable historical prologue (no gameplay credit), post-crossing gameplay, provisions/foraging before manna, day-six doubled gathering and one-ration consumption, Sabbath, Jethro/court, Sinai, sanctuary and census chronology, actual visit credits, no future locations. Test boundaries before/on/after an event and reload any pending decision. |
| 08-03a | Implemented and tested; native/editorial review open | Recurring appointed times after priesthood: seven-day compressed dates shown alongside exact biblical dates, four languages, wilderness and land-dependent distinctions, actual confirmed crew outcomes and save-safe yearly Chronicle. See [annual calendar QA](../v8/ANNUAL_OBSERVANCES.md). |
| 08-04 | Nine records integrated, viewer/regression verified | Assess nine remaining editor-only itinerary places; integrate meaningful camps/transitions where warranted. Document sequence/uncertainty, avoid fictitious dates or respawning rewards; retain existing IDs and save compatibility. Test both illustrative route hypotheses and no water/cliff placement. |
| 08-05 | Implemented; stock and campaign regressions verified | Improve meaningful resource and crew trade-offs. Test food/water shortfalls, assignment/auto-assign, no double collection, gross daily receipts vs available stock, dusk deductions, sixth-day Sabbath reserve, pack-up/migration resource loss and collection downtime. Add trend comparison where useful. |
| 08-06 | Guard-cap, mobile controls and replay verified | Check protection budget, finite staffed sentries and towers, level capacity, detection range, placement and cancellation, movement, guards available vs committed, upgrades/repair feedback, camp/population growth and overnight raid cadence. Verify raid and battle results reconcile actual losses, damage, spoils and recovery once; replay cannot settle twice. |
| 08-07 | 23 practical dilemmas implemented; editorial review open | Use [dialogue review](../examples/dialogue-review.html) and [text QA](../examples/text-qa.html), [Hebrew QA](../examples/text-qa-he.html) and [Arabic QA](../examples/text-qa-ar.html) to review clarity, repetition, dynamic messages and contextual choices. Check all locale key/placeholder parity, native review of Spanish/Hebrew/Arabic, RTL numeric and map orientation, correct Bible translation attribution. |
| 08-08 | All six controlled scenarios verified | Run favourable, at least three distinct mixed seeds, severe and neglect campaign cases. Good/mixed must be recoverable through year 40; meaningful failure from neglect/severe loss must remain possible. Log days, story gates, visits, resources, casualties, order/faith, population/flocks, encounters, failure reasons and save checks. Distinguish controlled combat/walking fixtures from genuinely played outcomes. |
| 08-09 | Desktop rendered opening and critical UI smoke verified; physical phones/manual campaign open | Manually play opening week, Sabbath, departure, court, camp management and mid/late checkpoints, all named battles and ending. Verify user can understand actions without coaching, clock pauses at required decisions, and mobile buttons do not obscure critical information. Test 320/390px portrait, short landscape, tablet and desktop, enlarged text and keyboard/touch in all four locales; actual iOS/Android and desktop WebGL remain separate from substituted-renderer smoke checks. |
| 08-10 | Local v7 upgrade, damaged-save recovery and four offline routes verified; external release open | Verify fresh/legacy/corrupted saves, offline first-load after precaching and update banner, no data loss, stable direct-play URLs and all four language manifests. Document differences, release-blocking defects and known limits. The owner has requested closure of the 0.8 implementation milestone. Independent content and physical-device acceptance are outstanding; the owner performs publishing. |

## Review ledger and acceptance evidence

See the [local release report](MANNA_0_8_RELEASE_REPORT.md) for exact results and limitations. See the [Biblical chronology QA](../v8/BIBLICAL_CHRONOLOGY_QA.md) for the primary-source date distinctions and repeatable 75-passage audit.

The initial [JSON review ledger](v8-review-ledger.json) and [spreadsheet-compatible CSV](v8-review-ledger.csv) contain 2,739 stable source items. Run `npm run review:ledger` to regenerate. Edit review status, reviewer, findings and evidence in the JSON; matching fingerprints preserve reviewed evidence and changed source text resets it to pending. The CSV is a readable export, not the canonical store of reviewer edits. All initial rows still require substantive review and confidence classification; no blanket accuracy claim is made.

Use one stable row per source item. Suggested fields: work ID; source path/key; game day/year; canonical passage; EN/ES/HE/AR; source classification (**explicit Scripture / inferred or disputed / fictional game mechanic**); unlock and save effect; issue severity; reviewer; date; correction; retest result. Geography is a hypothesis; resource counts, crew sizes, economy, combat balance and the 84-game-day year are simulations, not biblical facts. Native-speaker and subject-matter review are still required even if all automated keys and citations match.

Minimum local checks from the repository root:

```sh
npm test
npm run test:viewer
npm run test:campaign
npm run test:campaign -- --mixed
npm run test:campaign -- --mixed --seed=4102
npm run test:campaign -- --mixed --seed=6209
npm run test:campaign -- --severe
npm run test:campaign -- --neglect
npm run review:text && npm run test:text
npm run review:ledger && npm run test:dialogues
npm run build:pages
python3 -m http.server 5500 --directory dist
```

The first local promotion/build results are to be recorded in [v8 testing](../v8/TESTING.md), not assumed from v7. For each check record date, command, exit/result, game version, fixture or device/browser and residual limitations. In a fresh local profile open `/`, all four localized landing pages and `/game.html?lang=en` (`es`, `he`, `ar`). Export a backup before loading old saves. Exercise failure/recovery and every boundary case, and compare stock receipts and actual balances rather than merely looking at rendered numbers.

**Public beta acceptance gate:** no critical/high-severity progression, data-loss, accessibility-of-key-actions, content or chronology defects; complete reviewed ledger; reproducible controlled campaigns and manual critical transitions, verified legacy save migration and offline update; all mandatory local checks pass; documented real-device limitations with a plan to resolve before beta; explicit owner acceptance. Do not claim public availability from a local build. Original music, final branding and final promotional captures remain primarily 0.9/1.0 beta work.
