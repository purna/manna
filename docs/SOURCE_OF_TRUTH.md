# MANNA — Source of Truth

Updated: 24 December 2026
Live game: https://purna.github.io/manna/
Repository: https://github.com/purna/manna
Active development: `v10/` (1.0.0-beta.1, private beta). Stable Pages source: `v9/` (0.9.0), built into flat `dist/`. Earlier versions remain intact.

> This document defines the current product direction. `v10/FEATURES.md` and [beta acceptance](../v10/BETA_ACCEPTANCE.md) are the current implementation inventory; [Implementation plan](IMPLEMENTATION_PLAN.md) records progress, evidence and remaining priorities. A feature marked Planned here is not shipped merely because an older prototype or experiment exists. This replaces the previous daily, solo-wanderer game loop as the active design.

## Inherited v7 design decisions — 21 December 2026

The biblical sequence is fixed; player leadership responses and camp consequences vary. Sixty-six story decisions are scheduled across the compressed 40 years. Release of landmarks, named battles, manna, Sabbath, judges and law, sanctuary, priesthood and census requires the relevant story acknowledgement. The narrative epilogue, not early station arrival, determines final victory.

The illustrated map shows actual camp/landmark visits only. Saudi/Midian is the default geographical hypothesis; Traditional Sinai is selectable. Neither hypothesis establishes an archaeological identification. The 42 Numbers camps in the editor are not all playable stops: eight interactive landmarks and 35 simulation halts currently retain their stable IDs. The visible terrain is 5×5 with a 3×3 active simulation; detailed scene exports must be explicitly imported and validated.

Daily workforce priorities, fair proportional raid losses, realistic long-term growth and clear feedback are the next design focus. Task readiness is not completion; real arrival and dusk outcomes are recorded once, without duplicating rewards on reload. Do not treat perfect controlled campaigns as proof of balance: the latest mixed fixture failed on day 1057 when 57 stolen units drove order 100 to zero despite ample food and water.

## 1. The game

**MANNA is a wilderness survival, settlement-management and Exodus campaign game.**

The player leads the Israelites through the wilderness under Moses' leadership. The challenge is not simply to keep Moses alive or collect the most manna: it is to sustain and grow the people, protect their flocks, preserve their faith and order, and build the strength needed to take possession of the Holy Land.

The campaign follows the Pillar of Cloud by day and Pillar of Fire by night through the established Exodus journey. The player balances immediate survival with long-term population, livestock, resources, leadership and military readiness.

### Design pillars

1. **A living people:** population, households, tribes and flocks are strategic assets to sustain and grow.
2. **Survival with consequences:** hunger, thirst, sickness, exposure and poor leadership affect the camp.
3. **Stewardship:** gathering jobs, finite resources, rest and rotation create meaningful trade-offs.
4. **Leadership and judgement:** disputes and crimes must be addressed; fair or poor decisions influence faith and order.
5. **Defence:** sentries, watchtowers, armies and tactical decisions protect people, stores and flocks.
6. **A journey with a destination:** follow the pillar, move camp when required, face named battles and enter the Holy Land.
7. **Three connected ways to play:** camp layout, workforce management and direct play as Moses are interfaces over one shared campaign, not separate modes or saves.

## 2. The three connected gameplay interfaces

All three interfaces read and update the same campaign state. Switching interface must not create a separate simulation or reset decisions.

### A. Camp layout and placement

The player works directly with the isometric world to arrange and maintain the camp.

- Place and move tents, tribal quarters, the Tabernacle area, watchtowers and sentry positions.
- Use acacia wood and stone for construction where required.
- Arrange defensive coverage around people, food stores and flocks.
- Pack and re-pitch structures when the camp moves with the pillar.
- Retain half-tile snapping, footprint previews, blocking feedback and undo/redo.

This is the active Three.js/WebGL isometric world. Do not restore the removed legacy tilemap renderer or replace the current world engine with a different tilemap implementation.

### B. People, jobs and camp management

The player allocates available people to weekly work and leadership responsibilities.

| Job | Purpose |
|---|---|
| Manna and quail gathering | Secure the food supply |
| Water collection | Maintain the camp's water supply |
| Wood gathering | Fuel and construction material |
| Stone gathering | Sentry posts, watchtowers and other stone construction |
| Watch / sentry duty | Detect and respond to raiders; protect the camp |
| Rest / recovery | Reduce fatigue and overwork |

Before confirming a week, show the available workforce, assignments, expected output, current stores and forecast needs. Assignments must not exceed the available working population. As sick, injured, elderly and otherwise unavailable people become modelled, they must not be counted as unrestricted workers.

Repeatedly forcing the same people into demanding work creates fatigue and unhappiness. Rotation and rest should restore wellbeing and order. Over-assigning workers to a depleted resource must not create unlimited supplies.

The existing military Muster interface remains distinct from civilian job allocation: Muster assigns troops and roles for an army; workforce management assigns camp citizens to weekly production and watch duties.

### C. Play as Moses

The player can leave management screens and directly control Moses in the world.

- Walk around the camp and wilderness, follow the pillar and visit important locations.
- Consult with God and speak with people.
- Investigate disputes, needs, crimes and camp conditions.
- Carry out story actions and decisions that affect the same population, resources, faith, order and campaign progress.
- Explore to discover resources, events and threats that cannot be resolved from a management panel alone.

The Moses experience remains a playable interface, not just a menu or cut-scene.

## 3. Time model — weekly turns, monthly and yearly milestones

**Current game:** the player confirms tribal work each morning, shares food and water each dusk, and receives monthly condition and campaign reports at the end of the compressed seven-day month. The original weekly management design remains the guiding aim; the live day/night and month-end cycle is not four weeks per month.

Months and years remain visible campaign milestones. They are not replaced by weeks, and the existing forty-year Exodus structure remains the long campaign frame.

### Weekly turn sequence

1. **Review:** inspect population, flocks, stores, wellbeing, faith, order, threats and the pillar's guidance.
2. **Assign work:** allocate people to food, water, wood, stone, watch and rest/recovery. Review expected yields and shortages.
3. **Lead and prepare:** use the Moses interface to speak with people, resolve urgent issues, explore and prepare for threats. Camp placement and defences can be changed before resolution.
4. **Resolve the week:** apply work output, consumption, fatigue/recovery, population and flock changes, unrest, judgement consequences, resource depletion and scheduled incidents.
5. **Report:** explain what changed, why it changed and what needs attention next week.

The weekly report must make cause and effect clear. Do not hide population loss, resource shortages or score decline behind unexplained random rolls.

### Month and year milestones

- **Month end:** retain existing monthly campaign events and raid/battle hooks, resolved against the state produced by the weeks in that month. Events may include raids, store pressure, story events and scheduled encounters.
- **Year end:** show an annual report for population, flocks, resources, faith, order, battles and journey progress. Apply year-level story and campaign milestones.
- **Forty-year campaign:** preserve the existing year-40 deadline and eight-station Exodus journey unless a later explicit design decision changes them.

**Calendar in v7:** twelve seven-day months per year, 84 days/year, 3,360 days total. The older four-week-per-month validation default in the weekly core is not the live calendar. Do not change the narrative day schedule without an explicit pacing decision. Existing weekly watch setup should be integrated into the weekly cycle rather than duplicated.

## 4. Camp condition and game-over rules

The camp has shared condition tracks. The HUD and weekly report must make each track's meaning, direction and causes clear.

| Track | Meaning | Main influences |
|---|---|---|
| Health / wellbeing | Overall physical condition of the people | Food, water, sickness/plague, injury, exposure, rest and workload |
| Hunger / food security | Whether the people have enough food | Manna, quail, consumption, spoilage and stores |
| Thirst / water security | Whether the people have enough water | Water collection, consumption, source availability and travel |
| Faith | Trust, obedience and spiritual condition | Leadership, events, judgement, choices, blessings and rebellion |
| Order / peace | Stability and justice within the camp | Fair judgement, crime, disputes, overwork, murmuring, fear and raids |

These are camp-level condition tracks, not individual citizen hit points. Population and flock counts are separate strategic quantities. Warmth remains part of the existing personal wilderness-survival layer for Moses; retain it where it affects exploration and wellbeing, but do not add it as a sixth camp-wide failure bar without a separate decision.

**Game over:** if any of the five camp condition tracks reaches zero, the campaign is lost. Show the cause and summarise the decisions and events that led to it. Zero population or zero flocks should also be treated as catastrophic if those states are possible; define and test the exact trigger before shipping.

The game should reward keeping all tracks healthy, not maximising one while allowing another to collapse.

## 5. Population and flocks

- Population is the workforce, the community to protect and the source of military strength.
- Flocks are a strategic food/economic asset and should grow when conditions allow.
- Good health, food, water, faith and order support sustainable growth.
- Sickness, hunger, thirst, raids, casualties, unrest and poor decisions can reduce population or flocks.
- Work assignments and army deployment must respect the available population. A person cannot be assigned to a civilian job and simultaneously counted as an available soldier.
- Show current totals, weekly change, constraints and causes of growth or decline.
- Tribe and household identity remains meaningful; do not flatten the twelve tribes into an anonymous single population.

Growth is a long-term objective, but uncontrolled growth increases demand for food, water, shelter and protection. Population growth should create strategic opportunities and pressure together.

## 6. Resources and gathering

Core camp stores:

- **Manna and quail:** food supply. Manna remains central to the Exodus setting; quail provides an additional food source and event variation.
- **Water:** essential for survival and settlement viability.
- **Wood:** fuel and construction material, especially acacia wood.
- **Stone:** defensive and structural material, including sentry posts and watchtowers.

Workers gather resources during the week. Resource nodes and local areas must have meaningful limits and recovery behaviour:

- Stone nodes are finite where the existing implementation defines them as finite.
- Wood sources may regrow slowly.
- Water sources have a sustainable yield and may become inadequate for a growing camp.
- Manna and quail availability should follow wilderness conditions, events and story rules.
- Over-harvesting can deplete the local area and should inform the decision to move camp.
- Worker output, resource consumption and losses must be visible in the weekly report.

Manual gathering/exploration by Moses may supplement the camp economy, but must not make workforce management irrelevant.

## 7. Workload, rotation and wellbeing

- Assignments are made for the coming week.
- Workers should not be locked into one role indefinitely by default.
- Repeated heavy work increases fatigue and can reduce wellbeing, satisfaction and order.
- Rotating people between jobs and providing rest reduces fatigue and unhappiness.
- A depleted resource node makes the shortage visible; workers must not silently generate resources from nothing.
- The player may overwork the camp in an emergency, but this has clear short- and long-term costs.
- Job assignment respects available population and future sick/injured/unavailable states.

Production rates, fatigue values, rotation rules and recovery rates are balance parameters to playtest, not fixed numbers in this document.

## 8. Judgement, disputes and order

The player acts as the leader and judge of the people.

- Citizens can raise disputes, grievances and accusations; crimes and conflicts create pressure on order.
- The player investigates the issue and chooses a judgement.
- Fair, consistent and evidence-based decisions support faith and order.
- Unjust, rushed, inconsistent or poorly informed decisions risk unrest and loss of trust.
- Ignoring repeated problems allows grievances to grow.
- Feedback explains what happened, what the player decided and how the camp was affected.

The existing City Gate/Judgement test bench is a reusable starting point. Integrate it with the shared campaign state rather than maintaining a disconnected score simulation.

## 9. Raids, defence and recovery

Raiders threaten the camp, its stores and flocks.

- Watch duty, sentry posts and watchtowers provide detection, coverage and defensive strength.
- Place defences in the camp layout interface and assign people to watch duties in the workforce interface.
- Wood and stone are required for construction where current building rules specify them.
- A raid can damage the camp, take resources/flocks and cause casualties.
- The player can organise a counter-raid or recovery battle to reclaim stolen possessions.
- Show exposed approaches, expected losses and the effect of defensive choices.
- Retain the tactical siege system and deterministic battle rolls; connect results to the same stores, population and flock state.

The existing monthly camp raid is retained as a month milestone unless playtesting shows a different cadence. Weekly watch preparation remains a weekly task.

## 10. Journey, migration and the Holy Land

The Pillar of Cloud and Fire directs the journey. The camp follows it from station to station.

- Keep the established eight-station journey and forty-year campaign frame.
- When the pillar moves, the people prepare, pack and move camp to the next location.
- Pack and re-pitch structures and defences without duplicating or losing stored assets.
- Scarcity of water, wood or other essentials may make a location unsustainable and prompt an earlier move, where story/campaign rules permit.
- The map communicates the current camp, explored territory, next pillar destination, relevant tribes/foes and campaign timeline.
- Named encounters and battles remain connected to established campaign months/years.
- Battle success depends on meaningful readiness, including available population/army strength, faith, supplies and leadership; it must not be a cosmetic dice roll.
- Win by completing the journey and taking possession of the Holy Land at the final destination, before the campaign deadline.

Do not replace the established Exodus journey with a generic procedural conquest map.

## 11. Existing systems to preserve

The redesign builds on the current v4 implementation rather than starting again.

Preserve and integrate:

- Three.js/WebGL isometric world engine and camera controls.
- Camp layout editor, structure placement, snapping, previews, undo/redo and build constraints.
- Twelve tribal quarters and Tabernacle layout.
- Citizen agents, traits, gathering behaviours, stores and camp economy already present.
- Existing tribe population and flock data.
- Moses movement, survival vitals, personal actions and direct world exploration.
- Pillar of Cloud/Fire, eight stations, forty-year timeline, story events and map exploration.
- Water, manna, wood and stone gathering.
- Watchtowers, sentry posts, defensive coverage, scout intelligence and weekly watch setup.
- Military Muster and army deployment.
- Tactical camp raids, recovery raids and named wilderness battles.
- Judgement/City Gate module.
- Save/load, deterministic random stream, PWA updates, mobile controls, performance controls and automated tests.

**Do not regress the three interfaces:** camp placement, people/work management and direct Moses play remain available and connected to one save/campaign.

## 12. Original v4 baseline versus target design (historical)

The following table records the earlier design baseline, not v7 status. See the [current implementation plan](IMPLEMENTATION_PLAN.md) for the verified phase-by-phase inventory.

| Area | Current v4 baseline | Target direction |
|---|---|---|
| Published build | Pages workflow publishes `v4/` | Continue developing v4 as the live game |
| World | Three.js/WebGL isometric scene | Preserve; no legacy tilemap rewrite |
| Camp placement | Layout editor and structures | Keep as one of the three core interfaces |
| People | Visible citizen agents, tribe data, gathering and camp traits | Expand into clear weekly workforce assignments and rotation |
| Time | Campaign year/month progression and weekly-watch behaviour exist | Make the week the main management turn; months/years become milestones |
| Survival | Personal vitals and camp food/water/resource systems exist | Add shared camp condition tracks with zero-trigger failure |
| Judgement | City Gate test bench exists | Integrate player judgements into faith/order and shared campaign |
| Raids/battles | Tactical raids, recovery and named battles exist | Make results depend on shared population, flocks, faith, supplies and defences |
| Destination | Eight stations and year-40 campaign ending exist | Make final victory explicitly mean taking possession of the Holy Land |

Do not mark a target feature as implemented until code and tests demonstrate it. `v8/FEATURES.md` is the detailed status tracker.

## 13. Technical and data principles

1. **One campaign state:** all three interfaces use the same authoritative state for people, tribes, flocks, resources, condition tracks, assignments, camp layout, army, time and journey.
2. **One weekly resolver:** production, consumption, fatigue, recovery, population/flock changes, judgement consequences and incidents resolve through one deterministic weekly step.
3. **Deterministic outcomes:** use the existing seeded random stream so a saved campaign can be reproduced and tested.
4. **Save migration:** version the save schema; old saves migrate safely with sensible defaults.
5. **Explainable simulation:** record a weekly breakdown of gains, losses and reasons. UI views must not independently recalculate or mutate the same outcome.
6. **Configurable balance:** production, consumption, growth, fatigue, thresholds and calendar mapping belong in central configuration.
7. **No impossible assignments:** enforce workforce and army availability constraints in the data layer, not only in UI controls.
8. **Mobile/performance:** preserve existing performance controls and avoid multiplying per-agent simulation costs unnecessarily.

## 14. Definition of done for the weekly campaign

The weekly management system is ready only when tests and a playable browser run demonstrate:

- A week can be planned, confirmed and resolved exactly once.
- Assignments cannot exceed the available workforce.
- Output, consumption, fatigue, rest and resource depletion are calculated consistently.
- Rotating workers and resting them has a measurable, understandable effect.
- Population and flocks can grow or decline for explainable reasons.
- Food, water, health, faith and order respond to weekly events and player choices.
- A condition track reaching zero produces game over and a useful explanation.
- Judgement decisions update faith/order in the shared campaign state.
- Watch assignments and placed defences influence raids; raids can steal resources/flocks and cause casualties.
- Recovery raids restore stolen possessions through the same state.
- Camp migration preserves people, stores, structures and assignments.
- The three interfaces show the same state after switching between them.
- Monthly and yearly milestones occur at configured calendar boundaries.
- The eight stations, named battles, forty-year deadline and final Holy Land victory remain functional.
- Save/load round-trips the complete weekly state, assignments, calendar, migration state and deterministic random state.
- Existing v4 tests, new weekly simulation tests and production build pass.

## 15. Change record

**3 December 2026 — v4 becomes the live implementation:** The active game code in `v4/` replaced `v3/` as the live implementation; the Pages build workflow (`npm run build:pages`) now builds `v4/` and publishes its output to `dist/`. `v3/` is retained for reference only.

**2 December 2026 — weekly foundation implementation:** Added the shared weekly campaign core (`v4/js/weekly.js`): the five camp condition tracks (health, food, water, faith, order), a deterministic weekly resolver with an explained report, and campaign-over when any track reaches zero. Wired into the weekly resolution in `v4/index.html` and the save payload, covered by `v4/tests/weekly.test.mjs`. HUD/report surfaces for the tracks are still to build.

**2 December 2026 — documentation consolidation:** The previous draft of the weekly-campaign direction, the pre-campaign design notes and the library integration plan items were moved to `docs/archive/2026-12-02-weekly-campaign-docs/`. `SOURCE_OF_TRUTH.md` and `IMPLEMENTATION_PLAN.md` in `docs/` are the only authoritative documents.

**2 December 2026 — weekly campaign direction:** Established v4 as the active live implementation; defined three connected interfaces (camp placement, workforce management and direct Moses play); changed the main management turn to weeks while retaining months and years as milestones; set the campaign objective as sustaining and growing the people and flocks to take possession of the Holy Land. Added shared camp condition tracks, weekly work/rotation, judgement, raider defence, migration and battle integration requirements. This is a design/documentation update, not a claim that all target mechanics are implemented.
