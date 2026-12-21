# MANNA - Weekly Campaign Implementation Plan

Updated: 2 December 2026  
Authority: [Source of Truth](SOURCE_OF_TRUTH.md)  
Active app: `v4/`

This plan turns the agreed weekly campaign direction into small, testable implementation slices. It is incremental: retain the current game and its three interfaces; do not replace the world renderer or build a separate prototype that later has to be merged.

## Guiding architecture

- One serialisable campaign state is shared by camp layout, workforce management and Moses exploration.
- A single weekly resolver applies the simulation once per campaign week.
- Monthly and yearly milestones derive from the campaign calendar and trigger existing raids, battles and story events.
- Random outcomes use the existing deterministic seed stream.
- UI panels display and submit decisions; they do not own separate copies of population, resources or scores.

## Phase 0 - baseline and state audit

- [ ] Record the current state schema, save version and all existing population, tribe, flock, food, water, wood, stone, faith, order, camp-layout, army and calendar fields.
- [ ] Trace existing month advancement, weekly watch reset, camp raid, migration and named-battle triggers in `v4/index.html` and supporting modules.
- [ ] Identify which citizen-agent behaviours already produce manna/wood and how they interact with stores.
- [ ] Identify the existing civilian workforce UI separately from military Muster; do not merge the two.
- [ ] Add a baseline fixture/save for regression tests.
- [ ] Document actual state ownership before moving logic.

**Exit:** a field map and event timeline; no gameplay behaviour changed.

## Phase 1 - calendar and weekly resolver

- [ ] Introduce a central campaign calendar: week number, month number, year number and configurable weeks per month.
- [ ] Use four weeks per campaign month initially (48 weeks/year), configurable in one place.
- [ ] Define phases: review, assign, lead/prepare, resolve, report.
- [ ] Make weekly resolution idempotent: a week cannot resolve twice after reload or repeated UI action.
- [ ] Integrate existing weekly watch reset/re-pitch at the correct boundary.
- [ ] Preserve monthly raid and scheduled encounter hooks at month end; preserve year-40 deadline and station progression.
- [ ] Test week start, month rollover, year rollover, year 40 and final victory.

**Exit:** calendar tests pass and week-by-week advancement cannot skip or duplicate monthly/yearly events.

## Phase 2 - shared camp condition and report

- [ ] Add camp-level health/wellbeing, hunger/food security, thirst/water security, faith and order/peace tracks (0-100).
- [ ] Keep Moses' personal warmth/stamina/survival vitals distinct from camp condition tracks.
- [ ] Add a weekly report recording each track's start, gains, losses, end value and reason.
- [ ] Add one game-over handler for any camp track reaching zero, with the cause in the ending summary.
- [ ] Define and test catastrophic zero-population / zero-flock handling.
- [ ] Test clamping, simultaneous changes, zero thresholds and save/load defaults.

**Exit:** condition changes are deterministic, explainable and visible in every interface.

## Phase 3 - workforce assignments and weekly production

- [ ] Model available workforce by tribe and availability.
- [ ] Add weekly assignment categories: manna/quail, water, wood, stone, watch and rest.
- [ ] Enforce that assignments do not exceed available people.
- [ ] Calculate expected output before confirmation and actual output at resolution.
- [ ] Connect output to shared stores and existing world resource nodes.
- [ ] Add node depletion/regrowth rules and shortage feedback.
- [ ] Add fatigue and job-history tracking; repeated heavy work increases fatigue.
- [ ] Add rotation/rest effects that reduce fatigue and improve wellbeing/order.
- [ ] Keep visible citizen agents as feedback where practical; do not simulate thousands of individual pathfinding agents.

**Exit:** the player allocates a workforce, forecasts the week, resolves it and sees explainable store/condition changes.

## Phase 4 - population and flock growth

- [ ] Define weekly population growth/decline and per-tribe totals.
- [ ] Define flock birth, loss, food and water dependencies.
- [ ] Tie growth to wellbeing, food, water, faith, order, shelter and events.
- [ ] Tie food/water demand to actual population and flock counts.
- [ ] Tie available workers and military strength to population.
- [ ] Present weekly change and cause breakdowns by tribe and in total.
- [ ] Test sustainable, stressed and collapsing settlement fixtures.

**Exit:** population and flocks can grow sustainably, and growth creates understandable resource and defence pressure.

## Phase 5 - judgement, disputes and order

- [ ] Connect City Gate/Judgement decisions to shared faith and order tracks.
- [ ] Add/route citizen disputes, crimes and grievances into a weekly queue.
- [ ] Present evidence/context and consequences before confirming judgement.
- [ ] Test fair, poor, delayed and repeated judgements.
- [ ] Make order feedback visible in weekly reports and camp behaviour.

**Exit:** Moses' leadership decisions affect the same camp state used by workforce and camp views.

## Phase 6 - watch, raids and recovery

- [ ] Connect weekly watch assignments to placed sentries/watchtowers and defensive coverage.
- [ ] Preserve existing scout intel and expected-loss preview.
- [ ] Connect raid losses to actual food stores, flocks, population and camp condition.
- [ ] Preserve tactical siege and recovery raid systems.
- [ ] Ensure casualties and recovered goods update shared state exactly once.
- [ ] Test no watch, partial cover, strong cover, stolen goods and successful recovery.

**Exit:** watch assignments and camp layout both matter; raid consequences persist across all three interfaces.

## Phase 7 - migration and campaign battles

- [ ] Trigger migration when the pillar advances or a location becomes unsustainable under story rules.
- [ ] Pack/re-pitch structures and defences without losing stores, population, assignments or tribe quarters.
- [ ] Add a migration report and next-location resource preview.
- [ ] Connect named battles to available army strength, population, faith, supplies, leadership and defensive readiness.
- [ ] Keep the existing battle timeline and eight stations; validate final Holy Land victory and year-40 deadline.

**Exit:** the campaign moves between stations and completes the final objective without state loss.

## Phase 8 - shared interface and onboarding

- [ ] Ensure camp layout, workforce management and Moses play read/write the same campaign state.
- [ ] Add clear navigation between the three interfaces without resetting the current week.
- [ ] Show urgent shortages and zero-risk warnings consistently.
- [ ] Add a short tutorial teaching one complete weekly cycle.
- [ ] Keep military Muster clearly labelled as army deployment, separate from civilian job assignments.
- [ ] Test touch, keyboard, screen sizes and performance.

**Exit:** a new player understands the weekly loop and can switch interfaces without contradictory information.

## Phase 9 - release and regression

- [ ] Add unit tests for calendar, resolver, production, consumption, fatigue, growth, judgement, raids, migration and game-over.
- [ ] Add deterministic fixtures for successful, stressed and failed weeks.
- [ ] Add save/load round-trip tests for the complete campaign state.
- [ ] Run the full existing test suite and production build.
- [ ] Complete a browser playthrough covering at least one month, one year milestone, a raid, a migration and one named battle.
- [ ] Confirm the published Pages build still publishes `v4/`.

**Exit:** all tests/build pass and the browser playthrough proves weekly integration with the existing campaign.

## Scope guardrails

- Do not replace the Three.js/WebGL isometric world with a legacy tilemap.
- Do not remove camp placement, workforce management or direct Moses play.
- Do not merge civilian job allocation with military Muster.
- Do not silently convert month/year events into weekly events; map each event to its boundary.
- Do not label planned systems as implemented until code and tests prove them.
- Do not rebalance all survival values before the weekly resolver and reports make causes measurable.
