# Torah law register

The five book files index the 613 entries in the canonical ordering of Maimonides’ enumeration. Other traditional enumerations differ. Entry numbers here follow canonical order and are independent of Maimonides’ positive and negative numbering schemes.

The reference index follows [Wikipedia’s canonical ordering](https://en.wikipedia.org/wiki/613_commandments#Canonical_order). The list can be cross-checked against [Maimonides’ enumeration via Chabad](https://www.chabad.org/library/article_cdo/aid/756399/jewish/The-613-Commandments-Mitzvot.htm). The quotation fields provide [KJV passage excerpts](https://github.com/thiagobodruk/bible/blob/master/json/en_kjv.json), with a separate reading reference where verse numbering differs.

Each entry has two procedural exercises (1,226 total across 613 entries), with six shared question setups. This is not 1,226 individually authored legal disputes. They practise checking the written source or assessing evidence before applying it. The register includes ritual and institutional obligations as well as civil rules, and a verse can anchor more than one entry.

`petitions.json` adds three authored disputes per subject (60 across twenty claim templates), with a ruling, an alternative and a rationale. These fictional hearings use the same court scoring and review system as the existing case bank. The additional ten battle-exemption claim templates (30 concrete hearings) contrast valid and nonqualifying claims under [Deuteronomy 20:5–8](https://www.bible.com/en-GB/bible/compare/DEU.20.5-8) and [Deuteronomy 24:5](https://www.bible.com/bible/1/DEU.24.5.KJV): undedicated house, vineyard fruit not yet enjoyed, betrothal before marriage, genuine fear, and the first year of marriage. The court does not infer dishonesty from outward appearance or invent a punishment for a nonqualifying claim. These hypothetical hearings supplement the 613-entry enumeration; they do not add or alter commandments. In the campaign they unlock after acknowledgment of `law-restated` (Year 40, day 3348); the first eligible new sitting features one randomly selected exemption case if none has previously been shown. Saved sessions retain their original ordering.


## Bilingual Judgement (v5)

All court-specific language files live under `v5/locales/<language>/judgement/`.
The `locales.json` manifest loads `judgement/citygate.json` for the main game.

The court retains canonical IDs, citations, answer keys, scoring and saved-session
data in the shared generator and engine. Language is a display choice; switching
language must not re-roll a case or move its answers.

- `v5/locales/en/judgement/content.json` and `es/judgement/content.json`: shared
  procedural prompts, question variants and feedback.
- `v5/locales/{en,es}/judgement/petitions.json`: authored case copy indexed by
  stable petition IDs. `data/laws/petitions.json` holds the IDs and references only.
- `v5/locales/es/judgement/ui.json`: court labels, interpolated metrics, and the
  original 32 case templates' question/answer-label translations.
- `v5/locales/{en,es}/judgement/legacy.json`: all 32 original templates' display
  content (titles, frames, evidence, witness, hints, axes, ruling descriptions,
  consequences and legal rationales). The English locale is applied to the
  shared data bundle and the Spanish locale renders the same case recipe.
- `v5/locales/es/judgement/scripture.json`: Spanish Reina-Valera excerpts indexed
  by stable mitzvah IDs. All 613 entries now have excerpts in both languages.
  `reference` retains the inherited index citation (and persistent case metadata);
  `reading` is the corrected reference used in the KJV and Reina-Valera datasets.
  The two datasets use the same chapter/verse counts for all five books.
  The court displays the reading reference without mutating cases or verdict IDs.
  The register also shows/searches the original index citation.

### Scripture reference audit (2026-12-21)

All 613 references were checked against the [CrossWire MT-to-KJV mapping](https://github.com/AndBible/jsword/blob/develop/src/main/resources/org/crosswire/jsword/versification/MT.properties)
and compared with verse-level KJV and Reina-Valera data. The mixed-numbered
Exodus 20 and Deuteronomy 5 entries were checked individually against the
commandment titles. Corrected 59 reading references, including the two
previously missing excerpts (#40, #53). Four Exodus 22 disputes display
the contiguous passage where the relevant rule continues across verses.
New English excerpts use the [Arul John KJV JSON dataset](https://github.com/aruljohn/Bible-kjv);
existing KJV excerpts are retained. This is a reference and text-alignment
audit, not a new rabbinic interpretation or a claim that every single
verse alone establishes the full scope of each commandment.

Spanish excerpts are from [Arul John's Reina-Valera JSON dataset](https://github.com/aruljohn/Reina-Valera)
(MIT; see the accompanying source licence). The wording is labelled Reina-Valera,
not presented as a newly translated KJV or as a verified modern Bible edition.

The live walkthrough follows the MANNA language setting. The standalone
`judgement-test.html?lang=es` exercises the same Spanish walkthrough.
English remains the fallback. All 32 original procedural templates (628 variants),
the 1,226 Torah register prompts and 60 authored disputes now have bilingual
display content. The generator saves a presentation recipe (slot values, axis
choices, frame, rule, and selected title/opener/closer), without changing the
order of random draws, ruling IDs or scoring. The Spanish renderer validates
that the saved English reconstruction matches before translating; pre-existing
active saves without a presentation recipe retain their original narrative and
show an explanatory notice. The next hearing uses the new recipe. The archived examples outside v5 remain outside this migration. The full-bench
UI in v5 now uses the same display adapter. Its codex can be searched using
English or Spanish (accent-insensitive) without changing canonical filter values.
Additional translations in `v5/locales/es/judgement/codex.json` cover 36
legacy codex entries, four Ancient Near East comparisons, campaign epilogues,
full-bench status text and the standalone test page. The test page has an
in-place English/Spanish selector; the current hearing and answer order are
not regenerated. The CSV export remains canonical English for data portability.

Run `node --test tests/judgement-localization.test.mjs tests/judgement-v09.test.mjs tests/torah-register.test.mjs`
from `v5` to verify bilingual coverage and gameplay invariants.
