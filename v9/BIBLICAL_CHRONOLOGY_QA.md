# Biblical chronology — 0.8.0 review pass

The narrative scheduler retains its 66 stable event IDs and the 3,360-day game calendar. The game uses 7-day months and 84-day years for pacing, not a reconstructed Biblical calendar. A scheduled event or geographical disclosure is not proof of an actual player visit.

The story decision and saved Chronicle panels now include an expandable **Biblical timing and passages** section in all four languages. The source metadata provides 75 full, machine-readable references for the 66 events. Links use the selected language reading site/edition. The controlling source for the following chronology checks is the [KJV Bible](https://ebible.org/eng-kjv2006/), with the same local chapter corpus used in [Scripture QA](SCRIPTURE_QA.md).

| Event | Source | Chronological distinction |
|---|---|---|
| Passover and departure | [Exodus 12](https://ebible.org/eng-kjv2006/EXO12.htm), [Numbers 33:3](https://ebible.org/eng-kjv2006/NUM33.htm#V3) | First month, Passover on day 14 and departure on day 15. Historical remembrance after crossing, not a playable departure. |
| Crossing and Marah | [Exodus 14–15](https://ebible.org/eng-kjv2006/EXO15.htm) | Crossing date not given; three days of wilderness travel before Marah. |
| Manna and Sabbath | [Exodus 16](https://ebible.org/eng-kjv2006/EXO16.htm) | Sin on day 15 of second month; double sixth-day portion and seventh-day rest. The playable tutorial teaches the rule before the next Sabbath. |
| Sinai / tablets | [Exodus 19](https://ebible.org/eng-kjv2006/EXO19.htm), [Exodus 24](https://ebible.org/eng-kjv2006/EXO24.htm), [Exodus 34](https://ebible.org/eng-kjv2006/EXO34.htm) | Arrival in month 3; first and replacement tablet stays each forty days/nights, compressed in campaign. |
| Sanctuary instructions and construction | [Exodus 25](https://ebible.org/eng-kjv2006/EXO25.htm), [Exodus 35](https://ebible.org/eng-kjv2006/EXO35.htm), [Exodus 40:17](https://ebible.org/eng-kjv2006/EXO40.htm#V17) | Instructions precede calf; preparations follow covenant renewal. Tabernacle erected year 2, month 1, day 1. |
| Passover, census, march | [Numbers 9](https://ebible.org/eng-kjv2006/NUM09.htm), [Numbers 1](https://ebible.org/eng-kjv2006/NUM01.htm), [Numbers 10:11](https://ebible.org/eng-kjv2006/NUM10.htm#V11) | Year 2 Passover on month 1 day 14; census month 2 day 1; departure month 2 day 20. Eligible delayed Passover is distinct from annual observance. |
| Forty years and rebellion | [Numbers 14:34](https://ebible.org/eng-kjv2006/NUM14.htm#V34), [Numbers 16–17](https://ebible.org/eng-kjv2006/NUM16.htm) | Forty days of spying correspond to forty years; Korah sequence placed illustratively in year 10, not scripturally dated. |
| Miriam and Aaron | [Numbers 20](https://ebible.org/eng-kjv2006/NUM20.htm), [Numbers 33:38](https://ebible.org/eng-kjv2006/NUM33.htm#V38) | Miriam's month is stated; year/day not given in that verse. Aaron year 40 month 5 day 1 explicitly stated. |
| Moses' final addresses | [Deuteronomy 1:3](https://ebible.org/eng-kjv2006/DEU01.htm#V3), [Deuteronomy 5–26](https://ebible.org/eng-kjv2006/DEU05.htm) | Address begins year 40 month 11 day 1. Law-restatement passage now covers the wider teachings through chapter 26, consistent with the court eligibility gate. |
| Jordan epilogue | [Joshua 4:19](https://ebible.org/eng-kjv2006/JOS04.htm#V19) | Crossing on first month day 10 after Moses' death; shown as an epilogue, not an exact last-day wilderness date. |

## Repeatable checks

`python3 scripts/audit-story-chronology.py /path/to/Bible-kjv` checks chapter and verse bounds for all source spans. The 0.8 review ledger records the source passages and individual timing notes rather than treating the authored day as an historical date. This validates reference bounds and the listed distinctions; it does not independently approve every narrative, legal judgement, geography hypothesis, or translation. Native-speaker and subject-matter review remain open.
