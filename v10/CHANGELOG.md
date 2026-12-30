# MANNA — Changelog

## Unreleased

- Improved mobile and desktop reading sizes, clearer decision guidance and teaching feedback, and expandable game-effect/score details without removing original narrative, legal reasoning or data.

- Added a three-scene Joshua epilogue after successful completion, with the recorded 42-station route, story choices and their consequences, campaign successes/setbacks, and an archived review available after replay. Completed monthly totals are recorded once; older saves label their actual coverage. Failure retains the existing explanation and never displays the crossing as a successful outcome.

- New journeys open with an action-linked, resumable tutorial and a paused first-day planning window; a compact starter crew draft can be confirmed or edited. The first scheduled raid is on night five. From month two, select survival, reserves, camp repairs or Watch as a draft focus; risky plans in new campaigns require an explicit review before proceeding. Existing saves retain their original raid and confirmation behavior. All four locales supported.

- Expanded the Numbers 33 itinerary to 42 distinct station terrain JSONs, with canonical route progression and an interactive opening sequence. The existing Red Sea Shore tutorial remains supplemental.

- Camp pitches grow progressively with tribal populations; the survey-based defensive map expands with the real camp. Raid damage persists at its real sites and Camp-duty clans must repair it at dusk using materials; no automatic overnight rebuilding.

- Removed unused classic-renderer and atlas helpers, superseded direct-attack helpers, and four unused runtime plugin copies while retaining old save compatibility and rollback sources. Corrected raid receipt souls lost and detailed nonzero structure damage.

- Added a repeatable itch.io HTML5 export with a direct game entry, all four language catalogues and no PWA worker.

- Made the Press Kit shortcut a prominent hero button and moved its download section before the trailer.

- Added localized Press Kit sections on the landing pages, and direct press ZIP downloads; media links are limited to the landing pages.

## 1.0.0 — 26 December 2026

- Owner approved public web release. Promoted v10 to the root distribution; preserved v9 as rollback and existing save keys.
- Includes original soundtrack and effects, cinematic press kits, eight scored localized trailers, compact map and War Council, and the tactical instance buffer rendering fix.
- Automated 25-minute real-Metal stability session completed with no crashes or graphics errors. Physical phone, hands-on campaign, interactive performance and editorial/listening checks remain open; see RELEASE_1_0.md.

## 1.0.0-beta.1 — development baseline (24 December 2026)

- 26 December candidate verification: generated original non-musical effects, excluded archived prototype audio from packages, introduced version-local editorial review commands and added four-language JSON save transfer and source-audio checks. All six named tactical checkpoint paths and all four controlled campaign outcomes verified with the current source. Full human campaign and physical-device gates remain open.

- Added eleven original Sound-generated cues, seven contextual loops and four resolved-event stingers; original masters preserved. Added eight 30-second scored promo videos (four languages × two orientations), localized transcripts and cinematic press packs with both video formats. No deployment.

- Fixed accumulated scene resource allocations; cached geometry stays shared, detached fire and smoke are cleaned up. Reused Three.js r128 for glTF loading and fixed the legacy Court container query.
- Separated the War Council attack picker from the historical journey atlas; condensed army readiness and moved background/reward into Details.
- Added opt-in local manual playtest report via query parameter; the normal game shows no additional controls.
- Simplified the journey map: one responsive region bar, unobstructed chart, collapsible legend and location lists, concise selected encounter card with visible requirements and warnings.
- Forked latest v9 source into v10, preserving public-release selector and save compatibility.
- Separate beta development, package and verification commands; no publication.
- Beta acceptance checklist records remaining manual and physical-device release gates.

## 0.9.0 — private release candidate (24 December 2026)

- Accessibility, mobile navigation, brand and performance refinements; soundtrack deferred.
- Journey touch actions show immediate results, dim unavailable shortcuts, avoid wasting supplies when full and explain the campaign waterskin refill at dusk.
- Tribal representatives use one compact Send home / Recruit (6 silver) action row, a named picker for multiple representatives, and aligned Confirm / Cancel buttons.
- Restored native touch scrolling by restricting gesture capture to the game canvas; compact Court layouts use one full reading scroll area with fixed ruling and return controls, and morning assignments remain scrollable in short landscape.
- Settings tabs fit a single five-icon row on phones with localized tooltips and a visible active section name; mobile All Tribes cards show three statistics per row.
- Removed Wilderness Trials from the normal pause menu; New Journey now requires a separate confirmation with Cancel focused by default and a warning about replacing saved progress.
- Journey overview, Egypt and Red Sea Crossing have four-language Read more dossiers and offline Scripture passages.
- Shortened automatic crew assignment to Assign with a compact, labelled undo icon and touch-friendly spacing.
- Watch and muster presets use matching duotone scales, clan group and crossed-out clan icons alongside concise localized labels.
- Grain store placement now follows the growing camp footprint, starts on a suggested clear tile, matches the snapped preview, and shows the rejection reason and a touch Cancel control.
- Court at the City Gate keeps the ruling and leave-hearing buttons side by side at phone widths, with accessible wrapping labels and a centred return at adjournment.
- Fixed large outpost roster initialization and crowded named encounter availability, added transparent roster images from existing models, and verified six named tactical result/replay/settlement paths.
- Added separate v9 Pages, Chrome and Facebook preview build/test commands; 359 game tests passed. V9 now builds to root dist; v8 is retained. See [final local QA](FINAL_0_9_QA.md) for remaining acceptance gates.

## 0.8.0 — development milestone started (23 December 2026)

- Created active v8 development source from the 0.7.0 baseline; retain v7 as comparison/rollback.
- Begin the [0.8 acceptance plan](../docs/MANNA_0_8_ACCEPTANCE.md), covering biblical and geographical review, all four locale catalogues, journey progression, resource and defense balance, saves and manual/physical-device verification.
- No 0.8 release acceptance or public deployment is implied. Record implementation changes and actual verification in this section as work finishes.

- Active package/runtime/landing metadata is 0.8.0. Root build, terrain editor, QA tools and distribution packaging select v8. Pages CI runs game tests and validates the generated entry point before uploading; no deployment performed.
- Initial B08-01 review ledger: [JSON](../docs/v8-review-ledger.json), [CSV](../docs/v8-review-ledger.csv), generated by `npm run review:ledger`. Tracks sources, actual game gates, uncertainty, editorial findings and correction evidence.
- Collection History now includes dusk supply balance (food and water demand, consumed, shortfall and most recent post-meal reserve; exact food/water/wood/stone balances per period). It records real meals separately from gross deliveries; missing earlier records remain unknown. 
- All 326 game tests, 19 viewer tests, four Facebook tests, local package validations, six campaign fixtures and responsive supply-history DOM check passed.

- Integrated nine supplementary Numbers 33 camp dossiers into the active route registry, retaining the existing 35 runtime orders and eight landmark IDs. All 42 atlas entries have a precise passage reference and readable context when revealed. Named camp rests are recorded by stable ID rather than inferred from story progress; undated stops appear in a chronology group, not on invented historical days. The earlier scouting landmark at Kadesh cannot substitute for the late Numbers 33 return. [Numbers 33 (KJV)](https://ebible.org/eng-kjv2006/NUM33.htm) is the controlling itinerary; coordinates remain illustrative.

- Added an expandable Biblical timing and passages card to story decisions and saved Chronicle entries, with all 66 stories linked in EN/ES/HE/AR. Distinguish the compressed game calendar from stated dates, narrative sequence and uncertain historical timing; the law-restatement story now cites Deuteronomy 5–26 rather than chapters 5–6 only. [Chronology QA](BIBLICAL_CHRONOLOGY_QA.md).

- Expanded ten practical leadership dilemmas (Rephidim, Sinai preparation, first tablets, Moses' radiant face, sanctuary preparation and raising, seventy elders, Miriam's death, second census and Joshua's appointment). There are now 23 practical dilemmas with 54 non-dominated benefit/cost choices, localized in all four languages. Forecasts show signed morale, health and faith changes; actual bounded outcomes remain separate. Original answer IDs and their explanations are retained for old saves. Historical outcomes, water relief and event dates remain fixed.

## Inherited 0.7.0 change history

The following entries describe earlier work copied from v7; they are not newly delivered 0.8 features.

- Placement checks now cover the entire dry, level footprint of campfires, tents, pens, camp props and constructed pieces. Procedural hearths and folds have no unsafe fallback; the camp hearth is re-sited during relocation.

- The Journey chart reveals numbered stops only up to the campaign’s current story milestone. Physical geography remains visible, future route segments and list entries remain hidden, and actual visits retain their own status.

- The full Journey route uses an offline regional extract of Natural Earth 1:50m land, lakes and rivers. It shows the actual modern coastline of Egypt, the Sinai peninsula, both Red Sea gulfs, the Dead Sea and Jordan/Nile rivers, with a labelled proposed Sinai site for each hypothesis. No modern political borders or reservoirs are drawn; geography is illustrative, not an ancient reconstruction.

- Simplified the attack field to five camera navigation controls: rotate left/right, zoom in/out, and reset view. Sound remains beside Hide orders; wind is a passive status readout. Automatic cinematic camera movement and the cosmetic haze toggle are no longer presented on attack screens; defense retains its warning-view options.

- Battle deployment now shows high-contrast gold tiles aligned to terrain, green plus/red cross feedback on hover, and an on-field placement guide even with orders hidden. Roster previews use their own model materials and a transparent background instead of black silhouettes and opaque rectangles.

- Journey route now depicts all 42 Numbers 33 reference locations, from Rameses to the plains of Moab, on a numbered geographical chart. Switch the illustrative Saudi/Midian and Traditional Sinai routes in the map. Saved visits alone earn progress markers; the Wilderness map retains the actual camp and terrain. Map pins and list rows cross-highlight with hover/focus, display localized tooltips, support zoom/pan and fit reset, and use duotone region navigation. The legend overlays the bottom-left map corner.

- Camp and general campaign sheets use a single content scrollbar. Selecting a tribe shows its own card; All tribes still exposes the complete list. Map legend and reports flow with their content, mobile tribe selectors avoid sideways scrolling, and story choices stay with the narrative. Removed manual wood/stone gathering controls and shortcuts from the campaign; assigned crews gather supplies instead.

- Expanded the four promotional trailers to 28 seconds with staggered animated feature headlines, readable subtitles, and side callouts explaining survival, daily duties, the journey, decisions, Torah cases and defence. End cards remain free of URLs and mock install controls.

- Completed Spanish, Hebrew and Arabic trailers and screenshot galleries using real localized v7 game captures. All four trailers have clean title cards without hard-coded URLs or simulated install buttons. Corrected the Arabic raid and sanctuary preparation strings and localized tactical encounter title construction.

- Recut the English promotional trailer to 24 seconds using eight genuine v7 gameplay and UI screenshots, the current logo, concise feature captions, and the original synthesized music motif. Reusable scene data and renderer prepared for Spanish, Hebrew and Arabic trailers.

- Added eleven authentic v7 screenshot previews with swipe, arrow, keyboard and dot navigation, plus language-specific PWA manifests for English, Spanish, Hebrew and Arabic. Installed game URLs explicitly select the language, skipping the landing page.

- Illustrated root landing with the original MANNA logo, gameplay screenshot, and four localized pages; web releases launch the game at `game.html`. Title-screen language selector removed (Settings remains available). Existing direct-play links, shared journeys, offline installation and packaged versions remain supported.

## v0.7.0 — v7 development build (22 December 2026)

- **Localized social sharing:** game, promotional landing and all four language versions include native sharing, Facebook and X links; dedicated portrait pages and six localized screenshot-based cards provide static language-specific metadata. Sharing follows the current language and viewport, and does not post automatically.

- **Hebrew and Arabic responsive polish (23 December):** native RTL tribe/guide selection replaces sideways phone tabs; the all-tribes summary uses labelled cards without dropping fields. Court progress and verdicts wrap naturally, guard companies have larger controls, Settings tabs fit two columns, and HUD numbers and directional arrows follow the intended reading order without changing the compass.
- **Four-language launch:** English, Spanish, Hebrew and Arabic have equal-size promotional language cards, localized information pages and a start-screen language selector synchronized with Settings.

- Promoted `v7/` to the active game source, retaining v6 as the prior release. The in-game version, structured metadata, package versions and application distribution now identify **0.7.0**.
- The default development, test, terrain authoring and production build workflows use v7. The public game remains at the site root (`dist/`), with Chrome and Facebook builds generated from the same source.
- Carries forward the playable raid council, staffed defense upgrades, campaign damage, bilingual content and existing browser save compatibility from 0.6.0.
- **Muster supply charts without a CDN:** collection history in the muster screens is now rendered with a bundled (vendored) Chart.js build, so the resource and period cards draw offline and inside Facebook Instant Games; the legacy CSS-bar fallback remains for safety.
- **Siege pacing:** removed the "Advance all" shortcut from the siege council so each weekly stage is chosen deliberately.
- **Location 3D viewer — wider world:** the neighbourhood ring terrain now reads the real 108×108 terrain atlas far beyond the sculpting window, with water aprons and corner fills so the sea runs out past the tile edge in every direction; grid labels and the Sinai pillar follow the same wide-area atlas.
- **Location 3D viewer — shore fix:** sea tint is now gated on actual submersion instead of a blended water threshold, so the teal no longer bleeds up coastal slopes and beaches; shorelines fade from wet sand through shallows to deep water.
- **Location 3D viewer — navigation:** the redundant pan arrow buttons were removed (the pan tool and shift-drag already cover panning), and previous/next location buttons now sit beside "Hide panels", stepping through locations in canonical Numbers 33 order while keeping the current view mode.
- **Mobile polish:** the daily roles HUD sits half-width side by side, sheet overlays keep a stable gutter so the scrollbar no longer squeezes panel content, and story effect chips span the full panel width on small screens.
- **Share/install controls:** the icon buttons now carry intrinsic SVG sizes so they always render at their intended 44×44 px touch targets, even when the browser serves a cached stylesheet.

- Added the standalone `examples/dialogue-review.html` authoring tool: grouped dialogues, all 1,914 court variants, 147 story choices, bilingual answer feedback, source text search, year/month timeline and observed repeat frequency from a controlled 40-year test. Regenerated with `npm run review:dialogues`. No gameplay or save data is changed.

- Tribe dossiers now name the selected tribe in the heading, hide inactive panels explicitly, and preview actual capped costs and effects before confirming food aid, flock purchase, blessing or representative actions. Receipts show before/after values and save the settlement; Spanish treasury and representative sentences use complete translated templates.

- Morning muster Camp needs cards use full-width, independently wrapping status rows. Long Spanish labels and enlarged text no longer squeeze the defence status into a narrow column; phone cards stack in a single column.

- Redesigned Projected Stores as a responsive duotone resource dashboard, with essentials first, current/incoming/dusk values, plain-language status and shortage accents; collection priorities, history charts and construction options share the resource motifs. Forecast calculations and history remain unchanged.

- Night/monthly quick raid results use four clearly labeled, duotone icon groups for losses, returned goods, defence costs, and damage/casualties. Actual nonzero effects are emphasised, zero outcomes remain visible, and the prominent Return to camp control preserves the clock pause.

- Camp overview starts the tribe menu directly below its tabs, with the compact icon-based population/condition dashboard and Assign Work control alongside it. Mobile uses a native tribe selector rather than squeezing thirteen menu items; selecting a tribe scrolls its card list without moving the whole panel.

- Consolidated desktop muster role totals into the six selectable column headers. One selected column receives a gold highlight and an inline explanation of crew count, forecast/faith and purpose. Mobile role cards retain bulk controls and now include each output; the projected attack host remains visible without duplicate selector chips.

- War council presents the assigned host and required enemy strength in separate icon cards, conditional flock/silver/faith rewards in a dedicated strip, and no-army/Sabbath advice in distinct callouts. Inquire, Muster and Staff use duotone icons; a single Withdraw footer retains its original action.

- The Defend tool dock now has individual duotone SVG artwork for tower, sentry, upgrade, repair, coverage and watch, with the two placeable structures visually distinguished and icons preserved across language changes.

- The raid alarm briefing now uses distinct duotone headings for the paused clock, prior losses, companies, watch/tribute choices, raider approach, towers, covered/weak sides and camp stores. Warning rows are highlighted and the two actions share the available width; narrow screens stack the cards. Raid mechanics and costs are unchanged.

- **Bilingual editorial QA:** reviewed 2,554 paired UI entries, all 66 story events and 40 annual summaries, rewrote all 35 location and six foe lore articles, and improved shared judgement prompts, authored cases and selected verdict rationales. Fixed incorrect or unsupported biblical details, preserved scene geometry, gameplay effects, IDs and saved hearings, and separated paraphrases from direct quotes. Reconciled conflicting locale values and corrected the Spanish-first English catalogue load. Verified the 613 bilingual Mosaic-law excerpt pairs and complete active tribe/Exodus 13:21 quotations against documented Bible sources; see [Scripture QA](SCRIPTURE_QA.md).

- **Text review tool:** `examples/text-qa.html` is a searchable offline English/Spanish inventory with source provenance, Scripture comparison links, review flags, notes, proposed wording and JSON/CSV export/import. Regenerate with `npm run review:text`; existing dialogue timeline regenerated.

- **Final bilingual consistency pass:** removed two non-text catalogue artefacts, localized the court rank and status separately, translated procedural tribal/place names and crew-assignment tooltips, replaced split possessive phrases in plan copy with complete sentences, and clarified shortage, construction, attack and watch terminology. Added regression coverage for conditional translation calls, placeholders, encoding and court name translation.

## v0.6.0 — v6 development build


- **Playable raid council:** the campaign clock freezes on both monthly and night raid alarms. Staffed outer defenses raise an earlier alarm; an exposed late alarm removes real flocks and supplies once, and the lost goods are already held by the raider camp. Choose the standing watch, commit additional available Watch companies or pay tribute. No unassigned or already stationed companies can be mobilised twice.
- **Defense progression:** sentry posts begin free and upgrade with 4 wood then 2 stone (up to three 100-man companies). Watchtowers begin with 6 wood and subsequently cost 4 wood, 4 stone, and 4 wood plus 4 stone (up to four companies). Staffed levels increase warning range and strength; unstaffed posts provide no active protection.
- **Tactical raids:** actual observed raiding bands determine squad count and approach. Warning distance sets the ready reserve; late detection and insufficient staffing severely limit resistance. The field has active fire spreading, water carriers, fleeing raiders and camp ruins. The result lists supplies lost before and during the raid, recoverable plunder, souls lost, destroyed pens, tents and stores, plus defense damage. Exposed stock scales with raid size; burned or scattered stock cannot be recovered. Destroyed player-built structures and tribal tent footprints carry back into the camp and saves; a new camp establishes new pitches. English and Spanish feedback.

- Resource-led relocation now prioritizes exhausted water sources; wood is an optional reason only when local and stored timber are exhausted. Stone depletion affects construction, never requires a camp move. The UI distinguishes uncollected local sources from gathered stock and explains renewable manna days. Only watchtowers and sentry posts require stone. New defences spend actual stock only when placed; stored defences redeploy free. Added a clear muster-to-Defend shortcut and transfer of retained tribal stone to camp.
- Offensive muster is bounded by confirmed Watch/military crew duties, each tribe’s remaining fighting levy and Levi’s exclusion. Zero assigned Watch crews means no voluntary attack. Muster selects whole 100-man companies, including the standing watch; individual casualties and historical saved headcounts remain intact. A confirmed voluntary Sabbath attack costs up to 20 morale and 12 health points per tribe, plus up to four newly ill citizens. New tower/sentry construction on an acknowledged Sabbath requires confirmation and applies the same plague (health and illness) consequence. Cancelling, invalid placements, already-paid redeployment, repair, and defensive responses carry no penalty.

- Expanded the story outcome and Chronicle with 181 bilingual explanations covering all 147 current choices and 34 retired choice IDs. The outcome now explains why the selected leadership decision affects morale, health and faith, clearly distinguishes the simulated camp response from the biblical account, and retains actual capped historical effects.

- Centered the Journey Ends message and added a failure debrief with final survival or weekly condition scores, recorded causes of wellbeing damage over the last seven days, and specific prevention advice. Corrected weekly report before/after snapshots and preserved a bounded health-loss history in saves; older saves never invent unrecorded causes. EN/ES and optional read-aloud supported.

- Reworked 13 practical story events with 34 genuinely mixed benefit/cost choices, bilingual forecasts and actual clamped outcome feedback. Kept clear biblical moral decisions and all legacy recorded choices intact. Eight authored civil Judgement topics now distinguish practical camp consequences (energy, health or morale) from the scriptural legal verdict; those effects apply once at adjournment. Camp elder discipline now reports actual faith, health and energy changes.

- Added 30 bilingual Judgement scenarios covering the five personal battle exemptions of Deuteronomy 20:5–8 and 24:5 (valid and nonqualifying claims, three fact patterns each). Cases unlock with law restatement, and one is featured in the first eligible new court sitting if the player has not encountered one. Correct/incorrect explanations avoid invented punishments. The original 613-law register and saved hearings are unchanged.

- Recorded actual battle spoils and recovered goods in a separate save-safe daily collection ledger. Individual tribe assignment and dossier panels show today/recorded journey receipts and current silver/flocks; Collection history shows camp/tribal silver, flocks and recovery totals by tribe and selected period. The ledger never re-grants goods or mislabels recoveries as new harvests; prior undocumented battles are not inferred.

- Standardized Share, Facebook, X and Install controls to matching 44×44px touch targets.
- Added bilingual tactical battle reports showing exact manna, silver, flocks gained/recovered/lost, camp/tribal silver split and souls lost before Return to camp. Reports are read-only until settlement. Named loot is apportioned as whole units without rounding away small rewards, and tactical losses never exceed mustered troops. Mobile outcome panels have more room to show the full breakdown.

- Fixed recurring missing horizon textures: all 25 ground regions now carry explicit absolute-world UV coordinates and share one seamless mipmapped repeat texture, with the rock/strata shader retained as additional detail. High-performance mode and terrain streaming use the same cached texture.

- Reworked mobile morning muster: native tribe selector, single-column role assignments, all-tribes +/− applying one crew per eligible tribe without exceeding caps or bypassing story/Levi rules. Projected stores and expanded historical values become stacked resource/period cards; charts fill one column. Desktop tables remain unchanged.

- Added browser-local 100%, 120% and 140% panel text sizing and optional bilingual read-aloud with normal/slow speech and a voice preview. Narration follows displayed story and court content, never starts automatically, stops on panel changes and honors master mute. Device voice availability varies.

- Added persistent gold mobile scroll cues for overflowing panels and horizontal tabs, with native touch scrolling unchanged.
- Added real gameplay screenshot share cards (desktop landscape and mobile portrait), canonical search metadata, sitemap, Facebook/X links and an installable offline web app with bundled fonts, icons and complete revisioned game resources.
- Moved the Egypt, crossing, overview and shared wilderness/camp map artwork into editable layered SVG files in assets/maps; live localized labels and markers are canvas overlays. The build copies edited vectors unchanged.
- Filled the wilderness, camp/foe and station-route chart panels with continuous geography at every zoom; focused labels stay within the canvas and the scale bar remains accurate. Removed per-frame redraw of the static map.
- Fixed untextured outer terrain: all 25 visible regions share the world-space sand/rock shader, with matched colour and normals where high- and low-detail terrain meet. Textures stay anchored when the map streams.
- Added shared graduated mountain foothills and source-linked illustrative summits for Sinai/Horeb, Mount Hor and Mount Nebo. Natural slopes also extends manual mountains without erasing hand-edited cells. All default authored terrain exports share the same absolute profile.
- Fixed terrain edge and cliff-face brush picking across all 25 regions; clipped the editor to a finite cutaway with no sea or ground beyond the editable boundary. Unified the camp height mesh to eliminate internal seams, hid grid guides while sculpting, and filled skipped cells during fast brush drags. Legacy terrain exports remain compatible.
- Synchronized the isometric and 3D location terrain editors using the same full 40 × 40 elevation/biome grid. Added working 3D sculpt and paint controls, compatible stroke-only imports and a loopback editor with explicit export/apply to the local game.

- Expanded Journey with contextual next-step guidance, direct stores/construction shortcuts, a seven-day provisioning challenge, optional new shelter/pen/guard construction tasks and a recent shortage review. No new rewards or early story unlocks; completion is based on actual recorded actions.

- Added Collection priority in Projected Stores. Preview and apply one crew change at a time, with before/after stock totals and protection for food, water and the next Sabbath meal.

- Weekly raid penalties now track the share of food or flocks lost rather than the raw unit count. Repeated defeats remain dangerous. Exact combat allocations and partial recovery preserve actual quantities and prevent duplicate recovery.
- Healthy weeks restore water and wellbeing; flock births taper as herds approach capacity, while pens increase it. Fixed missing weekly condition values in older saves.

- Expanded the visible terrain window to 5×5 regions with an affordable, geography-aware outer ring, wider camera bounds and unchanged 3×3 active simulation and saves. The terrain importer now accepts the viewer’s 0–8 sculpted elevations and validated dry biome paint metadata.
- Added the Journey objective panel: live camp and landmark requirements, progress and recent actual completions, with bilingual feedback at station arrivals and successful daily provisioning. Existing gameplay rewards are unchanged.

- Isolated Manna’s offline asset cache from sibling GitHub Pages projects, restricted cache reads to the current Manna release, and included worker changes in the build revision. Saved games and other applications’ caches are preserved.

- Promoted v6 to the default project and exported the game directly to `dist/`, preserving v5 source and save compatibility.
- Localized mission banners, station panels, trials, tribal controls, monthly reports and the map’s historical articles in Spanish.
- Audited the Spanish UI catalogue and live panel copy; fixed terrain legend, tactical units and orders, weekly outcome notes, resource pop-ups, save notices, tooltips and fullscreen/settings labels. The game now waits for the selected locale before dynamic UI boot.
- Right-aligned the mini clock on the manna row across expanded and collapsed HUD layouts.
- Corrected the early journey: Day 1 prepares departure, playable landmark tasks unlock in narrative order (crossing day 2, Marah day 3, Elim day 4, wilderness of Sin day 8, Rephidim day 11 and Sinai day 15). Legacy saves retain genuine recorded visits, and future landmarks cannot be claimed prematurely.
- Introduced finite departure provisions for the first week. Manna begins only after its story event (day 8), and the Sabbath manna mechanic follows its own event (day 9); carried provisions do not spoil.
- Court sessions and annual judges unlock after Jethro (day 14); the campaign case pool grows only when the controlling scripture has been introduced. Legacy eligible hearings keep their saved case order.
- The central camp develops from assembly area to sanctuary preparations and completed Tabernacle (day 85). Priesthood/Levi blessing unlocks after consecration (day 86), and population labels switch from estimated to counted after the first census (day 92).
- Added persistent collection history, 40 bilingual yearly Chronicle summaries and story-aligned tactical unlocks.
- Added the Locations Viewer v3 authoring workflow for geography-locked terrain, voxel elevation edits and validated scene imports.
- Added full-panel illustrated, high-DPI maps with circular region navigation and revealed camp history, plus persistent Traditional Sinai / Saudi–Midian cartographic settings (Saudi–Midian default).
- Organised the terrain scenes by region and restored single-scene and all-scene exports. Added the nine previously missing Numbers 33 waypoints to the editor (66 total scenes, including the full 42-station itinerary); existing simulation halt order and saves remain unchanged.

## v2.5.0 — Story Chronicle (development)

- Added Collection history in Projected Stores: actual manna, water, wood, stone and wool crew yields, daily/monthly/yearly charts and exact values. History persists with the campaign and never invents pre-upgrade collection data.

- Expanded all 66 English and Spanish introductions to 70–130 words, with a distinct leadership question for each milestone, chapter headings and themed duotone artwork. Added 14 alternative leadership responses (147 choices total) without altering existing IDs, dates or effects.
- Fixed keyboard navigation in story decisions and a missing monthly tracking variable in weekly campaign resolution. The monthly report now opens court first and queues the battle until the court closes. A pre-Chronicle save is retained in a dedicated slot and can be exported through Settings → Export / Import. Added checks for plan alignment, every choice, migration and weekly transition.

- Added 66 ordered narrative decisions over the 40-year calendar, separated gameplay data from English/Spanish text in `locales/events`, and added a Camp Chronicle.
- Story decisions affect existing unrest, tribal health and faith, with save migration, outcome persistence and one-time relief; final victory is no longer bound to arriving at a station.
- Kept fragments as a locale-independent extraction worksheet. Browser and balance verification remain outstanding.


- For crew-only collection, one crew now yields one resource unit normally (manna doubles on the sixth day and is absent on the Sabbath; court modifiers still apply). Default deliveries go to the camp unless a player sets a household contribution.

- Crew deliveries now update Gathered today immediately when the player confirms muster, with save-compatible protection against duplicate daily delivery. Fixed a translation collision in tribe rebellion notices.

- Campaign resource gathering is controlled by tribal crew assignments. Local water, wood and stone are finite, saved with the journey and renewed at a fresh camp. Dry sources cause falling morale; muster offers a move or one prayer for fresh water per halt. Manual gathering remains in the existing challenge trials.

- Fixed a siege render-loop translation variable collision that prevented battle rendering. Court stages, petition evidence, warnings and actions now use scalable duotone icons.

- Morning Muster food warnings show actual expected harvest, stores, daily target and the number of additional crews needed; the forecast now uses the same modified yield as dusk.

- The defend dock now deals only with defenses: watchtowers and sentry posts, repair, protection rings (always shown while the dock is open — read the defensive boundaries as the camp grows) and the watch. Grain stores, pens and tents are built from the Camp panel and tribe cards; the battle decides their field spots.
- Camps settle on a broad open plain (radius 8.5, up from 5.6) around their oasis: flatten no longer dries up ponds inside the campsite, so springs and pools survive as the water the camp rings.

- Raiders steal silver alongside manna and flocks. Every watchtower and sentry post built cuts what raiders can carry off (manna, silver and failed-defense losses). A raid the camp loses ties silver into the raider camp, and the recovery raid brings it home.
- Mustered tribal defenses against a perimeter raid now fight as a watchable tactical battle — the real camp layout, stores and deployed defenders on the field — instead of a dice roll.

- The camp starts with ten tent pitches per tribe. The Tabernacle court has a level apron, equal rear and side clearances, and an open approach to the east entrance.

v5 uses authored camp tents, market stalls, towers and Tabernacle assets. Raider outposts use open camp layouts, while Arad, Heshbon and Edrei use fortified layouts with authored gates and masonry.

- Morning Muster separates tribes, camp needs and projected stores. Tribes can split their full harvest with the camp. Defend keeps its tools beside the field, and new journeys start with materials for a watchtower.

- Muster reports actual wood and stone stocks and committed deliveries. Flocks supply wool, and tents require wood and wool. Tribe muster pages separate crew assignments from cases before the elders.

- The City Gate guides players from reading a petition to choosing a ruling and reviewing the verdict. A searchable 613-entry Torah reference index, new disputes and unrest from unheard cases are integrated into the court.

- The Journey flags tribes at risk and spells out the costs, benefits and blockers for each aid action.

- Campaign panels and battlefield orders keep their header and footer visible while the content scrolls.

- Morning Muster uses a compact overview and a fixed confirmation footer. Siege squads route toward the actual objective and avoid impassable steps.

- Morning Muster links red case counts to the elders’ actions and uses current cases even when an earlier monthly report exists.

- Raid muster shows what provisions are missing and offers the free Moses defense directly.

- Victories keep the battle window open on an outcome panel — "Victory" or "Defeat" with an explicit "The attack succeeded / failed" verdict — until the player chooses Return to camp; only then do spoils apply and the camp resume. The camp stays paused throughout the battle.
- Defeats show a battle report and wait for Return to camp. The battlefield HUD shows the time remaining.

- Battlefield view controls use icons and share the main scene’s gold button styling.

- Battle status and recent events now appear on the battlefield and stay visible when orders are hidden.

- Tribe cards in Camp open crew assignments or preselect the tribe for shelter and pen construction.

- Versioned classic scripts prevent stale cached handlers from leaving new controls such as the Camp tabs unresponsive.

- Camp opens on Overview. Building, material gathering and blueprints have their own Build and organise tab.

- Monthly raids open straight into tactical defense with the standing watch, 3D unit cards and marked deployment tiles. Sentry posts spot raiders, watchtowers fire on them, and both stay in place between weeks.

- Attack targets offer Moses’ counsel and direct deployment from the map, with custom muster available. The battlefield uses the campaign palette, sampled terrain, detailed settlements, 3D troop previews and gold entry tiles.

- Morning muster includes stone crews, tribal material contributions and daily building forecasts. Retained materials fund household tents and pens. Heavy levies raise unrest and can pause growth. The camp can place pens and grain stores.

- Camp focuses on shelter, supplies, work and layout. Watchtower and sentry post placement, repair and protection live in Defend, with a shortcut from Camp.

- The main map opens on a station route with the travelled path, the pillar’s next stop and all station statuses. Select a marker or a station row to inspect it.

- The world view has an explicit drag-pan tool. Defend opens a camp menu for placement, repairs, protection ranges and troop assignments. Damage to deployed defenses carries back from tactical raids.

- The daily muster can fill individual shortfalls from idle crews and updates its recommendations as the player assigns work.

- City Gate places Deliver Judgement and Adjourn the Court beside Return to the Camp, with shared dividers and readable button hover states. The active footer stage keeps its gold background on hover.

- City Gate walkthrough hint buttons and ruling titles retain readable light text on dark surfaces.

- Egypt and the Red Sea Crossing use finer isometric relief with marked landmarks and routes. Every map view has a colour legend.
- Tribe profiles omit the emblem caption when it repeats the epithet.

- Opening Attack adds two small practice raider camps near each available wilderness station, with a lightweight tactical encounter.

- The attack map distinguishes foe camps, fortified cities and peaceful passage. Moses’ inquiry precedes muster, and saves retain all active foe locations.

- Attack opens the wilderness map with all active foe camps and a target selector. The map explains when no target is available.

- The survival HUD keeps a fixed width while the countdown updates.

- The wilderness map legend sits in a vertical overlay on the left edge of the chart.

- Camp construction shows material shortfalls and free stored defenses beside each structure, with direct gathering controls and optional layout tools.

- The survival HUD chevron responds to pointer input and can be toggled with Space when focused.

- Gold diamond dividers sit beneath main panel headings and above primary action and Return buttons.

## Unreleased — Exodus journey map

- The journey map opens on an isometric overview of Egypt, the Red Sea Crossing and the wilderness. The region menu opens close-ups, and the wilderness menu centres the relief on the selected station or camp.

## Unreleased — Court at the gate: the ladder, the rail, the stage (and how the map wears its brand)

- **Judgement at the gate grows harder as the years pass** — the court's
  difficulty is no longer asked of the player. Years 1–2 hear the casual
  bench (renown ×0.75), years 3–4 the scholar, years 5–6 the elder, and
  from the seventh year the shofet himself (renown ×1.25). The gate's
  cover shows the sitting's standing as a quiet chip ("Difficulty Elder of
  the Gate · renown ×1.25") instead of a picker, and the ladder is
  computed from the journey's month count each time the court convenes
  (`courtDifficulty` in `js/game/08-trials.js`; the walkthrough applies
  `difficultyFor` before every sitting in `city-gate/js/walkthrough.js`).
- **The 1·2·3·4 rail now walks**: Assemble can go straight to the bench,
  and after a verdict the rail opens the standing judgement and the
  adjourned summary directly (spans carry titles, `can-go` hover, and a
  `railCan` guard). The click follower is bound at document level so
  neither redraws nor floating banners can swallow it
  (`city-gate/js/walkthrough.js`).
- **The stage buttons answer from any open panel.** Attack/Defend (and the
  other stage letters) used to do nothing while a panel held the mode;
  they now close whatever is open (map, gate, report, muster…) and act.
  Defend with no raiders now raises the monthly watch through the tribal
  muster instead of a silent shrug; Attack with no foe at the tents opens
  the wilderness map on the nearest foe's dossier. (`stageLeaveMode` in
  `js/game/16-input.js`; `openSetWatch` in `js/game/19-muster.js`.)
- **"Return to the camp" keeps its place but loses its crown** — the
  gate-court's exit is a small quiet pill, not the gold-primary platter
  that shouted over the verdict (`.gate-close` in `css/tokens.css`).
- **The wilderness map reads side-by-side**: the relief chart sits left
  with its legend beneath, the tapped station's story card sits right, and
  a long dossier scrolls inside its own card — the sheet no longer forces
  a page scroll on a normal desktop. Narrow screens (≤860px) stack as
  before, and the sheet's only button is a small centred "Return" rather
  than a full-width platter. (`.map-sheet`/`.map-body` in `css/tokens.css`;
  structure in `index.html`.)
- **A proper face for the game**: the favicon is redrawn as the pillar of
  fire over the night sky — an SVG master (`favicon.svg`) plus a fresh
  three-size `favicon.ico` and a real `apple-touch-icon.png` (no longer
  the old relic). Social links now point share cards at a designed
  1200×630 `og-card.png` (pillar of fire, MANNA, tagline) instead of a
  stretched photograph, with image type, dimensions and alt text on both
  the OpenGraph and Twitter tags. The build ships the new assets
  (`vite.config.js` copy list).

## Unreleased — Tribal muster: choose the troops each tribe sends; mobile HUD fixes

- **Attack and Defend now open a tribal muster popup** that lets the player
  choose, tribe by tribe, how many fighting men go to war (or hold the camp).
  Levi sits the levy out (Numbers 1:47-49). The committed host is remembered
  and offered again next time, and what the tribes commit is what fields:
  fewer men committed means fewer tactical squads in the siege battle, and
  battle casualties fall on the tribes that marched, in the share they sent.
  - **Choose the foe from the map panel**: foe camps of Israel's named
    enemies are pinned on the wilderness map as red tents; tapping one shows
    its dossier (scripture, men needed, spoils) with a "Muster the army"
    button that opens the war council and then the tribal muster ("Send the
    army" / "Moses & the staff" — the odds shown update with what is
    committed). Quick fills: Even share / All tribes / None; Esc closes just
    the popup. (`js/game/19-muster.js`; map pins and dossier in
    `js/game/15-hud.js`; reserve scaling and muster-linked casualties in
    `js/game/06-encounters.js`.)
  - **Defend the camp by tribal levy too**: the monthly raid's briefing now
    leads to "Set the watch" where each tribe's defenders are chosen before
    the trumpet sounds; the night-raid panel has a "Troops from each tribe"
    card open the same popup, with the defense chance and provision costs
    shown live for the mustered host.
- **The HUD's circle buttons stand in a column on the right on small
  screens** (≤820px: 44px buttons from under the compass panel; ≤560px:
  40px buttons) instead of a row that ran over the survival card; wide
  screens keep the row. (`css/base.css` media blocks.)
- **The survival card minimises and maximises**: a round chevron in the
  card's top-right folds the details (vitals row and waterskin) away to a
  compact date-and-manna strip, and shows them again with a tap. When
  open, the details scroll inside a bounded column (about 42dvh) so the
  card can never bury the field, and "Gathered today" rides up under the
  compact card while it is minimised. The choice is remembered between
  visits (localStorage, like the key bindings) and the chevron carries
  aria-expanded/titles for accessibility. (`hudCollapse`/`hudDetails` in
  `index.html`; `wireHudCollapse` + `stackDailyHud` in `js/game/15-hud.js`;
  `.hud-collapse`/`.hud-details` in `css/base.css`.)

- **Fallen watchtowers keep their wreck on the battlefield**: when a tower is
  destroyed in a siege battle it now draws its own ruin instead of the generic
  rubble blob — a cracked one-storey stump, masonry scattered around the
  scorch mark, and the crown with its snapped pennant lying beside it. The
  wreck settles over about a second (blocks rain down as the dust clears),
  the shape is seeded per tower so it never flickers between frames, and
  stone towers (Stonehold) rubble in their lighter masonry colours.
  (`drawTowerRuin` in `js/siege.js`; buildings record `rs`/`deadT` when they
  fall.)

- **The journey now hands Moses a quest**: every new game, every station
  advance and every loaded journey opens a dismissable "A quest is given to
  Moses" banner naming the destination ("Go up to Mount Sinai"), the trial
  that gives it purpose, and the distance and bearing. The journey HUD's
  kicker reads "Current quest · the Pillar leads to". (`showQuest` in
  `index.html`; the Three.js-side `JourneyManager` offshoot keeps its own
  objective text.)
- **Tapping a tribe in the judge screen jumps to that tribe's window** instead
  of leaving the reader looking at the list they just tapped: after the
  detail panel renders, `#musterDetail` is scrolled to the top of the
  overlay's sheet (smooth), and returning to "All tribes" scrolls back to the
  overview grid.
- **`js/weekly.js` is added to the Vite copy list**, so the built game no
  longer requests a 404 for it (the source tree always had it).

## Stage menu: the footer becomes five stages of leadership; minimap removed

- **Save/load no longer crashes when the weekly system is missing**: if
  `js/weekly.js` failed to load (`MannaWeekly undefined`) or an old save has no
  weekly data, the journey resumes with a fresh weekly state instead of
  throwing `ReferenceError: MannaWeekly is not defined` in `applySaveData`.
  New-game, save and week-resolution paths are guarded the same way.

- **Boot loader**: the first paint of the page now shows a themed loading card
  (MANNA title, animated bar, "Gathering the camp…") until `window.load` or a
  12s fallback, so the parse/compile delay before `boot()` no longer reads as a
  blank screen (`#bootLoader` markup early in `<body>`, dismissed by
  `dismissBootLoader()`).
- **The Wilderness-trials button is gone from the start screen**; the trials
  remain reachable from the pause panel (`pauseTrials`).

- **The judge panel matches the other sheets** (`city-gate/js/walkthrough.js`):
  the gate court's embedded walkthrough CSS now uses the game's sheet look —
  gold-dim Cinzel kicker, 22px Cinzel step headings, 14px/1.5 body copy with
  the sheet's parchment text colour, and 13px Cinzel buttons with the same
  padding rhythm instead of the smaller grey-styled local variant.

- **The footer is now a stage menu** (`#stageMenu`): Journey (walk as Moses,
  visit Mt Sinai), Camp (tents, watch towers, sentry posts), Judge (the gate
  court), plus Battle and Defend buttons that only appear when a foe of Israel
  stands at hand or raiders are in the camp — and pulse urgently then. The old
  dual rows (actions bar + floating build & gather bar) are gone; the Camp
  panel's Build section and the 4-8 keys still drive placement, and the
  contextual E action covers drawing, gathering, counselling and war councils.
  New `setStage()`/`updateStageMenu()`/`currentStage()` in the inline script;
  the lit stage follows the live game state every frame.
- **Judge is a first-class stage**: a menu button and a remappable `J` key open
  the gate court directly (previously reachable only after the monthly report
  or from the pause menu).
- **The Land-of-the-journey minimap is removed**: the `#miniMap` panel, its
  grid rendering (`renderMiniMap()`) and its CSS are gone; the wilderness map
  (M) remains the one map of the journey.
- Version bumped to 2.4.0.

## Unreleased — Tactical siege battles: monthly raids, raider camps and the six wilderness battles

- **Battles are now fought, not rolled**: the war council's "Send the army" and
  every monthly raid open a tactical battle field (new `js/siege.js`, ported
  from the desert-siege example): squads deploy from reserve points and reach
  a per-type stance, raiders loot the granaries and flock pens and flee the
  field with what they carry, fire spreads with the wind, watchtowers warn and
  volley, spike trenches slow the foe.
- **The camp is raided each month** for grain and flocks; losses are real
  (manna and livestock carved from the stores, casualties across the tribes,
  raid log and monthly-report tracking kept). What they steal waits in a
  raider camp — a live **Raider camp** chip lets the player raid them back and
  recover everything on victory.
- **The six wilderness battles (map_03 dossier) trigger on schedule**:
  Rephidim (Y1 M5), First Hormah (Y2 M5), Second Hormah/Arad (Y40 M2), Jahaz
  (Y40 M4), Edrei (Y40 M6), the War with Midian (Y40 M9). Foes that march out
  on Israel are defended at the camp; Medic assaults (Hormah, Arad, Midian)
  are attacks on the foe's city, scaled by army size. Victory pays the same
  spoils as before (including Sihon→Og chain) and defeats cost faith and men.
- Save format carries `raiderCamp`/`pendingSiegeRaid` (v4-compatible).

## Unreleased — Judgement screen: dark theme and tribal feedback

- **Judgement screen restyled to the dark app theme**: the City Gate module no longer renders as a light parchment web page inside the dark court overlay. Its whole token set is remapped in `city-gate/css/city-gate.css` onto the journey's own palette — the sheet gradient, gold primary buttons and pills, parchment text surfaces, green blessings and crimson penalties on dark panels — with Cinzel headings/labels and EB Garamond reading text matching the rest of the HUD.
- **Court scoring feeds tribal goodwill and unrest**: `applyGateResult()` now reckons each petition's effect on every tribe — righteous rulings ease unrest (−5 each), flawed rulings stir it (+6 each) — and the session's lean moves tribal goodwill one step (mostly righteous +1, mostly flawed −1, tied holds). The muster's aid actions previously were the only goodwill source; the court is now another. The message at session close reads whether the tribes' unrest was eased or stirred. `judgement-test.html`'s "What the journey reads" mirror shows the same unrest/goodwill figures.

## Unreleased — Journey panel: map and station log

- **The Journey panel shows the map and the stations visited**: the About → The Journey tab now carries the parchment route map (same cartography as the map overlay) with the dotted journey line through every visited halt, the open leg to where the pillar now stands, camps pitched along the way, Moses' position and a "N of 8 stations reached" note. A legend distinguishes blessings received (green), the pillar's next stop (gold) and halts still ahead (hollow). Below the map, a "Stations of the journey" log lists all eight stations with their scripture references and current status.

## Unreleased — Judgement test bench, performance controls, dune & pillar VFX

- **Judgement test bench** (`judgement-test.html`): a standalone page that boots the game's own City Gate module with the same options and the same `applyGateResult` feedback math as the campaign, so the court day can be tested without playing. Court round/petition count/difficulty are selectable, and a “What the journey reads” panel mirrors the Standing → faith, renown → score, band → harvest/treasury feedback. The stale embedded module (`city-gate/fragment.js`, css, js, `data/bundle.js`) was rebuilt from `examples/judgements/city-gate`, restoring the related-law modal and the newer UI.
- **Casual difficulty**: a fourth difficulty (no timer, half-price counsel, up to three counsel stages, −25% renown) added to the gate config, rebuilt into `data/bundle.js`, and now the game's default (`scholar` remains for players who already saved a run on it).
- **Performance & animation settings** (Settings → Accessibility): an `Animations` toggle cycling Full / Quiet / Off (Off freezes the whole scene clock, HUD and walking only), and a `High performance` toggle with Auto / On / Off plus a live frame-rate readout. Auto watches the real frame rate and engages itself after two consecutive seconds below 24 fps: render resolution drops to 1×, shadows and particles are cut and overlay effects stop, with a message explaining it; it steps back down once frames recover above 34 fps.
- **Dunes** now follow the v8 example: drifted stamps that butt against cliff bases (taller, shovelled toward the rock face), mild per-dune size variation and a pale sun-bleached crest cap.
- **Pillar of Cloud & Fire** rebuilt around the v2 example's volumetric envelope: 205 puff sprites form a column with the necked base, bulged flanks and flared crown silhouette, swirling with wind and a camera-facing bias — soft cloud by day, burning additive puffs plus the shader flame shells and embers by night. High-performance mode throttles the spawn rates rather than dropping the layer.

## Unreleased — HUD hierarchy: Moses vs the camp

- **Survival vs camp split (the Moses/community balance)**: the parchment card is now Moses' survival status — date, personal manna quota, waterskin and always-visible bars for Health, Hunger, Thirst, Warmth and Energy, colouring amber when strained and red (pulsing) when critical, instead of the old alerts-only hidden panel. The bottom chip row is now the camp of Israel — souls, flocks, order, faith, wood, stone, silver, camp water, hoard, army, cover and quota — with Silver, Faith and Camp water moved out of the personal card and a small “The camp” kicker.
- **Quest tracker header**: the pillar panel now reads “Your journey · the Pillar leads to” with larger secondary text.
- **Contextual gather tools**: Fell tree and Collect rocks dim until Moses is actually near palms or boulders, so the build bar stays quiet when there is nothing to gather (the contextual E action already covers water, counsel, wood, stone and war councils).
- **Readability**: larger, brighter secondary text across the HUD (gathered-today rows, journey meta, minimap and daily titles, camp chips).
- **Muster overview on narrow screens**: the two-column tribe table now compresses its cells below 840px and stacks to one column below 780px, so role cells never push rows past their column edge (the right column and copy buttons were clipped).

## Unreleased — Panels freeze the world, muster events and rail fixes

- **UI panels stop all game animations**: a scene clock (`animT`) drives every visual animation and only advances while the open field is played. Opening the camp, muster, report, pause, map or any other overlay holds the pillar flames, campfires, torch flicker, idle bobbing, flocks, dust and camera easing perfectly still behind the dim overlay, instead of continuing to animate. Camp life no longer ticks at half speed behind panels either (`updatePeople` now runs only while playing).
- **Muster discipline events are narrative**: a case now reads as “A matter before the elders — the camp of <tribe> · morning”, with the named person, a spoken complaint (deterministic per person) and four response cards (Punish / Counsel / Assign / Forgive) each with its intent and uncertainty. The old compact “case before the judges” row is gone.
- **Muster rail layout fixes**: the camp's narrow-screen rule (`.rail-item` at a third of the rail width) no longer leaks into the muster rail — tribe rows keep their full width on phones; shields are smaller, names never overlap the case chip, the selected row gets a gold glow, and on narrow screens the rail becomes a short scrolling list above the detail.
- **Muster response buttons fixed**: the click handler matched the old `.crime-btn` class, so the new event buttons did nothing; it now matches any `button[data-offender]`.
- **Report-crash fix**: judging a case from the muster referenced an undefined `report` and threw after the verdict, freezing the UI; it now only refreshes the report panel when one exists.

## Unreleased — Walk mode keeps Moses centred

- **Walk mode centres the camera on Moses**: the walk camera target is now exactly him — any drag-pan offset (`camX`/`camY`) glides back to zero every frame while the Walk tool is active, and dragging no longer pans in walk mode (panning remains a build-mode extra). Moses therefore stays centred on screen while walking instead of drifting off-centre after a pan, a camp return or a save load.

## Unreleased — Moses un-stuck, Walk refocus, camera fixes

- **Moses could not walk at all**: every spawn path placed him on the camp centre tile, which is inside the blocked Tabernacle footprint (`K_TAB` around `CAMP`), so `canStep()` failed in all eight directions. A new `placePlayerAtCamp()` helper spots him just south of the tabernacle fence (nearest free tile via `findWalk`) and is used by new games, shared journeys, save loads (only when the saved tile is blocked), camp migrations and boot.
- **Camera refocus on Walk**: selecting the Walk tool now clears the drag-pan offset and glides the camera in close on Moses (zoom target 1.7), like the player-following camera of the previous version. Zoom now animates toward its target (`zoomT3` lerped in `cam3`) instead of snapping, and wheel/panel zooms glide too.
- **Load camera fix**: loading a save set stale tile-space pan maths (`camX = (x-y)*HW`), throwing the camera target far off the map and leaving Moses off-screen; the load now recentres the camera on him.
- Tests: **40 passing** (`npm test`), build passes.

## Unreleased — Desert Outpost world engine migration

- **WebGL world engine replaces the 2D tilemap** (from `examples/Desert Outpost_v5.html`): the game world now renders through a Three.js orthographic camera on a new `#gl` canvas layered under the existing overlay `#c`. The old `HT/WATER/TRAIL/TCOLOR/TYPE` grids, `GROUND[]` WFC ladder, `buildTerrainCanvas()`/tile textures and `renderWorld()` blitter are gone; the frame is a single `draw(dt)` path that renders the 3D scene and then draws the legacy overlay HUD (minimap, labels, pops, weather) on `#c`.
- **Procedural desert**: a 48×48 WFC-desert terrain (dune ridges, gravel flats, oases, ponds with grass and reed rings) generated per world seed, with the camp site flattened and blended into a vertex-colour ground mesh (`rebuildGround`). Station landmarks (Sinai massif, Rephidim rock, sea shore waves) stand in the world; wood/stone nodes, palms, acacias and tufts are placed as 3D meshes.
- **Graph-grammar camp build**: `build()` re-pitches the camp each month/arrival — the Tabernacle court with gold pillars, hangings and bronze altar, a tribal quarter layout (Levi inner ring, Judah/Joseph/Reuben/Dan quadrants) solved by WFC into quarter tents and merged long tents with tribe pennants and tent fires, sentry walls and watchtowers at the compass points, livestock pens with flocks, market stalls, crates and dune piles. Player-built tents/sentries/towers and layout moves call `markRebuild()` so the camp rebuilds from `structures`.
- **Living entities**: pooled 3D people (Moses, camp crowds, raiders, foes), flocks that graze and drift, manna flakes, pillar of cloud/fire, campfire/tent fires with real lights, sky keyframes over the 24-hour day (dawn glow, noon sun, dusk, star night with moon), and the pillar igniting tent fires at night.
- **Input**: click-to-walk and build targeting now raycast through the orthographic camera (`screenToWorld`); camera yaw is a quarter-turn rotation of the scene; WASD stays screen-relative; minimap colors remapped to the new terrain palette.
- **Persistence unchanged**: the save key, schema and share codes are untouched (`manna-iso-save-v2`); load re-flattens the camp site, re-runs `buildDecor` and rebuilds the ground. Save/load round-trip, layout editor move/undo, journey map, build flow and day/night cycle verified in a live browser session.
- Tests: **40 passing** (`npm test`), build passes (three.min.js added to the vite copy list and the service-worker shell).

## Unreleased — view system, muster redesign, build variants, remappable keys

- **Isometric view system** (from the Desert Outpost example): the camera yaw turns in smooth quarter steps (**Q**/**X** or the new bottom-right camera panel), the wheel and panel buttons zoom, and dragging the ground pans the view (a drag past 6px suppresses the click so walking and building still work). The whole world — terrain bitmap included — rotates and scales through one canvas transform, and WASD keeps moving screen-relative while the view is turned.
- **Muster redesign**: the overview is now a full-width table with no side rail; clicking a tribe row opens its page, which carries the left-hand tribe rail, the deploy slider and per-role cells that are labelled, larger, and drawn with hand-drawn two-tone icons (manna, water, wood, camp, watch).
- **Top buttons redesigned** as icon + label pills (Pause / Map / Sound / Setup / About) that no longer clip; on coarse pointers and narrow screens they collapse back to circles.
- **Build & nature variants** (from the example): seven tent shapes (striped, fringed, peaked, awning, yurt, beehive, A-frame), three sentry-post and three watchtower designs chosen per spot; four rock shapes, rock nodes in four forms, and wilderness acacias and tamarisks alongside palms.
- **Ground texture softened** toward the example's look: smooth value noise dominates the tile dither, speckle is a light garnish, and cliff strata are fainter.
- **Remappable controls**: keys moved out of the Camp's Controls tab into Settings, where each action can be rebound (tap the action, press a key; bindings steal and persist in app settings) with a defaults reset; the action-bar keycaps update live.
- **Update prompt hardened**: the Reload handler is bound outside service-worker registration timing with a fallback skip-waiting, and the banner is a plain top toast instead of a HUD-shaped overlay.
- Tests: **40 passing** (`npm test`), build passes.

## Unreleased — update prompt, resource flights, raid intel, determinism

- **PWA update prompt**: a new build now waits instead of silently restarting. When an updated service worker is installed, a “A new build of the wilderness is ready” banner offers **Reload**; the worker only takes over once the player accepts.
- **Resource flights**: gathered manna and wood now visibly arc from where they were collected to the camp stores, with a small sparkle on arrival and `+N` pops at the basket. Honouring reduced motion, flights degrade to the old text pops.
- **Camp layout editor polish**: structure moves snap to a half-tile grid; a dashed footprint ellipse previews the true 1-unit separation on the grid, with the blocking reason shown live in the banner; added a **Redo move** button (mirrored undo/redo stacks, including blueprint restores).
- **Raid intel**: the night-raid scout panel now shows the raiders’ approach quadrants (marked “exposed” when uncovered), an “If the defense fails” expected-loss line, and per-option failure costs on the Moses/watchtower buttons. Coverage state is also always visible in the HUD (“Cover: no cover / N/4 sides / all sides”) and in the Camp defense summary.
- **Determinism**: raid rolls moved into `MannaCore.rollRaid` (same seed stream, same outcome). New `tests/determinism.test.mjs` verifies terrain heights across fresh sessions, save/load round-trips, migration idempotence and raid-roll determinism.
- **Mobile share sheet**: exporting a save now uses the Web Share sheet when the device can share files, falling back to the JSON download elsewhere.
- Tests: **40 passing** (`npm test`), build passes.

## Unreleased — story events and year scaling

- Added scripted Moses story events:
  - Rephidim: strike the rock and bring water to the camp.
  - Mount Sinai: receive the Ten Commandments, then face the Golden Calf with confront/intercede/allow choices.
  - Plains of Moab: cross the Jordan into Israel as the campaign finale.
- Added per-year difficulty scaling: the monthly manna quota rises every four years, camp water demand rises every five, station requirements rise every six, and raids grow in number and toughness.
- Story events persist in saves and integrate with the monthly reports and station flow.


## Unreleased — discipline choices

- Monthly discipline now offers **Punish**, **Counsel**, **Assign** (lazy citizens) and **Forgive**, with different effects on order, faith, health and the offender.
- Resolved cases show the outcome in the report instead of repeating the buttons.
- Added a short explanation of the discipline options to the monthly report.


## Unreleased — sentry posts replace walls

- Replaced wall panels with **Sentry posts** (4 wood). Sentries damage nearby raiders and reduce theft; watchtowers remain the heavy ranged defense.
- Existing saved wall structures migrate to sentry posts automatically.
- Camp defense summaries, build menu, tutorial and fix-next advice now reference sentry posts.


## Unreleased — guided start and monthly leadership report

- Added an in-game tutorial panel with six guided steps: manna, water, camp leadership, station travel, defenses and the monthly report. Steps auto-advance on completion, can be skipped, and can be restarted from About.
- Added pulsing gold guidance rings around the current tutorial target (nearest manna, spring, murmurer, station or camp).
- Added a monthly leadership report after every month: successes, failures, a prioritised "Fix Next" list, and a Discipline section naming offending citizens by name and tribe.
- Offenders can be punished directly from the report; punishment restores order and clears their offence.
- Added named citizens and annual summaries at the end of month 12.
- Enlarged the Camp tribe cards and trait text for readability.


## Unreleased — raider direction and markers

- Raid warnings now name the direction and count: "2 raiders at the perimeter — SW!"
- Added a pulsing red raider indicator with count, distance and cardinal direction; it tracks the nearest raider and points toward off-screen threats.
- Raiders now have a pulsing red ring and exclamation marker in the scene.
- The initial raid log explains the response: move toward them and press E to strike, or rely on watchtowers.


## Unreleased — monthly turns, real pressure and growth

- Calendar is now month-based: each round is a month, twelve months make a year, with Hebrew month names and a 40-year cap. HUD and journey panel show Year/Month; saves migrate from the old year-per-round format.
- Camp water now affects Moses directly: when the shared store is empty, hydration and wellbeing drain, and a neglected camp ends the run. An idle ×4 test ended in Year 1, Month 4.
- Stations now require manna, camp water and faith to enter; current requirements are shown in the pillar panel and a warning is logged if the camp is not ready.
- Raised the monthly camp quota to 22 and capped each citizen to one gathered manna per month, so the player must gather and manage stores.
- Added per-tribe population and livestock growth/decline. Fed, watered and faithful tribes grow; neglected tribes lose people and flocks. Live values appear in the Camp panel and About stats.
- Personal vitals remain alert-only; Camp water is included as a critical resource row.


## Unreleased — atmosphere and alert-only vitals

- Added a scene vignette and a lightweight particle layer: drifting dust, a volumetric Pillar of Cloud by day, a fire/ember column by night, and campfire embers.
- The six personal vitals are now alert-only: hidden while healthy and shown with numeric values only when low or critical.
- Added a Camp water alert row so dwindling shared water appears beside personal needs; the HUD camp-water value also turns red when low.
- Clarified the difficulty read: the current sandbox is intentionally forgiving, with food/wood largely automated and stations not yet gated by resources.


## Unreleased — dual-grid terrain polish

- Added a dual-grid overlay pass for terrain-type boundaries: water, rock, trail and sand edges receive blended half-offset patches instead of hard tile borders.
- Replaced visible vertical cliff faces with textured slope quads on the dual pass, producing ramps/embankments between height levels.
- Broadened sand colour regions to reduce the per-tile checkerboard while keeping grain, pebbles, dry grass and rock cracks.
- Kept bevel highlights on raised/water tiles and softened flat-sand grid lines.


## Unreleased — per-tribe camp stats and detailed tile textures

- Camp panel now shows a per-tribe breakdown for all twelve tribes: canonical population, represented agents, sickness, hoarded manna and trait counts (greedy/lazy/murmurer/devout/ordinary).
- Camp return button is sticky so it stays reachable while scrolling the expanded tribe list.
- Terrain tiles now use generated top/side textures with grain, stone strata, pebbles, dry grass, rock cracks and water ripples instead of flat fills.
- Reduced the hard per-tile grid on flat sand while keeping bevels and cliff faces on raised or water tiles.


## Unreleased — colony-sim slice

- Replaced the decorative crowd with 28 citizen agents carrying traits: greedy, lazy, murmurer, devout and ordinary. Citizens gather manna and acacia wood, deposit stores at camp, hoard manna, murmur, fall sick and can be counselled with `E`.
- Added an Obedience model (Optimal Order / Growing Unrest / Secret Idolatry / Open Rebellion) driven by faith, murmurers, lazy citizens and hoarded manna.
- Added hoarding → rot → disease at midnight, plague events, calf-building progress, and manna spoilage (with Sabbath preservation).
- Added acacia wood nodes, a wood resource, and modular construction for tents, wall panels and watchtowers.
- Added the Camp overlay (`C`): trait counts, stores, health, build buttons, structure/defense summary.
- Added night raids from Year 2 with raiders, tower fire, palisade protection, stolen manna and player retaliation with `E`.
- Added camp/colony fields to saves.


## Unreleased — Twelve Tribes population stats

- Added the canonical populations of the twelve tribes to the About panel as read-only campaign statistics, with the total souls of Israel.
- The isometric edition has no tribe selection; the populations are informational only.

## Unreleased — isometric edition, v1-style HUD and menus

- Added `index.html`: a self-contained 2D isometric adaptation of the v1 journey, with screen-relative movement, click/tap-to-walk, a fixed isometric camera, eight stations, camp quota, springs, market, Sabbath, and win/loss.
- Ported the v1 HUD language: parchment MANNA/YEAR/silver/camp-water panel, dark survival vitals, pillar guidance panel with a gold compass rose, and circular parchment icon buttons for pause, map, audio, credits and about.
- Added About and Credits overlays plus separate SFX/music toggles; music button state reflects the ambient track.
- Added the explored wilderness map, station story modals, market trading, pause/save/continue and a static build path.
- Kept `example.html` as the earlier standalone canvas prototype and the inherited `js/` Three.js source as reference.

## Unreleased — explored map, real basemap & JSON cache

- Added a slowly-revealed wilderness map (`M` / map button) with fog-of-war, player heading, pillar target and camp marker.
- Explored sections now display real **Esri World Imagery** satellite tiles, with the abstract relief map as a fallback.
- Added `js/MapManager.js` and `GameState.map`; explored sections persist in save v3.
- Added `js/TerrainStore.js`: each 1 km section is cached as a JSON-serializable record in IndexedDB via localForage, loaded on demand automatically.
- Terrain streamer checks JSON cache → real DEM → procedural fallback, and writes each result back.
- Re-grounded static scenery when terrain heights update, fixing floating rocks, people and landmarks.
- Moved the Red Sea Shore water behind the monument, anchored station stones/water to local terrain, and excluded vegetation, rocks and pickups from all station springs and the oasis.
- Grounded tents, market stalls, campfire and station props at their own terrain heights and added contact shadows.
- Station stones, altar, ring, sea and shoreline now store local anchors and recompute them whenever the station is re-grounded.
- Pinned the opening 3×3 terrain ring so the camp and all eight station landmarks keep their ground when the player travels far away.
- Rebuilt Moses with a layered robe, mantle, sash, headwrap, beard, sandals, articulated arms and a detailed staff; feet now sit on the surface.
- Added `tests/map.test.mjs`; suite now 32 tests.
- Evening choices are now one-per-crisis per night, with a sticky “Rest until Dawn” action and a clear hint, fixing the loop where the night screen kept reappearing after a response.
- The map X is now in the top-right, the JSON export button was removed, and exploration auto-saves in the browser.
- Added map panning (drag), zooming (wheel/pinch), zoom controls and recenter; the map view now follows the panned location instead of always the player.

## Unreleased — terrain streaming pilot

- Added `js/TerrainStreamer.js`: streams 1 km Wadi Rum sections around the player, grounds terrain, cameras, stations and pickups.
- Added real elevation adapter for Mapzen Terrarium/SRTM tiles (AWS Open Data) with `auto` fallback to a deterministic Wadi Rum model.
- Added carved dry wadis, sandstone massifs, dunes, an oasis, date palms, acacias, tamarisk, desert shrubs, boulders and layered rock outcrops.
- Terrain is normalised around `baseElevation` and compressed into the existing 96-unit tile scale.
- Initial 3×3 terrain ring is awaited before landmarks/player creation to avoid floating scenery.
- Added `tests/terrain.test.mjs`; suite now 26 tests.

## Unreleased — “Forty Years” overhaul

### Campaign
- Reworked the game around a 40-year Exodus journey. Each day is a year; the HUD tracks Year 1–40.
- Added eight story stations (Red Sea Shore, Marah, Elim, Wilderness of Sin, Rephidim, Mount Sinai, Kadesh-Barnea, Plains of Moab) with scripture, narrative, trial and blessing.
- Added victory at the final station and a fortieth-year ending if the journey is unfinished.
- Added `JourneyManager` and `PillarManager`; the pillar glides between stations and drives a compass HUD.

### Survival
- Added fed, warmth, stamina and faith alongside wellbeing and water.
- Added starvation, dehydration and cold damage; rest and good provisions recover wellbeing.
- Added eat manna (`F`), drink (`R`), draw water/warm (`E`) and sprint (`Shift`), with mobile buttons.
- Added a three-charge waterskin; springs and the rock at Rephidim refill it.
- Reduced movement health drain and added passive recovery while safe and rested.

### Presentation
- New “MANNA — Forty Years in the Wilderness” menu, prologue, station, victory and ending modals.
- New journey HUD, rotating pillar compass, survival vitals panel and responsive mobile layout (`styles/journey.css`).
- Pillar of Cloud by day and Fire by night, with a fog-ignoring light shaft, halo and point light.
- Added a living camp crowd of Israelites, night stars, improved player model (robe, headwrap, beard, staff) and walk animation.
- Year terminology across HUD, day-end and messages; station/camp reports remain.

### Technical
- `GameState` v2 adds journey/vitals/waterskin fields; `SaveManager` merges older saves forward.
- Manna now spawns around the camp’s current position and relocates when the camp moves on.
- Added `tests/journey.test.mjs` (journey, pillar, survival tuning) and an `npm test` script.
- Updated docs and build; all 21 Node tests pass and `npm run build` succeeds.

## Earlier
- Added wilderness economy (tithe, Sabbath, Golden Calf, Bronze Serpent), camp needs and evening choices.
- Added save/load, audio, credits, tribes/households, weather, day/night, post-processing.
- Created Blender model sources and GLB exports (not yet runtime-loaded).

### Hebrew localization preview (0.7.0)

- Added Hebrew (he) language to Settings, game launch URLs and the promotional language selector; Hebrew has a separate `he.html` landing page and a right-to-left layout with an offline Noto Sans Hebrew font.
- Added Hebrew domain catalogues, all 40 annual narrative catalogues and Hebrew City Gate content. Canonical gameplay, law IDs, saved sessions and existing English/Spanish translations are preserved.
- Hebrew legal Scripture excerpts come from the Westminster Leningrad Codex, with a separate Hebrew verse-reference map to account for numbering differences. Machine-assisted prose is explicitly a review draft, not a verified native-speaker edition.
- Added `examples/text-qa-he.html`, an offline English/Hebrew comparison with review statuses, suggested wording, text search, source paths, Bible references and JSON/CSV review export.

### Arabic localization preview (0.7.0)

- Added Arabic to Settings, RTL presentation, bundled font, speech locale and landing page.
- Added Modern Standard Arabic draft game/court and 40-year narrative catalogues, preserving IDs and save compatibility.
- Added 613 Van Dyck Arabic Scripture readings and matching reference records (public domain).
- Added independent Arabic text QA at `examples/text-qa-ar.html`; native-speaker review remains required.

- Defense planning pauses simulation and the camp clock until Done or cancellation; camera and placement remain available. Tribal tents and pens are organised automatically using population, herd size and completed family projects, with manual placement retained only for standalone trials.

- Defense placement now begins with an adjustable tile preview, visible range and a Confirm location button. Only confirmation consumes materials or redeploys stored defenses; cancelling is free.

- The gathered-today HUD now reports confirmed crews and actual gross deliveries, explains zero yield (no crew, pre-manna, Sabbath or depleted resource), and distinguishes next-day duty changes. Representative gathering parties carry resources on the scene without generating additional stock.

- Watchtowers and sentry posts can now be placed on any suitable live wilderness tile. Select them on the scene to inspect their actual detection radius, upgrade, repair or reposition the latest confirmed placement free during the same planning session.

- Journey map: the first four stations are historical prologue, readable from Day 1 in all four languages; future wilderness markers remain date-gated. Opening camp instructions and remembrance/recovery events now explicitly take place after the crossing.

- Added Auto assign and Undo to the tribal work overview. Plans respect eligibility, finite supplies, manna availability and Sabbath, and remain editable until confirmation.

- Provisions may now be foraged before manna: at most two rations per day on Days 1–3, one thereafter. New games begin with twelve departure rations; old saves keep existing food. Before manna, landmarks require the daily food quota instead of the later stockpile.

- Campaign military assignment and defense panels now display clans instead of companies; redundant 100-person conversions are hidden. Individual casualty counts and internal recruitment limits are unchanged.

- Rebalanced ordinary foraging: Days 1–3 require three crews per ration (maximum five), later pre-manna days require five (maximum four). Auto assign aims for a modest reserve rather than the maximum; manual choices can divert extra crews from other roles.

- Free sentry posts are limited by confirmed eligible Watch crews (minimum one starter, maximum twelve total defenses). Packed sentries count toward the limit; existing posts and paid redeployments are preserved.

- Upgrade defenses is disabled when no placed defense can afford its next level. The tool displays the nearest missing materials, and unaffordable targets show their missing cost in the inspector.

- Tightened the sentry limit following feedback: zero confirmed Watch crews means zero new or redeployed sentries. Over-limit existing posts remain but do not actively protect the camp until staffed within the limit.

- Population growth now expands the symbolic settlement radius, tent count, crew capacity and defense capacity. Sentries support levels 1–4; each level requires one assigned Watch crew, and excess staffed clans muster into tactical field squads. Campaign raids are seeded for intermittent nights instead of mandatory post-report daytime attacks.

- Mobile defense planning uses a short, collapsible dock with Add defenses, Controls and Overview tabs. Selecting a placement/upgrade/repair tool clears the dock from the field until confirmation or touch cancellation. The survival chevron also collapses Gathered today.

- Stored-defense warnings link to the Add defenses tab after confirming the crew plan; if sentry redeployment lacks Watch crews, they show the exact shortage and jump to Watch assignments without ending the muster.

- Highlight protection draws terrain-projected, fixed-pixel contrasting coverage outlines, dashed inactive ranges, center markers and readable distance tags with a compact legend.

- Battle results now offer a replay of the recorded engagement, with a full-field view, playback pause/restart, scrub timeline, action-following zoom, manual pan/rotation and return to the unchanged outcome. Camera buttons retain a circular 44px mobile touch target. Replay is session-only and never reruns the battle or reapplies campaign spoils.

- Voluntary camp movement confirms the loss of unused camp and tribal wood/stone, retains packed structures and carried food/water, and blocks an entire day of gathering. A late move after delivery commits the following day to travel. The muster shows success or unavailable-site feedback in place; the HUD exposes live gathered and remaining stores. Ordinary provisions keep, daily manna is consumed first, and sixth-day manna carries into Sabbath after a normal evening meal.

- Fully supplied weeks now restore food security gradually, so occasional voluntary travel shortages need not compound into an unavoidable long-campaign failure. Shortage penalties and repeated-starvation failure are unchanged.

### 24 December 2026 — annual appointed times

- Recurring wilderness observance calendar introduced after the priesthood story. Morning muster shows biblical dates, linked passages, readiness, and the next day’s plan; auto-assign pauses optional materials on sacred assembly days. Dusk records the confirmed plan once; observing adequately supports faith and morale. Chronicle keeps the calendar and each year’s recorded outcomes. Existing weekly Sabbath, manna and ordinary ration accounting are unchanged; land harvest rites and conditional Second Passover are readings, not automatic whole-camp rituals.

### 24 December 2026 — 0.8 local release candidate

- Finished local campaign and release regression checks; retained prior versions. Context cards distinguish traditional register reading drills from actual camp rulings, with 58 exact draft source-context associations.
- Added touch-accessible journey speed up to ×8; substeps preserve the original simulation and stop for modal decisions and alarms, slowing to normal for critical shortages.
- Hardened service-worker update announcements and durable pre-update checkpoints; verified an actual v7 save migration, damaged-save fallback and cold offline entry in four languages with a separate test profile.
- Corrected the provisions HUD selector after the RTL numeric wrapper change and revised Hebrew/Arabic early food terms and feedback. Regenerated review inventories and rebuilt local Pages, Chrome and Facebook packages. No publication.

### 0.9.0 preview — 24 December 2026
- Journey default tap-to-move and safe pathfinding using the actual collision grid, no water/cliff shortcuts; visible gold destination and breadcrumbs.
- Direct target approach (landmark, person, fire, market, source), existing interaction permissions respected; crew-only resources are unchanged. Keyboard movement and placement controls remain available.
- Touch drag/pinch camera, recenter button, optional analog thumb controller with pointer cancellation, and mobile Eat/Drink/Interact buttons. Controller is hidden outside free Journey movement; preferences persist.
- Preview only: root release remains v8; do not publish or replace root dist.

- Responsive field and panel audit: replaced fixed mobile HUD offsets with measured coordinated regions, fold-out camera controls and compact guidance. Fixed portrait/landscape clashes through 140% text. Verified 624 field + 384 panel combinations and 346 game tests; physical-device testing remains separate.

- v9 audio-polish preview: audited existing 13 local audio assets, introduced user-activated separate music/ambience/effect/narration controls, fade and ducking, master mute and background pause. Existing sources and v8 untouched; original track creation and rights clearance pending.

- v9 brand: preserve the owner-edited favicon; original vector concept studies, outlined wordmarks, transparent / app icon exports, mobile menu and localized landing branding, eight updated social cards. See [BRAND_IDENTITY.md](BRAND_IDENTITY.md).

- v9 accessibility: title Settings, contrast and readable-font preferences, OS-aware motion, dialog focus and native keyboard handling, improved mobile input targets. Landing skip navigation and accessible visual trailer transcripts; all four logo-updated trailers retain their exact existing audio streams.

- v9 performance: render-only coarse terrain with dense picking, preserved seam vertices, lightweight low-detail fragment path, frozen-panel redraw pacing and Auto quality hysteresis. Six controlled full campaigns and all 66 actual story UI decisions, six named councils and offline upgrade passed; private bilingual playtest pack and Mac Metal benchmark report added.
