# MANNA — Wilderness Story Events
## Implementation plan for the 40-year campaign

**Status:** Feature implemented; browser acceptance checks passed on desktop and mobile-size viewports, 21 December 2026

**Target:** MANNA V5, English and Spanish
**Source:** `/Users/nigelmorris/Projects/__Mana/v5`
**Scope:** Extend the existing game, not a separate game mode or a redesign of the map.

## Current v7 implementation record — 21 December 2026

This original V5 design and QA record is retained for provenance. **This record describes v7, game version 0.7.0. The active development implementation is v8 (0.8.0 in progress), which inherits these decisions and saves; the root build stages directly into dist/.** Do not reapply the historical V5 patch over newer source. See the current [0.8 acceptance plan](../MANNA_0_8_ACCEPTANCE.md).

- All 66 event IDs, 147 choices, ordered narrative sequence and English/Spanish introductions are implemented, with 40 yearly summaries, separate translated event files, actual effects and one-time acknowledgement, deferred modal scheduling, legacy recap and original-save recovery.
- The story controls the chronological gameplay gates: provision-only opening; manna D8, Sabbath D9, Jethro's court D14, progressively introduced law after D16, sanctuary preparation D36, completed Tabernacle D85, priesthood D86 and census D92. D1 no longer directs the player to Sinai; Sinai is available on D15 after the relevant acknowledgement. The Jordan epilogue on D3360 determines the terminal win.
- All eight landmark tasks have chronological availability and six named tactical encounters unlock on the exact story days. In the controlled fixture: shoreline D2, Marah D3, Elim D4, Sin D8, Rephidim D11, Sinai D15, Kadesh D113, Moab D3326. Optional battles: Rephidim D12, First Hormah D116, Arad D3312, Jahaz D3319, Edrei D3321, Midian D3340.
- Journey now shows localized current objectives, resource and arrival requirements, daily readiness, confirmed completion history, success feedback and saved mid-station acknowledgement. The game map reveals actual visited places and the editor supports 67 scenes (all 42 Numbers stops plus extras), with 5×5 visible terrain integrated into v6. The nine editor-only sites are not new mandatory gameplay stops.
- Current verification: 172 game regression tests, 10 editor tests, production build pass; favourable render-free accelerated campaign completes day 3360 with 66 decisions, 3359 daily musters/meals, 478 court sittings (956 petitions) and 479 controlled battle outcomes. English desktop and Spanish mobile built entrypoint checks cover narrative progression, journey task feedback and 25 terrain region meshes with GPU renderer substituted. Actual combat, real-phone WebGL performance and published build still require sign-off.
- Latest mixed fixture fails on day 1057 (year 13, month 7, day 7), after 1057 fed days, 41 story events, 149 court sittings and 15 controlled losses in 150 battles. Order fell 100 to 0 in the final week with 57 stolen units and a lost battle; health, food, water and tribal morale were 100. Proportional loss and long-term growth balancing are the next priority. The favourable run ended with 9,071,530 livestock and 3,326,441 population; these are simulation results, not historical counts.

The [current implementation plan](../IMPLEMENTATION_PLAN.md) supersedes previous delivery-stage estimates and describes current priorities and acceptance criteria.

## 1. Design objective — original proposal

Make the wilderness journey a continuous, biblically ordered narrative from the departure from Egypt to the death of Moses and the handover to Joshua. The existing 40-year camp-management simulation continues between story events. At selected dates, a story panel presents an important episode, explains what is happening, and asks the player to make a leadership decision. That decision changes the morale and, where relevant, the health of the tribes.

**The biblical narrative is fixed; the player's response and the camp's condition are variable.** A decision must not erase a canonical miracle, change the order of the events, allow Moses to cross the Jordan, or prevent a subsequent scriptural episode from occurring. The panel distinguishes the recorded biblical outcome from the simulation's consequences.

The player acts as a camp leader advising or supporting Moses and the elders, not as God. The player does not purchase miracles or choose whether God acts.

### Scope of this update

- One chronological story sequence, shared across game difficulties.
- Mandatory story decisions at authored dates, normally before the morning muster.
- Reuse the existing brown-and-gold narrative modal, with meaningful duotone icons.
- Two or three meaningful responses per milestone; no new 3D scenes or minigames.
- Per-tribe morale consequences and optional health consequences; faith may also change where meaningful.
- A read-only chronicle of completed episodes, scripture references, player choices and consequences.
- Save compatibility, localization, and automated tests.
- Preserve automatic resource gathering, prayer, moving camp, attacks, defences and monthly court. Keep ordinary survival systems separate from scheduled narrative events.

## 2. Campaign calendar and event sequence

The current game calendar uses 7 days per month, 12 months per year, 40 years: **3,360 game days**. A story event's authored date is converted to an absolute day:

```js
const storyDay = (year, month, day) =>
  (year - 1) * 84 + (month - 1) * 7 + day;
```

Notation below: Y.MM.D (game year, month, day). These are **proposed gameplay dates**, not an assertion of exact historical or biblical dates. Biblical anchors include the arrival at Sinai in the third month (Exodus 19:1), erection of the Tabernacle in the first month of year two (Exodus 40:17), the departure from Sinai in the second month of year two (Numbers 10:11–12), Aaron's death in the fifth month of year forty (Numbers 33:38), and Moses' address in the eleventh month of year forty (Deuteronomy 1:3). Game dates are compressed to fit seven-day months. Some episodes are undated in scripture; their proposed campaign placement should be reviewed as editorial design, not historical fact.

Egypt and the Red Sea are opening recollections if the current game begins after the crossing. They do not require a new playable Egypt level. Closely connected moments may use consecutive morning panels or, where indicated, one multi-step panel. Every listed row has at least one leadership decision.

### Chapter I — Deliverance and provision (year 1)

| Date | Stable ID | Story panel | Scripture | Player's decision focus |
|---|---|---|---|---|
| 1.01.1 | exodus-passover | Passover and departure (opening recollection) | Ex 12–13 | Help households remember and transmit the meaning of deliverance. |
| 1.01.2 | red-sea | Through the sea (opening recollection) | Ex 14–15:21 | Reassure frightened families or prioritise immediate regrouping. |
| 1.01.3 | marah | Bitter water at Marah | Ex 15:22–26 | Organise care and seek Moses' guidance rather than fuel grievance. |
| 1.01.4 | elim | Rest at Elim | Ex 15:27 | Share available relief fairly or prioritise the most exhausted. |
| 1.02.1 | manna | Manna and quail | Ex 16:1–21 | Encourage sufficient daily gathering and fair distribution. |
| 1.02.2 | sabbath-manna | Preparation for the Sabbath | Ex 16:22–36 | Prepare provisions and protect rest rather than neglect preparation. |
| 1.02.4 | rephidim-rock | Water from the rock at Rephidim | Ex 17:1–7 | Calm the camp and distribute water once provided. |
| 1.02.5 | amalek | The battle with Amalek | Ex 17:8–16 | Support weary people and Moses' leadership or neglect communal support. |
| 1.02.7 | jethro | Jethro's counsel | Ex 18 | Delegate disputes to capable elders or overload the leadership. |

### Chapter II — Covenant and restoration (year 1)

| Date | Stable ID | Story panel | Scripture | Player's decision focus |
|---|---|---|---|---|
| 1.03.1 | sinai-arrival | At the foot of Sinai | Ex 19 | Prepare the people collectively or leave preparation to households. |
| 1.03.2 | commandments | The Ten Commandments | Ex 20 | Teach the covenant throughout the camp or limit it to the elders. |
| 1.03.3 | covenant | The covenant confirmed | Ex 24:1–11 | Lead the people in their commitment and explain responsibilities. |
| 1.03.4 | first-tablets | The first stone tablets | Ex 24:12–18; 31:18 | Sustain patience and order while Moses is on the mountain. |
| 1.04.3 | golden-calf | The Golden Calf | Ex 32:1–14 | Resist idolatry, address fear, or yield to popular pressure. |
| 1.04.4 | broken-tablets | The tablets broken | Ex 32:15–29 | Support reconciliation and accountability or intensify divisions. |
| 1.04.5 | intercession | Moses intercedes | Ex 32:30–35; 33 | Support repentance and restoration or abandon strained relationships. |
| 1.05.3 | second-tablets | The replacement tablets | Ex 34:1–28 | Renew the covenant through teaching and shared responsibility. |
| 1.05.4 | radiant-face | Moses' radiant face | Ex 34:29–35 | Help the people approach without fear or withdraw from them. |
| 1.06.1 | tabernacle-instructions | A dwelling among the people | Ex 25–31 (instructions received before the calf); 35 | Explain the Tabernacle's purpose and prepare communal service. |
| 1.06.3 | freewill-offerings | Willing gifts for the sanctuary | Ex 35:4–29; 36:2–7 | Encourage voluntary, equitable participation rather than coercion. |
| 1.07.1 | craftsmen | Bezalel and Oholiab | Ex 35:30–36:2; 36–39 | Share responsibilities and support skilled craftsmen. |
| 1.09.1 | ark | The Ark and sacred furnishings | Ex 37–39 | Teach the sanctuary's significance, respecting its designated service. |

The Tabernacle instructions panel recalls instructions already received on Sinai and focuses on their later implementation; it does not present their revelation as occurring after the replacement tablets. The first and second tablets are distinct story entries. The actual breaking and replacement of the tablets are guaranteed narrative milestones, not alternate outcomes.

### Chapter III — From Sinai to Kadesh (year 2)

| Date | Stable ID | Story panel | Scripture | Player's decision focus |
|---|---|---|---|---|
| 2.01.1 | tabernacle-raised | The Tabernacle is raised | Ex 40:1–38 | Unite households in celebration and service. |
| 2.01.2 | priesthood | Aaron and his sons consecrated | Lev 8–9 | Support orderly worship and explain appointed responsibilities. |
| 2.01.3 | nadab-abihu | Nadab and Abihu | Lev 10 | Respond with respect, compassion and instruction. |
| 2.01.4 | second-passover | Passover in the wilderness | Num 9:1–14 | Include households in remembrance; explain the provision for those unable to observe at the usual time. |
| 2.02.1 | first-census | The tribes counted and organised | Num 1–4 | Help the elders organise households fairly. |
| 2.02.3 | cloud-departs | The cloud lifts from Sinai | Num 9:15–23; 10:11–36 | Coordinate readiness and support vulnerable households. |
| 2.03.1 | taberah | Complaints at Taberah | Num 11:1–3 | Address distress or spread unrest. |
| 2.03.2 | meat-demand | The people demand meat | Num 11:4–15 | Listen to hardship without encouraging discontent. |
| 2.03.3 | seventy-elders | Seventy elders appointed | Num 11:16–30 | Share leadership and welcome others' service. |
| 2.03.4 | quail-plague | Quail and the plague | Num 11:31–35 | Organise care for the sick and encourage moderation. |
| 2.04.1 | miriam-aaron | Miriam and Aaron challenge Moses | Num 12 | Encourage reconciliation and support the isolated. |
| 2.05.1 | twelve-spies | Twelve spies sent to Canaan | Num 13:1–25 | Prepare the camp to hear an honest account. |
| 2.05.2 | spies-report | The report of Joshua and Caleb | Num 13:26–33; 14:1–10 | Encourage trust and courage or amplify fear. |
| 2.05.3 | forty-years | The forty-year wilderness sentence | Num 14:11–38 | Help families accept the long journey with hope or let despair spread. |
| 2.05.4 | failed-invasion | The attempted invasion | Num 14:39–45 | Urge restraint or support an impulsive response; the recorded defeat remains fixed. |

Consecutive events in this section compress narrative intervals such as the spies' forty days. The game should explain such intervals in the panel text, not claim one game day equals their historical duration.

### Chapter IV — Wilderness rebellion and restoration (proposed year 10)

| Date | Stable ID | Story panel | Scripture | Player's decision focus |
|---|---|---|---|---|
| 10.06.1 | korah-challenge | Korah's challenge | Num 16:1–19 | Hear concerns without endorsing rivalry; avoid escalating the division. |
| 10.06.2 | ground-opens | The ground opens | Num 16:20–40 | Guide the camp in the aftermath, care for distressed families, restore order. |
| 10.06.3 | aaron-intercedes | The plague and Aaron's intercession | Num 16:41–50 | Support Aaron and tend the sick or neglect communal care. |
| 10.06.4 | budding-staff | Aaron's budding staff | Num 17 | Recognise the appointed priesthood and help reconcile the tribes. |

Numbers places these episodes after the spies and before the events at the end of the journey; their exact wilderness year is not specified. Year 10 is a provisional design placement. The narrative does not invent additional miracles or events for the intervening years. Years 3–9 and 11–39 remain principally the management simulation: gathering, travel, health, faith, morale, court and camp challenges. Year-end Chronicle summaries can show survival progress without inventing new scriptural stories.

### Chapter V — The final journey (year 40)

| Date | Stable ID | Story panel | Scripture | Player's decision focus |
|---|---|---|---|---|
| 40.01.1 | miriam-death | Miriam's death | Num 20:1 | Support grieving households and maintain unity. |
| 40.01.3 | meribah-rock | Water at Meribah | Num 20:2–13 | Calm complaints and care for the thirsty; explain Moses' disobedience and its consequence. |
| 40.03.1 | edom-refusal | Edom refuses passage | Num 20:14–21 | Accept the detour and reassure the tribes rather than provoke conflict. |
| 40.05.1 | aaron-death | Aaron dies on Mount Hor | Num 20:22–29; 33:38 | Support mourning and the transition to Eleazar. |
| 40.06.1 | arad | The encounter with Arad | Num 21:1–3 | Support the camp and those affected by the conflict. |
| 40.06.3 | bronze-serpent | The bronze serpent | Num 21:4–9 | Spread Moses' instruction and help the afflicted, or respond with distrust. |
| 40.06.5 | beer-well | The well at Beer | Num 21:10–20 | Organise fair water distribution and encourage thanksgiving. |
| 40.07.1 | sihon | Sihon refuses passage | Num 21:21–31 | Prepare and reassure the community during the recorded conflict. |
| 40.07.3 | og | Og of Bashan | Num 21:32–35 | Care for exhausted households and maintain cohesion. |
| 40.08.1 | balaam-donkey | Balaam and his donkey | Num 22 | Listen to the warning conveyed in the account and resist false assurances. |
| 40.08.3 | balaam-blessing | Blessings instead of curses | Num 23–24 | Encourage gratitude or allow complacency to grow. |
| 40.08.5 | baal-peor | Baal of Peor and the plague | Num 25 | Reject idolatry and organise care for affected households. |
| 40.09.1 | second-census | A new generation counted | Num 26 | Support fair organisation and recognise the new generation. |
| 40.09.2 | zelophehad | The daughters of Zelophehad | Num 27:1–11 | Hear and respect their inheritance petition. |
| 40.09.3 | joshua-appointed | Joshua appointed | Num 27:12–23 | Support continuity in leadership or allow divisions to grow. |
| 40.10.1 | midian | The Midian episode | Num 31 | Reflect on the recorded conflict and support the camp in its aftermath. |

Historical conflicts are narrative accounts and leadership decisions, not interactive reconstructions of harm. No compulsory siege battle is added by this plan.

### Chapter VI — Covenant remembered and handover (year 40)

| Date | Stable ID | Story panel | Scripture | Player's decision focus |
|---|---|---|---|---|
| 40.11.1 | moses-review | Moses recalls the journey | Deut 1–4 | Help the new generation learn from the wilderness years. |
| 40.11.2 | law-restated | The commandments restated | Deut 5–6 | Teach the covenant within households. |
| 40.11.3 | covenant-renewal | Blessings and warnings | Deut 27–29 | Encourage communal responsibility and address neglect. |
| 40.11.4 | choose-life | Choose life | Deut 30 | Encourage renewed commitment and care for one another. |
| 40.12.1 | joshua-commission | Joshua commissioned | Deut 31 | Publicly support the succession and reassure the camp. |
| 40.12.2 | song-of-moses | The Song of Moses | Deut 32 | Preserve the song and its teachings for the next generation. |
| 40.12.3 | final-blessings | Moses blesses the tribes | Deut 33 | Encourage mutual respect between tribes. |
| 40.12.5 | mount-nebo | Moses sees the land and dies | Deut 34 | Honour Moses and support grieving families. |
| 40.12.7 | jordan-epilogue | Joshua leads across the Jordan | Josh 1–4 | Support the new leadership and the community's shared responsibility. |

The epilogue represents the transition beyond the forty-year campaign rather than dating Joshua's crossing precisely to its last game day. It must be the final success transition, following Moses' death. Normal survival failure conditions remain possible earlier.

## 3. Story panel design

Reuse the existing `eventOverlay`. Follow the visual language of the Court at the City Gate: dark brown surfaces, gold headers and dividers, readable serif text, duotone icons, accessible contrasts, visible fixed footer and well-spaced selectable cards.

Each panel has:

1. Date, chapter and scripture reference.
2. A title and a short introductory narrative (about 70–130 words).
3. A relevant duotone icon and, optionally, an existing appropriate illustration.
4. A clearly worded dilemma about the response of the camp or its leaders.
5. Two or three selectable choices; selected state and keyboard navigation.
6. A **Confirm decision** button; no accidental commitment or auto-selection.
7. After confirmation, a **What happened in Scripture** reveal and a separate **Your camp's response** summary showing actual morale, health and faith changes, including effects limited by bounds.
8. **Continue journey** to return to the prior safe game flow.

Example icons: tablets (law), calf (idolatry), cracked ground (Korah), incense (intercession), flowering staff (priesthood), serpent on pole (healing), water jar (provision), cloud (journey), hands (care), and scroll (teaching). Use existing icon conventions and original duotone SVGs, not emojis. Choice icons must not reveal a simplistic good/bad answer by colour. Outcome icons can show direction and status, with text and signed values.

Reading and decision time is paused. The player should not lose resources or suffer additional simulation ticks while reading. The game never stacks a story overlay over a court, battle, muster, or report.

## 4. Worked story decisions

The figures below are **illustrative balance values**, expressed as percentage-point changes to morale/health, not percentages of population killed. Faith uses existing 0–100 scale. Unless specified, effects apply to all tribes. No choice can override the actual recorded event.

| Panel | Choice | Morale | Tribal health | Faith |
|---|---|---:|---:|---:|
| First tablets | Reassure households and teach patience | +5 | 0 | +3 |
| | Leave elders to face the anxious camp alone | -4 | 0 | -2 |
| Golden Calf | Resist the pressure and encourage repentance | +3 | 0 | +5 |
| | Quietly tolerate worship to avoid disagreement | -6 | 0 | -5 |
| | Support Moses' intercession and community reconciliation | +6 | 0 | +4 |
| Broken tablets | Take responsibility and repair relationships | +4 | 0 | +3 |
| | Encourage blame and division | -7 | 0 | -3 |
| Replacement tablets | Teach the renewed covenant across the tribes | +6 | 0 | +4 |
| | Leave instruction to a small circle | -2 | 0 | 0 |
| Ground opens | Comfort distressed families and restore order | +5 | 0 | +2 |
| | Allow fear and recrimination to spread | -8 | 0 | -3 |
| Aaron intercedes | Help affected households and support Aaron's service | +4 | +6 | +3 |
| | Ignore the sick and spread complaints | -6 | -5 | -3 |
| Aaron's budding staff | Accept the sign and encourage reconciliation | +6 | 0 | +4 |
| | Encourage continuing rivalry | -6 | 0 | -3 |
| Bronze serpent | Relay Moses' instruction and support the afflicted | +5 | +8 | +4 |
| | Respond with distrust and neglect vulnerable families | -6 | -6 | -4 |
| Water at Meribah | Encourage calm and organise assistance | +4 | +4 | +2 |
| | Intensify quarrelling over water | -6 | -3 | -3 |
| Death of Moses | Mourn together and support Joshua | +5 | 0 | +3 |
| | Allow disputes over succession | -7 | 0 | -2 |

For the bronze serpent, the reveal explains the scriptural account: the people complained, snakes afflicted the camp, Moses interceded, and God instructed him to make the bronze serpent on a pole; those who looked upon it lived (Numbers 21:4–9). This is a biblical story, not a real-world medical remedy.

For Korah, use separate panels for the challenge, the earth opening, Aaron's subsequent intercession during the plague, and the staff that buds. The reveal distinguishes the recorded outcomes of the rebellion and plague from the player's decision to support and reconcile the remaining community. Aaron's staff bears buds, blossoms and almonds (Numbers 17). Do not offer a choice to prevent the canonical sign or depict the player choosing whom the earth swallows.

The Rephidim rock and Meribah rock must never be conflated: in Exodus 17 Moses is instructed to strike the rock; in Numbers 20 he is instructed to speak to it but strikes it, and Moses and Aaron are denied entry. Choice affects leadership response, not these actions.

## 5. Game state and consequences

### Tribal morale

V5 already has `state.tribeStats[tribeName].unrest` (0–100) and uses it in daily unrest and rebellion calculations. Reuse this authoritative metric:

```js
morale = 100 - unrest;
unrest = clamp(unrest - moraleDelta, 0, 100);
```

Do not create a second independent morale variable. Show the actual before/after change in the outcome panel and reuse the existing warning thresholds. Goodwill may be useful in existing court mechanics but is not part of the default story effect model.

### Tribal health

Add one durable `health` value (0–100) to each existing tribe record. New campaigns start it at 100; migration uses the saved global health value if the tribal value is absent. Compute the camp's tribal-health summary as a population-weighted mean of the tribal health values. Keep the existing global `state.health` (player/camp survival) semantics intact until its uses are audited. Do not overwrite that variable blindly.

Implement one coordinated effect adapter: story health changes update tribal health, and reflect a population-weighted change in the existing survival health once if that audit confirms the correct coupling. Daily sickness, water deprivation, nourishment and recovery should use the same health adapter where appropriate; never subtract the same penalty twice. Existing sickness/person simulation remains authoritative for actual citizen sickness or death. Avoid an independent mortality system or automatic population deletion for narrative choices. Recorded deaths and plagues are conveyed by story text; any additional simulated mortality should remain a separately approved balance feature.

### Faith, targeting and limits

- Faith changes update the existing `state.faith` (0–100), rather than creating a new religious score.
- Default target is all tribes. Specific named tribe effects only when justified by the text and visible to the player; do not penalise a whole tribe based solely on an individual character.
- Clamp all values. Validate effect types, amount, and target on loading the registry.
- Start with morale deltas around ±2–8, health ±3–8 for relevant events, faith ±2–5. Tune via playtesting rather than applying arbitrary large or lethal shocks.
- Avoid mandatory resource costs: there must always be at least two available decisions, including when camp stocks are empty.
- The historical first-water miracle may retain the existing water relief action, once only, through the resource adapter; if already granted in a migrated save it must not repeat. No repeatable resource exploit or cost for prayer.
- Every story consequence appears in that date's Chronicle and the existing relevant HUD. It may be referenced in monthly reporting, without being applied again.

## 6. Technical architecture

### Current source and proposed responsibilities

| Existing V5 module | Proposed integration |
|---|---|
| `js/game/01-boot-core.js` | Reuse time constants and tribe state. Add tribal health default. |
| `js/game/04-state.js` | Initialize narrative progress; keep station selection independently playable. |
| `js/game/07-time.js`, `08-trials.js`, `10-muster.js` | Identify the safe start-of-day hook following completed night/month transitions and before crew confirmation. Preserve monthly judgement. |
| `js/game/11-survival.js` | Replace four hard-coded story entries and station-driven handlers with data-driven registry calls; retain the existing overlay and confirmed compatibility effects. |
| `js/game/12-save.js`, `js/iso-core.js` | Version/save/migrate narrative and tribal health, preserving existing campaign progress. |
| `js/game/15-hud.js`, `17-overlays.js`, related templates/styles | Update panel, Chronicle, outcome and tribe health display; route modal ownership safely. |
| `js/game/18-loop.js` | Explicit story pause and resume handling as needed; avoid per-frame opening/retriggering. |
| New story registry/engine + localised content | Proposed `v5/js/story/` or existing module conventions; verify bundler paths before implementation. |
| `tests/` | Pure scheduler/validation/effects/save tests and integration scenarios. |
| `scripts/build-pages.mjs` | Ensure data/locales/assets are included in the normal `dist/` build. |

The existing `STORY_EVENTS` object only contains Rephidim, Sinai, the Golden Calf and Moab. Currently `closeStation()` opens them, `handleEventAction()` applies their results, and receiving the law directly opens the calf. Remove those duplicate entry paths. The survival loop also accumulates a dynamic Golden Calf meter at low faith and can end the game when it reaches 100; replace the duplicate named-event behaviour with a generic unrest/idolatry survival risk or gate it before/after the scheduled event. Ordinary moral and health consequences remain.

The pre-existing location-spawned foe camps may remain as gameplay today, but ensure their labels do not announce future scriptural episodes before the Chronicle reaches them; either gate story-specific announcements by their prerequisite or use generic raider labels. Camp movement must never advance or reorder the narrative. Existing 3D Tabernacle, route locations and battle mechanics are unchanged in this panel-only update. The Tabernacle's visual presence from the start of the current game is an acknowledged representation mismatch; the story records its historical erection in year two.

### Data model

Each event has a stable ID; an ordered sequence position; game date; chapter; reference; optional location label and icon; localized introduction, decision prompt, and recorded outcome; choice IDs and localized descriptions; validated effect records. Keep the actual biblical outcome in the event, never in a single choice.

Illustrative JSON (text shortened for schema clarity):

```json
{
  "id": "bronze-serpent",
  "chapter": "final-journey",
  "date": { "year": 40, "month": 6, "day": 3 },
  "reference": "Numbers 21:4–9",
  "locationKey": "story.locations.edomRoute",
  "icon": "bronze-serpent",
  "requires": ["arad"],
  "text": {
    "titleKey": "story.bronzeSerpent.title",
    "introKey": "story.bronzeSerpent.intro",
    "promptKey": "story.bronzeSerpent.prompt",
    "revealKey": "story.bronzeSerpent.reveal"
  },
  "choices": [
    {
      "id": "support",
      "labelKey": "story.bronzeSerpent.support",
      "effects": [
        { "type": "morale", "target": "all", "delta": 5 },
        { "type": "health", "target": "all", "delta": 8 },
        { "type": "faith", "target": "camp", "delta": 4 }
      ]
    },
    {
      "id": "distrust",
      "labelKey": "story.bronzeSerpent.distrust",
      "effects": [
        { "type": "morale", "target": "all", "delta": -6 },
        { "type": "health", "target": "all", "delta": -6 },
        { "type": "faith", "target": "camp", "delta": -4 }
      ]
    }
  ]
}
```

Store English and Spanish strings outside the effect definitions. Keep content in original paraphrases rather than copying a modern copyrighted Bible translation. Scripture references must be readable in either language. Validate unique event and choice IDs, strict dates, prerequisite order, supported effects, and completeness of both locales.

### Scheduler and transaction

1. Load and validate the ordered registry. The next unresolved event is the only eligible event.
2. At a safe morning boundary, compare its authored absolute day with the current day. If due, pause before the player begins work. If another overlay owns the UI, queue the event and wait for that overlay to finish.
3. Persist the pending event ID and phase before opening. If a save is restored in the middle of a decision, resume that exact panel without effects having been applied.
4. On confirm, validate the event and choice; if it is still pending and not already resolved, compute and apply effects, write the result and advance the narrative cursor in a single persisted state update. A repeated click or reload cannot apply the effects again. If persistence fails, report the failure and keep the game paused until safely retried or explicitly recovered.
5. Show the saved outcome/reveal. On Continue, persist acknowledgement and release modal ownership. Resume the prior morning/muster flow without calling station movement, gathering or midnight twice.
6. Date advancement cannot silently bypass a pending event. If a valid save or administrative time skip creates backlog, use migration/catch-up rules below.
7. Check the terminal condition only after the final scheduled panel is resolved and acknowledged. An earlier visit to Moab is not sufficient to end the campaign successfully. Preserve ordinary game-over failure conditions.

### Persistence

```js
state.story = {
  schemaVersion: 1,
  cursor: 0,
  pendingId: null,
  phase: "idle", // idle | choosing | outcome
  completed: {
    // eventId: { choiceId, resolvedDay, actualEffects, acknowledged, source }
  }
};
```

A completed event records actual applied deltas and choice; a completed entry with `source: "legacy"` or `"recap"` may have no choice or effects. Persist state with the game's existing save mechanism. Keep stable IDs between releases. Cursor is derived/validated against the record and never trusted alone.

### Existing save migration

- Do not reset year, map, population, resources, judgement or health.
- Map old `events.rock`, `events.law`, `events.calf`, `events.jordan` flags to their corresponding milestone records (Rephidim, commandments, Golden Calf, Jordan). Preserve that old effects have already been granted. The law flag alone does not mean both tablets have been resolved.
- Preserve previously resolved legacy milestones even when an old save reached them out of order. Show a migration note rather than replaying their rewards or penalties. Keep legacy flags readable if other systems rely on them.
- For new milestones strictly before the saved date, populate the Chronicle in order as read-only historical recap entries, without retroactive effects. The player may open them to learn the story but cannot change their outcomes.
- For the current and future dates, resume mandatory choices in order; if the save is on the current date before or after muster, use the first safe boundary and never duplicate daily work.
- Completed legacy games remain complete. Do not reopen the campaign or force new endings.
- Backup and retain original saves on first migration; test interrupted migration, reload, both languages and repeated migration.

This migration protects existing players. A fresh campaign receives every decision in the intended order; old campaigns do not receive all missed decisions retroactively.

## 7. Delivery stages

| Stage | Deliverable | Indicative effort |
|---|---|---:|
| 1. Audit and design lock | Review actual modal/time/save topology and previous triggers; approve calendar and state coupling. | 1–2 working days |
| 2. Narrative engine | Stable IDs, date scheduler, overlay ownership, one-time effect transaction, save/migration and Chronicle data. | 3–5 working days |
| 3. Panel and tribal health | Reuse overlay, duotone art, outcome reveal, morale and health adapter, accessibility, Chronicle view. | 3–5 working days |
| 4. Pilot | First/second tablets, calf, Korah chain, budding staff, bronze serpent, Meribah and final transition; test the most failure-prone sequences. | 2–3 working days |
| 5. Full content | Write all registry entries and decision texts, English and Spanish, use existing visuals; verify scripture references and ordering. | 5–8 working days |
| 6. QA and release | Simulate 3,360 days, regression-test crew gathering, court, siege, saves and deployment. Review balance and publish the built V5 version. | 3–5 working days |

Indicative total: **17–28 working days** for implementation, content writing, localization and testing; not a committed date. Pilot in development only: do not publish a partial timeline that disrupts saved campaigns. Content review and any new artwork may affect the estimate.

## 8. Acceptance and test plan

| Test | Acceptance criteria |
|---|---|
| Registry | Every listed event has a unique stable ID, legal date, ordered dependencies, scripture reference, two or more choices and complete bilingual strings. |
| Full campaign | Fresh simulation across all 3,360 days reaches every event in order, exactly once, no story event skipped or duplicated. |
| Sinai | First tablets → calf → broken tablets → intercession → replacement tablets; all distinct. |
| Korah | Challenge → ground opening → plague/intercession → budding staff. |
| Rock episodes | Rephidim and Meribah are distinct, correct instructions and consequences. |
| Bronze serpent | Event occurs after Aaron's death and Arad; canonical reveal, effects and continuation work. |
| Modal contention | Story is queued behind court/battle/report; no conflicting overlay or running game timer. |
| Gather and muster | Confirming the story does not harvest crews, reset daily totals, consume water again, or advance the day twice; crew gathering works after return. |
| Effects | Negative and positive morale changes translate correctly into unrest; health clamps, weighted summaries and survival effects are applied only once. |
| Reload | Before decision, after decision but before Continue, and following Continue: resume correctly without duplicated effects. |
| Migration | Early, mid-campaign, late and completed legacy saves preserve resources, flags, date and prior effects. |
| Geography | Move early/late or remain in a camp; story dates/order never change. Moab cannot trigger premature success. |
| Final day | Jordan epilogue can resolve before normal terminal transition; Moses' death precedes Joshua's crossing. |
| Presentation | Desktop and mobile, long Spanish text, keyboard controls, visible footer, no clipping, meaningful labels with icons. |
| Regression | Current automated tests pass; test siege, court, automated gathering, exhausted water, move camp and prayer. |
| Release | Source docs updated; `npm test` and `npm run build` pass; deployed build tested in both languages, no missing locale/assets or console exceptions. |

## 9. Sign-off decisions before coding

1. Approve the proposed game dates, especially the provisional year-10 Korah sequence and the opening recollections.
2. Confirm the player-as-camp-leader framing and fixed historical outcomes.
3. Approve the use of existing unrest for morale and per-tribe health alongside the existing survival simulation (no new automatic deaths from a narrative choice).
4. Approve migration of previously missed events as educational recap entries without penalties/rewards.
5. Confirm the panel-only approach: no new 3D levels, required siege battles, construction locks or route changes.

Following approval, implement on a dedicated branch, update the game's feature/architecture documentation and English/Spanish content, run the existing and new tests, and build the normal GitHub Pages distribution. Keep the current version playable until the complete story sequence is ready.

## 10. Implementation progress — 21 December 2026

- **Implemented:** all 66 planned IDs and exact game dates; fixed outcomes; 147 choices, including 14 new alternatives; 70–130-word introductions and event-specific dilemmas in both locales; chapter headings and themed duotone icons; actual effects, read-only Chronicle and existing-save recap.
- **Automated QA:** the narrative scheduler traverses 3,360 days; tests cover locale completeness, every choice including persistence and one-time effects, exact plan alignment, legacy recap, original-save retention, exclusive report/court/battle handoff, and the weekly tracking transition. The game retains the existing player survival score separately from tribal health.
- **Browser acceptance, built game:** passed desktop English (1280×800) and Spanish touch-emulated mobile (390×700); see the detailed QA record below. The final-day transition was checked separately. Source and built game use the same story registry.
- **Still to sign off:** sustained real-time full-campaign balance (not just the scheduler), detailed scripture/editorial review, physical phone performance and testing of the subsequently published revision. The validated local build is ready for the repository owner to commit/push.
- Keep the proposed game dates distinguished from historical dates. Existing player saves retain stable event and choice IDs; new text and choices affect only future decisions.


### Browser QA record — 21 December 2026

Tested the normal local Pages output (dist/v5/index.html) in fresh isolated Chrome profiles. No real player save or production data was modified. The large 3D render loop was throttled in the test harness to limit resource use, and battle simulation was advanced through its existing test hook. Targeted scenario setup used the game’s live state and real save/load routines, rather than waiting through 40 real-time game years.

| Scenario | Result |
|---|---|
| EN desktop (1280×800) | Pass: first story, readable chapter and narrative, keyboard Tab/arrow/Space selection, explicit confirmation, Scripture and effects, save/load preserved +4 faith exactly once. |
| ES touch-emulated mobile (390×700) | Pass: translated story, touch selection, confirmation, save/load; late bronze-serpent panel, visible footer, no horizontal overflow, theme icon. |
| Monthly report → City Gate → raid → queued event | Pass in EN desktop and ES mobile. Two petitions submitted, court summary/exit, real tactical raid advanced to a result, explicit return; manna story opened afterwards. No simultaneous launch of court, battle and story. Both test raids ended in defeat; the return path worked. |
| Pre-story save with corrupted primary slot | Pass in both viewports: recovered the rolling backup, preserved year/day, population, legacy flags, and 77% tribal health; retained the original JSON separately. |
| Original save export | Pass in Spanish mobile Settings → Export/Import: downloaded original JSON matched fixture byte for byte. |
| Story pause / final day | Pass: game time and stocks stayed unchanged while a mandatory panel was open; Moab did not trigger early success; Mount Nebo resolved before Jordan; victory displayed only after final acknowledgement. |
| Runtime errors | No page errors in the three successful tests of the built application. |
| Regression/build | 106 V5 automated tests passed, including 66 events at exact authored dates, all 147 choices, every narrative/prompt and both locales, 3,360-day scheduler, court campaign, and migration/transition tests. The normal Pages build succeeded. |

Limits: These are targeted accelerated browser checks, not an uninterrupted 40-year manual playthrough, physical-device performance test, or a new live GitHub Pages verification. Existing Vite classic-script and CSS/chunk-size build warnings remain; they did not prevent the build.

### Accelerated campaign QA — 21 December 2026

`npm run test:campaign` runs a deterministic, render-free integration harness against the actual V5 clock, dawn/dusk routine, crew harvest and food/water consumption, tribal growth and unrest, weekly condition resolver, City Gate engine, and story scheduler and consequences. `npm run test:campaign -- --mixed` exercises wrong rulings, negative story choices and simulated minor battle losses. No user's existing save is read or written. A full graphical Chrome attempt could not start its page reliably on the Mac, so the harness bypasses real-time walking and rendering, models an available oasis on relocation, and supplies controlled raid outcomes; it is **not** a complete live tactical or geographic playthrough.

| Measure | Favourable baseline | Mixed stress |
|---|---:|---:|
| Terminal result | Victory on day 3,360 (year 40) | Failure on day 987 (year 12, month 9) |
| Story decisions | 66 unique; Jordan epilogue last | 41 unique; budding staff last |
| Daily musters and meals | 3,359; no shortages | 987; no shortages |
| Court petitions | 958, all correct | 280, including 40 wrong |
| Battle outcome fixtures | 479 successful | 140, of which 14 unsuccessful |
| Water provision / oasis relocations | 303 / 302 | 87 / 87 |
| Weekly condition tracks at end | All 100 | Health/food/water 100, faith 79, order 0 |
| Population at end | 3,333,053 | 943,457 |

The final Jordan decision finishes before day 3,360's regular muster and final monthly close, so 3,359 daily meals and 479 monthly court sittings were processed. This matches the current terminal transition, not a missing story event.

**Balance issue reproduced:** In the mixed test's fatal week, the camp had been fully fed and had no sickness or rebellions. The fixture represented a minor raid with 99% of stores saved; 47 flocks were lost. Weekly order started at 100 and fell to zero, while population-weighted tribal morale was still 99.5%. The weekly resolver subtracts two order points for every absolute stolen unit plus eight for the lost battle. As the flock grows, a small proportional loss eventually causes abrupt defeat. The favourable test also reached 9.1 million livestock; strong monthly growth amplifies the raw-loss scaling. Recommend using proportional, bounded loss severity and reviewing flock growth and the relationship between weekly order and tribal morale before treating long-term balance as signed off. No game balance values were changed in this test.

### Annual Chronicle and planning catalogues

The event locale files now include all 40 game years in English and Spanish.
Each annual file has an authored title, annual summary, narrative geography and
distinct gameplay focus, plus a generated timetable of the real court
difficulty and tactical encounter opportunities for that year. Regenerate with
`python3 scripts/split-events-chronicle.py`; the script reads the game's
7-day months and 12-month years (84 days/year, 3,360 total), the story registry,
the tactical schedule and the court difficulty thresholds. The narrative
registry and the 66 event dates/IDs remain unchanged.

Scheduled narrative milestone counts are 22 (year 1), 15 (year 2), 4 (year 10;
the game's provisional placement of the undated Korah episode), and 25 (year
40). The other 36 summaries present design/management themes rather than
inventing a precisely dated biblical incident or stop. The actual map has
eight stations and a flexible itinerary; the pillar chooses among unvisited
nearby destinations, ending with Kadesh-Barnea and the Plains of Moab.
The narrative names of other places do not imply individual playable stations.
The Chronicle lists dated visits from `stationVisits` separately and retains
legacy undated visits as undated. No route rules or station dates were changed.

The tactical timetable now derives its exact day from the story registry.
Each named camp is offered only after the corresponding story outcome is
acknowledged; station arrival alone cannot reveal named foes. The yearly
overview labels these optional opportunities as such, never as actual wins.

| Tactical opportunity | Canonical story event | Campaign day | Game year/month/day |
|---|---|---:|---|
| Battle of Rephidim | amalek | 12 | 1.2.5 |
| First Battle of Hormah | failed-invasion | 116 | 2.5.4 |
| Second Battle of Hormah / Arad | arad | 3312 | 40.6.1 |
| Battle of Jahaz / Sihon | sihon | 3319 | 40.7.1 |
| Battle of Edrei / Og | og | 3321 | 40.7.3 |
| War with Midian | midian | 3340 | 40.10.1 |

First Hormah is distinct from the prior Amalek encounter and retains the
recorded biblical defeat regardless of optional tactical play. Jahaz and
Edrei can both remain available within month 7, with neither overwriting
the other. Earlier victories in legacy saves keep their effects and are
not replayed. Undated early hostile camps are filtered and recovered after
their own story is complete; failed physical placements are retried.
The monthly court and wildcard raids remain independent. The diary shows
only its retained records; absence of an entry is not evidence of a quiet day.

The Story Chronicle presents elapsed years as expandable panels and fetches
the appropriate yearly locale only when opened. Current-year summaries are
withheld until the year and its story milestones are complete; focus,
completed story, actual station visits and tactical opportunities already due
are visible without revealing later story outcomes.
