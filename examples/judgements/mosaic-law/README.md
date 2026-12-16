# Manna Mosaic Law database

Current release: **v0.9.0**. Open [the offline Codex](index.html) and choose **Practise Judgement** for cases and challenges. The timeline and catalogue remain in the record-type menu.

## v0.1

Draft passage catalogue, not a completed 613-commandment database. The 248 positive and 365 negative slots follow the traditional Maimonidean numbering framework; individual mappings remain empty. See https://www.jewishencyclopedia.com/articles/4566-commandments-the-613: for the historical enumeration. Passage titles are original editorial summaries, with English chapter/verse numbering. Check against your preferred Bible edition. Thematic links are suggestions only. No penalties or gameplay applicability are inferred. Ancient discriminatory, violent and coercive laws require contextual educational treatment, not automatic enactment.

Open index.html offline to browse. JSON files are the canonical data; update the corresponding embedded JSON when editing. Do not connect draft entries to automatic game penalties.

## v0.2
47 draft positive commandments added (P001–P047). Numbering follows Maimonides, Sefer Hamitzvot; references are draft editorial mappings requiring verse-level review. See https://www.mussar.center/lists/613 for numbering and https://www.chabad.org/library/article_cdo/aid/756399/jewish/The-613-Commandments-Mitzvot.htm for a thematic comparison. No new playable cases.

## v0.3
All 248 positive commandment slots now have draft titles and references. References use common English verse numbering and require individual review. Source framework: https://www.sefaria.org/Sefer_HaMitzvot ; reference comparison: https://halakhah.com/rst/613.pdf . No scenario or chronology validation yet.

## v0.4

All 365 numbered prohibitions now have original editorial titles, categories and draft source references. The 248 positive records remain unchanged. Use the offline Codex's record-type and book filters to explore all 613 entries; search accepts stable IDs such as RAM-N-244.

* [Maimonides, Mishneh Torah, Negative Commandments](https://mechon-mamre.org/e/e0002.htm) supplies the order and cited Scripture references. Negative records preserve this edition's numbering; numbers may differ from common English Bibles.
* RAM-N-135 and RAM-N-336 describe traditional inferences, not directly stated standalone verses. Their contextual citations are labelled separately.
* Passage group links indicate overlap only. Where numbering has not been reconciled or the catalogue has no overlap, the individual record remains available without a group link.
* Historical material is educational. The Codex does not add scenarios, determine campaign chronology, or trigger in-game penalties.

## v0.6: Scripture cross-references and exceptions

Built on the local v0.4 baseline. This does not include the proposed v0.5 wilderness expansion. The 613 original records and 159 passage groups are unchanged. The companion scripture-cross-references.json keeps source-edition numbers, English/KJV-style reading numbers, candidate overlaps, pinpoint references where groups are absent, and editorial notes.

The offline Codex searches both reference styles. Choose Cross-references & exceptions to browse notes on exceptions, scope and parallels. A shared reading verse is not evidence that two rules are equivalent. The original references and editorial interpretation remain drafts for historical study, not automatic verdicts or penalties.

Sources: [Mishneh Torah, Negative Commandments](https://mechon-mamre.org/e/e0002.htm), [SBL Handbook, Appendix E](https://cpb-us-w2.wpmucdn.com/voices.uchicago.edu/dist/2/96/files/2016/06/the-sbl-handbook-of-stylesblhs-2f93p03.pdf#page=184), and [KJV reading example](https://www.biblegateway.com/passage/?search=Exodus+20&version=KJV).

## v0.6.1: integrate the v0.5 wilderness expansion

The separate wilderness-instructions.json contains 25 draft entries for the Exodus journey, Sinai, the wilderness camp and Moab. Filter them by instruction type or book. Recurring instructions are distinct from one-off episodes, exceptions, role-specific duties and land-dependent instructions. For example, the Sabbath manna reserve is an exception to the normal overnight rule; the second-month Passover connects to the existing v0.6 context note; land-dependent offerings are not treated as camp duties.

The supplement uses stable WILD-* IDs. Related records share verses or an editorial context note; overlap does not make them identical laws. Narrative stage is not an applicability date. The core commandments, original passage groups, Scripture cross-reference file and timeline are unchanged. Nothing triggers a campaign unlock, case, verdict or penalty. Chapter links point to the [Mechon Mamre Hebrew–English text](https://mechon-mamre.org/p/pt/pt0216.htm).

## v0.7: historical timeline and applicability

The timeline.json keeps the existing stage IDs and adds 12 Scripture-linked milestones. Dates are stated in the narrative’s own terms. Events without a supported date are ordered by the story; there are no BCE estimates, in-game months or automatic unlocks.

Record IDs are unchanged. The timeline companion has 90 source-linked draft applicability notes; 707 records remain unassessed. Stage labels on passage and wilderness records are catalogue tags. Stages shown on the numbered commandments are candidate settings inherited from overlapping passages, not claims about their first revelation. A Sinai instruction may presuppose land, sanctuary service or another later condition. Where the original Codex required educational-only handling, this layer preserves it.

Testable examples: the Sinai Passover precedes the Sinai census in the explicit dating; manna ends at Gilgal; the land-rest cycles are narrated at Sinai but depend on the land; kingship provisions require the office. The offline view embeds timeline data as JSON; no campaign clock, penalties or adjudication are wired to it.

## v0.8: Judgement cases and learning challenges

judgement-study.json holds six fictional hearings and four Scripture-reading challenges. Each has evidence or reading clues, three choices, explanatory feedback, citations and two-way links into the Codex. Filter by type or narrative stage. Retry without penalty; review counts last only for the current visit.

Activity stages indicate the setting, not revelation dates or game unlocks. The City Gate campaign engine, adjudication, standings, and saves are untouched. Evidence and feedback are available offline; following external Bible links requires a connection.

After editing, keep the embedded codex-study JSON in index.html in sync and run node test-study.cjs from this folder.

## v0.9: question wording, feedback and campaign testing

The offline practice uses a shuffled activity list, shuffled choices and two rewordings per activity. A retry changes wording and choice order without changing the underlying facts. Feedback says Correct or Incorrect and explains the supported answer.

The live v5 court uses a separate bank. Each of its 613 register entries has two procedural exercises: checking a source and deciding when more evidence is needed. Those 1,226 entries use six shared setups rather than 1,226 custom disputes. The ten authored topics now have three concrete hearing scenarios each. Procedural variants, case facts and option shuffles are different measures. The court keeps its scoring and saves its selected cases and their order on resume.

From the repo, run node --test v5/tests/judgement-v09.test.mjs to print the inventory and simulate three 40-year court campaigns. Run node examples/judgements/mosaic-law/test-study.cjs for offline practice. The v5/judgement-test.html walkthrough loads the same register over a local server and uses a separate test save.
