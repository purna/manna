# MANNA - Game Design and Funding Proposal

**Forty Years in the Wilderness**

A single-player biblical survival and settlement-management strategy game. Lead the tribes of Israel through the wilderness, sustain the camp and make decisions that shape its faith, order and survival. This proposal outlines the existing browser prototype and a proposed 12-month Unity production programme.

# The game

Players follow the Pillar of Cloud by day and Fire by night across an eight-station campaign spanning forty in-game years. They gather manna, water, wood and stone, assign tribal work, arrange tents and defenses, and respond to disputes at the gate. The player can explore as Moses, manage the camp and enter tactical encounters through a shared campaign state.

The distinctive proposition is the connection between stewardship, biblical narrative and consequential judgement. A decision about resources or a dispute affects the same community that the player must protect and guide. The intended audience includes strategy players interested in historical settings and educators seeking guided discussion. Educational use would benefit from teacher review and classroom testing.

# Current development

The current implementation is a playable Three.js/WebGL browser prototype in v5. The repository's Pages build script stages v5 into dist. The Unity version is proposed work; no completed Unity port is claimed.

| Area | Current state | Next work |
|---|---|---|
| Campaign | Eight stations, year tracking, pillar guidance, endings and save migration implemented | Validate full campaign pacing and balance |
| Camp | Isometric world, tribal quarters, construction, resources, work allocation and migration implemented | Test long sessions and refine onboarding |
| Defense | Sentries, watchtowers, raid deployment and named encounters implemented | Playtest encounter outcomes and difficulty |
| Judgement | City Gate petitions, law data and verdict feedback implemented; recent revisions are in progress | Review question variety, clarity and historical interpretation |
| Presentation | WebGL terrain, day/night lighting, HUD, maps and English/Spanish localisation infrastructure | Validate translations, accessibility and performance |
| Production | Browser build and automated tests exist; 3D asset preparation is in the repository | Establish Unity project, import pipeline, device targets and release tests |

Development evidence includes v5/FEATURES.md, v5/ARCHITECTURE.md, v5/IMPROVEMENTS.md and scripts/build-pages.mjs. Status reflects repository documentation and source inspection. Browser playthrough and Unity runtime verification remain outstanding.

# Proposed Unity roadmap

Timing is measured from funding and team availability. The plan assumes a small part-time team and a desktop-first release. Mobile and console ports are outside this initial scope.

| Period | Work | Exit milestone |
|---|---|---|
| Months 1-2 | Audit browser systems and JSON schemas; establish Unity project, version control, scene-builder workflow and asset import tests | One playable camp scene with repeatable imports |
| Months 3-4 | Port terrain, camera, movement, day/night cycle and pillar; build camp placement and resource collection | Vertical slice with gathering and construction |
| Months 5-6 | Port shared campaign state, tribal jobs, resource economy, save/load and map panels; prototype UI integration | End-to-end month with persistent state |
| Months 7-8 | Integrate judgement and tactical defense, named encounters and narrative data; validate existing JSON compatibility | Complete representative station and encounter |
| Months 9-10 | Balance campaign, review content and Spanish localisation, improve controller/keyboard access and performance | Feature-complete beta for external playtests |
| Months 11-12 | Fix playtest issues, test hardware, package desktop build, prepare store assets and launch materials | Release candidate and launch decision |

Existing JSON formats should remain the content source wherever practical. A compatibility layer and automated fixtures will validate schemas and save migration. Evaluate native Unity UI and the proposed JavaScript UI integration in the first milestone before committing to the panel implementation. The scene-builder tool and licences are dependencies to confirm during setup.

# Proposed use of funds

**Funding request: $50,000.** Estimates are planning allowances in USD, subject to contractor quotes and tax treatment.

| Category | Amount | Basis and impact |
|---|---:|---|
| Unity engineering | $20,000 | 4 person-months at $5,000. Port simulation, rendering, UI integration, saves and build automation. Enables a maintainable Unity vertical slice. |
| 3D art and scene production | $10,000 | 2.5 person-months at $4,000. Prepare terrain, tents, structures, materials and lighting. Creates consistent scenes and reusable assets. |
| Design and narrative | $6,000 | 1.5 person-months at $4,000. Balance resource systems, write and review petitions and station events. Improves clarity and campaign choices. |
| QA and playtesting | $5,000 | 2 person-months at $2,500. Run regression, save compatibility, accessibility and hardware tests. Reduces release defects. |
| Audio and localisation | $3,000 | 1 person-month at $3,000. Commission sound cues and review Spanish text. Improves atmosphere and language quality. |
| Production and release | $3,500 | 0.9 person-months at $4,000. Coordinate milestones, store assets and release preparation. Keeps the release scope controlled. |
| Contingency | $2,500 | Reserve for import, licensing or optimisation surprises. Release only against documented risks. |
| Total | $50,000 | 100% proposed allocation |

Review spending against milestone acceptance every two months. If costs rise, protect the desktop campaign and save compatibility first, then defer optional platform work and extra content. The expected outcome is a tested Unity desktop release candidate with a complete representative gameplay loop and a documented path to wider release.

# Support requested from Unity

## Technical support

Request an early technical review of scene streaming, rendering and asset import, followed by two profiling sessions during the vertical slice and beta. Advice on UI integration, build automation and save compatibility would reduce rework. Request guidance on relevant licences and scene-builder interoperability.

## Marketing and showcases

Request consideration for a Unity community spotlight or social feature after the vertical slice is ready. Supply a 20-second trailer, screenshots, a playable build and a short development story. Ask for showcase opportunities at relevant Unity events and introductions to games press covering independent strategy and historical games. Seek feedback on a press kit and store page before outreach.

## Playtesting and community

Request introductions to independent developers and playtest groups familiar with strategy games. Run structured sessions on onboarding, readability and campaign pacing, with findings feeding the beta backlog. Educational and biblical-context review would be arranged separately.

# Risks and measures

Key risks include the scope of a full engine migration, performance with large camps, content review and reliance on third-party tools. Reduce these through a small vertical slice, profiling on representative hardware, schema tests and early licence checks. Track milestone completion, critical defects, save/load success and playtest completion rates. Set numerical release thresholds after the first baseline playtests.

# Project links

Playable web version [Manna](https://purna.github.io/manna/) | [Source repository](https://github.com/purna/Mana)
