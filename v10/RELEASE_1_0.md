# MANNA 1.0 — release readiness
**26 December 2026 — v10 / 1.0.0.** Owner explicitly authorized publication at 19:19 UTC. The root selector is promoted to v10; v9 remains the rollback source. This is an owner-approved public web release with the outstanding manual acceptance items below, not a claim that all checks passed.

## Delivered and checked
- Original soundtrack: 11 cues, 7 contextual loops and 4 one-shot events; 11 original non-musical effects replaced active legacy recordings. Old originals remain in source only; no prototype recordings in the v10 distribution. Manifest and generator source are kept with the project.
- Four localized cinematic press pages and 8 scored 30-second videos, in landscape and portrait, verified in the local build. Actual browser decoding of all 22 audio assets; music selection and mute checked in an isolated game shell.
- Four campaign fixtures on the current v10 source: favourable and mixed reached Year 40, day 3360, all 66 story decisions and 6 named opportunities without ordinary shortages. Severe raid fixture failed on day 14; neglect failed on day 10. These are controlled simulations, not a continuous human playthrough.
- Each of the six named tactical checkpoint scenarios passed through the real battle renderer, replay and exactly-once campaign settlement. The simple fixture deployment yielded one victory and five defeats; this is not a six-victory or balance certification.
- Save integrity: exported actual JSON from four localized settings pages, invalid imports preserved both slots, valid JSON imported and restored synthetic resources. 48 New Journey confirmation layouts verified; cancel and Escape preserved saves. v9-to-v10 worker update, recovery and all four cold offline locale launches passed.
- Editorial inventories are now explicit and version-local (not stale v8). 13,127 stable source entries, 613 law excerpts across EN/ES/HE/AR, 2,034 structured dialogue cards including 1,914 legal variants, 6,171 sampled timeline records. Automated consistency is not independent theological/legal/native-speaker acceptance.
- Final regression after original effects: 370/370 game tests, 19/19 location-editor tests, Pages/Chrome package validations and 4/4 Facebook adapter tests passed. Local Pages, Chrome and Facebook candidate rebuilt. The web publication is authorized; Chrome Store and Facebook platform submission/review are not included.

## Promotion verification (1.0.0)
- 370/370 root game tests, Pages entry validation and local Chrome/Facebook package checks passed after promotion. Release output is approximately 164 MB. Actual browser verification decoded all eleven music cues, eleven sound effects, eight promo videos and four press kits; a v9 save survived 1.0 service-worker migration, corrupt-slot recovery and four cold offline language launches. No browser page errors. This does not stand in for physical phone or human campaign acceptance.

## Remaining release gates
| Gate | Current status / next action |
|---|---|
| Long-duration active play | First run stopped after 5m 30s sampled, 310s active, on Day 5: 12 samples, 78 actions, no page/context errors, geometries stable at 631–635 after Day 2, textures 56, reported heap 133 MB, typical sampled FPS 26–34 with low outliers. The runner tried to click an inert map button as a modal appeared; this is not a game crash or a pass. Runner now yields on verified mode/modal transitions and uses normal UI actions. Retry ran 23m 33s elapsed with 20m 41s active and 264 UI actions, ending normally in a lost campaign at Day 13. No JS exception or context loss, but the browser process log revealed invalid tactical instanced draw calls. Active FPS median 15 (sample range 8–24); geometry 407–637, textures 44–56 and heap 125–150 MB. These graphics errors and FPS mean this was not a release pass. Fixed the verified zero-capacity per-instance colour buffer; actual Metal raid test drew 72 instances in each of five meshes with 2,800 colour and matrix entries each and zero WebGL errors. New regression and package checks pass. The final post-fix run on Apple M1 Metal, build 26af0b091aaf, completed 25m elapsed (21m 58s active), 50 samples and 276 UI actions, through Day 13 and three raid entries, two settled tactical results. No JS or GPU draw errors, crashes, or sampled context loss; Chromium exited cleanly. Last sampled geometry 634 (range 211–658), textures 56 (44–56), heap 141 MB (133–141). Typical sampled performance is still low: median 15.5 FPS (5–20, automated headless environment); no thermal measurements. Sustained stability verified in this run; interactive desktop and physical-mobile frame-rate/thermal acceptance remains open. See [post-fix report](playtest/reports/1.0-candidate/active-soak-25min-postfix.json). |
| Continuous human campaign | Play the full campaign in one test save, including real travel, camp growth, law and all six named battles; automated and checkpoint fixtures do not substitute. |
| Physical devices | iPhone Safari and Android Chrome on actual hardware, portrait/landscape, touch and scroll, settings, audio, cold offline; no physical handset connected at latest inventory. Desktop browser/phone-sized emulation is supplemental. |
| Biblical and native-language review | Use generated text / dialogue review pages with independent source and native-language reviewers. |
| Listening/owner approval | Listen on headphones and physical phone speakers; accept original effects and music transitions. Owner approved web publication; listening acceptance and outstanding QA are still open. |

## Reproduce
From project root:
```sh
npm run build:beta
npm run test:beta
npm run test:viewer
npm run test:beta:packages
npm run review:beta:text
npm run review:beta:dialogues
PLAYWRIGHT_PATH=/Users/nigelmorris/node_modules/playwright node v10/tests/media-browser.cjs
PLAYWRIGHT_PATH=/Users/nigelmorris/node_modules/playwright node v10/tests/save-transfer-browser.cjs
npm run preview:beta
```
Private browser preview: <http://127.0.0.1:5510/game.html?lang=en>. The opt-in performance report uses `&playtest=1`; it does not send telemetry or export the player's save. The editorial HTML is under `v10/playtest/review/index.html`, generated on demand. Evidence files under `v10/playtest/reports/1.0-candidate/`. Record remaining physical mobile, interactive performance and manual review against the actual build. The owner approved public release despite those open checks.
