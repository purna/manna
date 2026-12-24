# MANNA — Final roadmap to 1.0 Beta

**Planning baseline:** 0.7.0 (v7), 23 December 2026. **0.8.0 (v8) development started:** 23 December 2026; local implementation complete, with independent content and physical-device acceptance outstanding.
**Goal:** a reliable, engaging, biblically grounded English/Spanish/Hebrew/Arabic browser game, ready for a public educational beta.
**Game:** [purna.github.io/manna](https://purna.github.io/manna/) · [Repository](https://github.com/purna/manna)

This is the release plan, not a claim that these tasks are already complete. The [implementation plan](IMPLEMENTATION_PLAN.md) and [testing guide](../v8/TESTING.md) retain the detailed engineering history. Do not start a new engine or a Unity conversion before this web beta. Finish and verify each milestone before promoting the next source folder.

## Release sequence

| Release | Focus | Proposed duration | Exit gate |
| --- | --- | --- | --- |
| 0.7.0 | Baseline and review | Existing | Preserve v7 and its verification evidence |
| 0.8.0 | Local implementation complete: journey and gameplay | Weeks 1–3 | Biblical/content sign-off, coherent progression, repeatable balance and save tests |
| 0.9.0 | Audio, branding, accessibility and release polish | Weeks 4–6 | Final assets, real-device playtests, corrected content and usable onboarding |
| 1.0.0-beta.1 | Public beta candidate | Weeks 7–8 | Release QA, rights and credits, approved promotional assets, deployment and feedback readiness |

Eight working weeks is a planning estimate, not a promised launch date. Keep extra time for Scripture review, real-device testing and any fixes discovered during beta preparation. Run content, art/audio planning and QA preparation alongside one another where possible; lock the game before making final promotional captures.

## Starting point: 0.7.0

- [x] Complete 40-year simulated calendar: 3,360 game days; 66 narrative decisions; 40 annual summaries in each language.
- [x] Eight interactive landmarks, six named tactical encounters, daily crew management, camp construction, watch upgrades, raid alarm, tactical defence, losses/recovery, law and judgement.
- [x] Bilingual dialogue review in [examples/dialogue-review.html](../examples/dialogue-review.html): 2,034 structured cards, 1,914 distinct legal variants, 40-year sample timeline and repeat counts.
- [x] Locations editor, 67 exportable scenes; 5×5 visible terrain (3×3 active simulation); both route interpretations.
- [x] Share cards, PWA/offline cache, build tooling and local extension/Facebook upload candidates.
- [x] Existing logo concepts in `Artwork/`, prototype menu/desert music and SFX in `v7/assets/audio/`, existing trailer in `promo/`.
- [x] Latest documented regression: 258 game tests, 19 viewer tests, and dialogue-review validation. Controlled favourable and mixed campaigns reach day 3360.
- [ ] **Not yet proven:** complete manual graphical playthrough, physical-device performance, independent Scripture/content review, final audio rights and identity, live deployment of the final candidate. The accelerated sample uses controlled walking and combat outcomes, not 479 manually played battles.

## 0.8.0 — Complete the journey and make it play well

The local 0.8 implementation is complete in `v8/`. The [release report](MANNA_0_8_RELEASE_REPORT.md) records the verification and outstanding acceptance work. Use the [0.8 acceptance plan](MANNA_0_8_ACCEPTANCE.md) for detailed evidence and current status; the following roadmap tasks remain unchecked until their acceptance criteria are verified.

### Weeks 1–2: Biblical and educational review (release-critical)

- [ ] B08-01 — Build a review ledger from the real story scheduler, annual Chronicles, station and battle definitions, law register and dialogue reviewer. For each entry record stable ID, EN/ES/HE/AR copy, Scripture reference, source event order/date confidence, game year/month/day, unlock condition, source type and review status. Include reviewer, findings and correction evidence. Verify every citation against the passage rather than relying on generated descriptions.
- [ ] B08-02 — Review all 66 narrative decisions and their choices/consequences; cross-check all 40 annual summaries. Check the departure and crossing, Marah/Elim, manna and Sabbath, Rephidim, Jethro, Sinai/covenant/tablets/golden calf, Tabernacle, census, spies, rebellion, Aaron's staff, bronze serpent, final encounters, Moses' final instructions, succession and Nebo. Check significant omissions and reconcile apparent differences between accounts. Preserve the narrative outcome even when the player's decisions differ.
- [ ] B08-03 — Review the Numbers 33 itinerary and relevant Exodus/Numbers/Deuteronomy passages. Distinguish explicitly dated events from inferred sequence and unknown dates. Integrate the nine currently editor-only canonical waypoints as meaningful journey camps/transitions without inventing dates, breaking save IDs, or making all 42 camps major story missions. Review Arad/First Hormah distinction and all six named encounter schedules. Confirm late campaign travel and final ending are consistent.
- [ ] B08-04 — Review chronology gates: provisions before manna, sixth-day reserve and Sabbath, early missions before Sinai, judges before eligible hearings, law applicability after introduction, priesthood and sanctuary dates, census and named battles. Verify future content is not revealed on the map or in instructions. The 84-day game year is a pacing abstraction, not a Biblical calendar.
- [ ] B08-05 — Audit all 613 law register entries and underlying legal case templates, including battle exemptions, exceptions, institutional/land-dependent laws and evidence requirements. Check the controlling reference, correct ruling, alternate answers and feedback; validate all generated variants programmatically. Keep ancient law distinct from modern legal advice and make sensitive passages age-appropriate without misrepresenting them. Do not imply the 613-commandment enumeration is a list stated verbatim in Scripture.
- [ ] B08-06 — Review route maps and terrain sources: Saudi/Midian default and Traditional Sinai optional are geographical hypotheses, not proven sites. Validate labels, source links, coast orientation, landscape and historical-period visual references. Mark fictional practice camps, synthetic geography and speculative reconstructions as such.
- [ ] B08-07 — Four-language editorial pass over story, legal and camp feedback, maps, tooltips, tutorial, ending and accessibility text. Maintain consistent names and references, identify English fallback in Spanish, and obtain fluent Spanish, Hebrew and Arabic reader reviews. Use paraphrased text or properly licensed translations; document attribution and quotations.

**Accuracy policy:** Label each reviewed entry as scripturally stated, inferred/uncertain, or fictional gameplay. Game statistics, company sizes, supply costs, illness penalties, raid frequency and alternative player choices are simulations; examples must not be presented as Biblical facts. Independent Biblical/educational review should resolve high-priority issues before 0.8 is accepted.

### Weeks 2–3: Gameplay completion and balance

- [ ] G08-01 — Use the dialogue review tool to inspect all encounter groups and recurring tasks. Compare several controlled seeds and genuine manual sessions, recording exact variant, shared wording, law/topic coverage and spacing separately. Add contextual follow-ups and targeted revision of missed cases; avoid immediate repeats except deliberate tutorials/review. Keep recurring daily necessities distinct from avoidable repeated questions.
- [ ] G08-02 — Review first week and progression through Sinai. Add clear next actions, meaningful completion feedback and sensible difficulty ramp. Ensure the player can recover from an honest mistake and understand resource and wellbeing failures. Validate Sabbath preparation, relocation rules, daily manna and construction/defence.
- [ ] G08-03 — Play actual watch/raid/attack flows: unstaffed, partially staffed and strengthened camp; early/late alarms; tribute, win, loss, fled raiders, losses and resource recovery. Confirm clock pause, actual Watch-company limits, persistent damage, repair, stocks/spoils/casualties and return to the camp. Keep named events separate from optional practice encounters.
- [x] G08-04 — Balance repeated musters, hearings and raid interrupts over 40 years. Add safe user-controlled pacing/fast-forward for uneventful periods if needed; stop for story, player choices, alarms and critical shortages. Do not use debug shortcuts in normal gameplay.
- [x] G08-05 — Improve resource-history comparisons (gross collection, demand, reserve and shortage), seasonal recovery, crew pressure, population and flock growth; preserve meaningful trade-offs without making the game grindy or unwinnable.
- [ ] G08-06 — Integrate reviewed terrain for the additional camps, test scene imports and seamless tile textures, prevent impossible movement and blocked camp anchors. Keep existing saves and stable terrain/location IDs.
- [ ] G08-07 — Run favourable, mixed (at least three seeds), severe and neglect scenarios; inspect outcomes and repeat distributions. Verify year 40 reachable, serious neglect can still fail, no premature unlocks, duplicated rewards or contradictory inventory. Play all critical transitions manually, including the ending.

**0.8 gate:** Content ledger covers all mandatory review categories; no unresolved critical citation, chronology, translation or gameplay blockers. Core campaign progression is feature-complete, normal play is understandable, all regression suites pass, and verified legacy saves migrate. Freeze new gameplay scope after 0.8 except essential fixes.

## 0.9.0 — Music, visual identity and polished experience

24 December: the owner approved mobile Journey touch navigation. Isolated v9 preview adds tap-to-move, collision-aware routes, drag/pinch, recenter, optional thumb controller and survival touch actions. Root v8 remains the release selector until the owner requests promotion. See [mobile Journey controls](../v9/MOBILE_JOURNEY.md).

### Week 4: Original audio and sound design

24 December: v9 [audio-mixer preview](../v9/AUDIO_POLISH.md) adds four independent levels, state transitions, narration ducking, mute/background recovery and a hash/provenance inventory. Existing prototype recordings are not cleared for public distribution; original musical identity and listening acceptance remain open.

- [ ] A09-01 — Audit existing music/SFX and prototype provenance in `v7/assets/audio/CREDITS.md`. Resolve all rights before distribution; replace any uncertain tracks. Maintain original masters, stems, source/project files and licensing/attribution record.
- [ ] A09-02 — Compose a coherent original musical identity: one memorable MANNA theme (~60–90s) and six seamless variations/loops (~60–120s each): dawn/journey, desert day, desert night, camp/rest, sacred/reverent moment, danger/raid. Add short judgement, victory, defeat and completion cues. Suggested palette: frame drums, hand percussion, plucked strings, reed/flute timbres, warm drones and restrained orchestral texture. Inspired by the setting, not a claim to reproduce authentic ancient Israelite music.
- [ ] A09-03 — Integrate state-based music transitions, fades and seamless loops; music must not restart every panel/day. Mix wind, water, footsteps, campfire, UI, alarm and battle cues with intelligible narration. Add persistent separate music, effects and narration preferences, master mute, and user-initiated browser audio. Test background/resume, phone speaker/headphones, pause and offline use. Avoid oppressive continuous music.
- [ ] A09-04 — Export compressed game-ready assets plus archival masters, check loudness consistency and peak headroom, asset size and rights for both game and advertisements. Ensure audio is optional; no instruction depends on hearing a cue.

24 December: [original soundtrack production brief](../v9/SOUNDTRACK_PRODUCTION.md) prepared with 11 cues, generation order, loop/export requirements and integration checks. Sound plugin generation remains blocked until the tool is available in the session.

### Week 4–5: Logo and brand

- [x] V09-01 — Review existing `Artwork/` concepts. Develop three logo treatments and select the best after comparing readability and distinctiveness. Recommended direction: retain the recognizable pillar of cloud/fire and manna gold, with a strong clean silhouette and refined historic serif MANNA wordmark, rather than a generic fantasy crest.
- [x] V09-02 — Deliver master editable SVG, horizontal wordmark and subtitle lockup (“Forty Years in the Wilderness”), square icon, monochrome/light/dark variants, transparent PNG exports, favicon at small sizes, maskable PWA and store icons. Define approved gold/brown palette, type and usage; verify legibility at 16px and on mobile.
24 December: [v9 brand identity](../v9/BRAND_IDENTITY.md) includes three vector treatments, owner-edited favicon as the production mark, outlined wordmarks, responsive menus/landing, PWA icon derivatives and eight localized social cards. V09-03 includes version-local trailer end cards, landing, splash and validated private distribution packages. Local root release promotion completed at owner request; public deployment remains open.

- [x] V09-03 — Update menu/splash, about/credits, install prompt, landing pages, favicon/manifest, extensions, OG cards, trailer end card and marketing art consistently. Retain accessible contrast and no layout regressions. Keep earlier logo files as history.

### Weeks 5–6: UX, accessibility, performance and real playtests

- [ ] U09-01 — Improve polish and consistency: scene seam/texture/lighting at all zooms, panel alignment, visible scroll cues, responsive single-column tribal and resource panels, stable maps/legends, equal share controls, clear primary actions.
- [ ] U09-02 — Test at phone portrait/landscape, tablet and desktop with normal and enlarged text, touch, keyboard, readable contrast, focus order and accessible buttons. Verify read-aloud EN/ES, mute and no unwanted speech; provide textual alternatives. Test reduced motion where appropriate.
- [ ] U09-03 — Test actual WebGL on representative Mac/Windows desktops and physical iOS/Android phones (record hardware/browser and version). Target smooth 60fps on capable desktops and sustained 30fps in mobile performance mode; record frame times, load time, memory, thermal behaviour and asset/loss errors over a 20–30 minute session. Adjust fidelity rather than dropping gameplay information.
- [x] U09-04 — Create a modest private playtest pack: onboarding instructions, test save checkpoints, feedback form without personal details, scripts for English/Spanish participants and issue severity. Recruit willing reviewers only with approval. Aim for 6–10 testers across desktop and mobile, including a Biblical-content reviewer and fluent Spanish speaker; minors require appropriate safeguarding/consent. Test first-session comprehension without coaching. Pack prepared; recruitment and participant testing are still pending.
- [ ] U09-05 — Complete at least one end-to-end manual campaign using safe accelerated pacing and actual hands-on key events; cover early, middle and late years, every named battle, raid outcomes, court, migration, Sabbath, story decisions and final epilogue. Use additional checkpoint tests for rare paths. Track actual played vs simulated separately. Verify offline, restart, crash recovery, imported legacy saves, corrupted-save backup and update acceptance.
- [ ] U09-06 — Fix review findings, re-run tests and update tutorial, credits, Chronicle and documentation. Final capture-ready build must show correct narrative context: don't use a Tabernacle screenshot to illustrate the departure from Egypt.

24 December: [accessibility polish](../v9/ACCESSIBILITY.md) implements high-contrast and simple-reading preferences, OS-aware motion, title Settings, modal focus, keyboard controls and accessible trailer transcripts. 353 game tests and full responsive/browser regression passed; desktop WebGL opening passed. Physical assistive-technology, mobile performance and complete campaign testing remain open. [Four v9 trailer previews](../v9/promo/source/README.md) use the updated logo and exact unchanged audio streams.

24 December: [performance and campaign verification](../v9/PERFORMANCE_PLAYTEST.md) reduces low-mode terrain render triangles by roughly 49–65%, retains exact raycasts and throttles frozen backdrops. Six controlled full campaign scenarios, all 66 real story UI choices, six named encounter councils, recovery/offline upgrade and short Apple M1 render benchmarks completed. [Private playtest pack](../v9/playtest/README.md) prepared; full continuous manual play, physical-device stress and named tactical playtests remain open.

24 December final candidate: [local release QA](../v9/FINAL_0_9_QA.md) records 359 passing game tests, all six named encounter result/replay/settlement paths, and validated private Pages, Chrome and Facebook preview packages. U09-01/02 have extensive browser/emulated coverage; physical and participant review remains open. U09-03 long render-only soak inconclusive: isolated browser closed twice before the first sample; physical-device testing remains open. U09-05 automated paths verified; continuous manual campaign remains pending. U09-06 candidate regression fixes implemented; final capture and independent review remain open. Soundtrack deferred by owner. Owner subsequently approved v9 as the default local distribution; no remote deployment.

**0.9 gate:** approved logo and original/cleared music, consistent localized UI, recorded physical-device and complete manual campaign results, no release-blocking usability, accuracy or data-loss issue. Produce final gameplay recordings only after this point.

## 1.0 Beta — Release candidate and public launch

### Weeks 7–8: Marketing and distribution

- [ ] M10-01 — Define messaging and audience: lead the people through forty years; manage supplies, protect the camp, make decisions and learn Mosaic law. For churches, families, Bible study groups, teachers and strategy/educational gamers. Describe the game as Exodus-inspired, never as a historically proven route or an authoritative replacement for Scripture.
- [ ] M10-02 — Capture from the release candidate: vivid day/night wilderness, camp and crew management, Pillar of Cloud/Fire, illustrated journey map, judgement and its feedback, story event, tactical defence and rebuilding. Include actual phone gameplay. Do not fabricate scenes or claim features not in the candidate.
- [ ] M10-03 — Make a 25–30s hero trailer and 15s/6s cutdowns, with 16:9 landscape and 9:16 vertical versions. Plan hook (0–3s), journey/survival (3–10s), leadership choices and defence (10–20s), brand and call to action (20–30s). Use the original theme, readable captions and EN/ES end cards. Save editable timelines and clean masters in `promo/`.
- [ ] M10-04 — Prepare social adverts: 1200×630 landscape share image, 1080×1350 portrait feed, 1080×1080 square feed and 1080×1920 vertical stories/reels; text-safe crops with logo, gameplay and CTA. Create three creative angles (survival, Biblical journey, judgement/learning) in both languages. Export compressed web-ready images and captioned video; verify current platform specifications before uploading.
- [ ] M10-05 — Prepare captions, short/long description, press kit (logo, screenshots, one-sheet, trailer, credits/contact), educator introduction and launch post drafts. Update existing share card metadata, landing pages, accessibility/SEO and trailer links; use https://purna.github.io/manna/ as the CTA. Inspect social link previews after deployment. Do not pay for advertising or post to accounts without Nigel's separate approval.
- [ ] M10-06 — Suggested organic launch schedule: teaser one week before launch; gameplay/educational clip three days before; launch trailer and link on beta day; feature spotlight and request feedback 2–5 days later. Draft English and Spanish copy. Optional paid pilot only after approval of creative, audience, budget and privacy implications.

### Release QA and launch

- [ ] R10-01 — Freeze code, assign `1.0.0-beta.1` as a proposed prerelease tag (platform manifests may need a numeric form; keep display/release metadata consistent). Preserve v7/v8/v9 source and save compatibility; change active version configuration only when the relevant milestone is accepted. Build into flat `dist/`; do not distribute project versions, editor folders or prototype assets unintentionally.
- [ ] R10-02 — Run all automated checks (below), compare known fixture results, inspect browser console, network, offline cache, language assets, content audit and build size. Verify all music/logo and marketing rights, credits, source references, privacy, accessibility and controls. No telemetry or personal-data collection without a separate clear purpose/consent.
- [ ] R10-03 — Test fresh and legacy saves and restore backup on a separate browser/profile. Confirm PWA install, offline cold start after precaching, update prompt and data retained. Test Chrome local extension separately; Facebook Instant Games developer-account setup, hosted SDK/policy checks and app review are separate optional distribution milestones. Neither storefront approval is required for the web beta; do not claim they are published.
- [ ] R10-04 — Prepare release notes, known limitations, participant feedback instructions and rollback procedure. Keep previous known-good build and versioned saves; rollback if progression, save integrity, localization or offline startup breaks.
- [ ] R10-05 — Nigel pushes/authorises publishing. Verify GitHub Pages successful deployed SHA, public URL in a fresh browser, English and Spanish new journey, current version, icons/captions, share links and PWA upgrade from the prior release. Announce only after the actual public build works.
- [ ] R10-06 — Beta feedback: prepare issue log with severity, device/browser, version, language, reproducible steps, expected/actual outcome and optional sanitized save/screenshots. Triage after the first week; patch critical issues first, maintain known issues and test regressions. A subsequent stable 1.0 release needs beta feedback and clearance of remaining blockers.

**Beta go/no-go:** no known critical or high-severity issues affecting progression, save integrity, accessibility of key actions or Biblical accuracy; all required release checks with evidence; final assets cleared; publication and promotional drafts approved by Nigel. Non-blocking known issues must be disclosed. If an acceptance gate fails, fix and retest rather than simply moving to the next version.

## Verification matrix and evidence

| Review area | Evidence required |
| --- | --- |
| Scripture / timeline | Review ledger with citations, uncertainty classification, sequence and acknowledgements; all 66 decisions, 40 annual summaries and itinerary covered |
| Law / repetition | 613 entries and court templates reviewed; all generated variants validated; dialogue viewer regenerated, seeded recurrence report and manual sample |
| Game balance | Favourable/multi-seed mixed campaigns, deliberate failure cases, exact resource and casualty reconciliation, manual representative battles |
| Physical devices | Browser/OS/device, resolution, EN/ES, fps/load results, screenshots and defect fixes |
| Saves and install | New/legacy/corrupt/export/import, interruption at story/court/arrival/raid, offline install/update and no loss of unrelated cache data |
| Audio and brand | Approved master logo/icon set, audio cue/loop list, credits/rights, mobile audio/mute/narration tests |
| Marketing | Authentic final footage, tested output formats/captions, approved copy, live share-preview screenshots |
| Deployment | Successful Pages SHA, flat root layout, smoke test on public build, signed-off release notes and rollback |

Run from the repository root at each milestone (use the active source scripts):

```sh
npm test
npm run test:viewer
npm run review:dialogues
npm run test:dialogues
npm run test:campaign
npm run test:campaign -- --mixed
npm run test:campaign -- --mixed --seed=4102
npm run test:campaign -- --mixed --seed=123456
npm run test:campaign -- --severe
npm run test:campaign -- --neglect
npm run build:pages
python3 -m http.server 5500 --directory dist
```

Maintain [implementation plan](IMPLEMENTATION_PLAN.md), [feature tracker](../v8/FEATURES.md), testing guide and changelog as the active version changes. Record actual test evidence, not just checklist ticks. Automated success does not substitute for content, real-device or player sign-off.

## First work to start

1. Create the biblical accuracy and dialogue review ledger, starting with the Year 1 opening and the complete Numbers 33 itinerary.
2. Resolve the nine editor-only camp transitions and high-priority chronology issues before adding further content.
3. Run a real early-campaign playtest and a weak/strong tactical defence; use findings to tune the week-to-week loop.
4. In parallel with the audit, prepare the music brief and three logo studies, but hold the final recording and advertising captures until 0.9 is visually locked.

**Scope rule:** New features not essential to the beta go into a post-beta backlog. The priority is finishing a credible, enjoyable and accurate game, not increasing the number of systems.
