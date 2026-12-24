# Bible text and citation QA (v0.7.0)

> Historical Scripture audit evidence inherited from v7. Independently re-check any changed citations, wording, locale keys, or legal interpretations in v8 using the [0.8 acceptance plan](../docs/MANNA_0_8_ACCEPTANCE.md).

## Verified on 23 December 2026

The active game is v7's `index.html` and its classic `js/game/` scripts, not the historical unused module prototype in `js/config.js`. Biblical narrative summaries, fictional game dialogue, game mechanics, and direct Scripture quotations are distinct.

| Scope | Check | Result |
|---|---|---|
| 613 Mosaic-law register entries (English) | Compare the quoted words to each entry's corrected `reading` reference | 608 match the newer documented KJV text; 5 match the older documented KJV text exactly in wording |
| 613 Mosaic-law register entries (Spanish) | Compare with the corresponding Reina-Valera passage, using the corrected reading reference | 613/613 match |
| Tribe dossier (English and Spanish) | Compare each full verse with the cited chapter and verse | 12/12 per language; explicit edition labels |
| About/settings and information quote | Exodus 13:21 complete verse | Both languages match the source; repeated displays agree |
| Story catalogue | Check 66 reference fields in each language against real chapter/verse bounds, and compare their canonical outcomes with the passages | 66/66 in each language; no clearly mismatched canonical outcome found |
| Legacy court citations | Check cited chapter and verse numbers in both editions | 134 unique citation strings checked (pre-editorial snapshot) |
| Location and foe lore (35 places, six foe articles) | Reviewed the narratives against their sources; checked every revised reference in both edition indexes | 41/41 articles, 93 cited chapter/verse ranges; misleading detail and unsupported identifications corrected |
| Authored petition references | Check chapter/verse bounds in both editions | 20/20 referenced topics checked |

The five English register exceptions were not incorrect. The older KJV dataset prints “any thing” at Deuteronomy 14:21 and “honour” at Leviticus 19:15 (four entries share that passage); the newer dataset uses different spelling. Both sources were already documented in the register README, and the existing exact wording was retained. No law IDs or law reading references were changed by this audit.

The tribe dossier previously mixed abridged English verses with newly worded Spanish phrases; the complete verse in each edition now appears without silent omissions. The welcome information quote now matches the complete Exodus 13:21 passage in both languages. Apparent direct quotes in camp and battle summaries were replaced with plain-language descriptions of the cited event, not passed off as exact Bible wording. Fictional camp speech is not an additional Bible quotation.

The source edition of the Spanish data is identified by its repository as Reina-Valera; the source README does not specify a revision date. Accordingly the UI says “Reina-Valera” rather than claiming that it is a specifically verified 1909 or 1960 edition. The 613 readings are text-aligned, not a theological or legal interpretation audit. Bounds checks alone do not prove every court interpretation or explanatory citation establishes the full scope of a rule. Geography identifications and invented practice encounters must remain separate from the biblical account, and editorial QA should continue to check them.

## Repeatable verification

`scripts/audit-scripture-v7.py` reads the source text without changing game files. It checks verse wording (normalizing punctuation/spacing in existing register excerpts), exact complete verse content on active quote displays, all event citation bounds, the unique citation fields in the legacy bundle, each authored petition reference, and the map lore references in both languages.

Use Python 3 and an external source folder with the following JSON structure. Source files remain external to the shipped game; this offline audit does not contact any websites.

- `Bible-kjv/{Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua}.json` from [Arul John's KJV dataset](https://github.com/aruljohn/Bible-kjv) (original English book names).
- `Reina-Valera/{Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua}.json` from [Arul John's Reina-Valera dataset](https://github.com/aruljohn/Reina-Valera); download the Spanish book files Génesis, Éxodo, Levítico, Números, Deuteronomio and Josué and name the local copies by the corresponding English book names above.
- `original-kjv.json` from [the original documented KJV source](https://github.com/thiagobodruk/bible/blob/master/json/en_kjv.json); retained KJV spelling variants match this corpus.

The existing Spanish source licence is kept at `locales/es/judgement/scripture-LICENSE.txt`.

Run from the repository root:

```sh
python3 scripts/audit-scripture-v7.py /path/to/source-folder
```

A nonzero exit identifies the law ID or passage needing review. If the legacy court content changes, rerun the script to establish the latest citation count; this snapshot records the checked content at the time of the 23 December audit.

Map examples of corrected claims: the ten discouraging scouts (Numbers 13–14); the quail gathering period (Numbers 11:31–35); Beer, rather than Oboth, as the location of the well song (Numbers 21:16–18); and the correct late itinerary references in Numbers 33:37–49. The text distinguishes archaeological uncertainty and game practice encounters from the biblical narrative.

## Hebrew localization preview

`locales/he/judgement/scripture.json` contains the 613 Hebrew register readings extracted from the Westminster Leningrad Codex, via the Open Scriptures Hebrew Bible data. Vowel points are retained and cantillation is omitted; documented qere readings are used. `scripture-references.json` keeps the Hebrew-numbered verse range separately from the canonical English register reference. See `locales/he/judgement/scripture-LICENSE.txt` and `locales/he/README.md` for provenance and limitations. The original English/Spanish Scripture audit remains separate. Translated scenario explanations, historical interpretation and Hebrew prose are review drafts, not authenticated biblical quotations.

## Arabic localization preview

The 613 Arabic register excerpts are the Smith–Van Dyck Bible (1865), public domain, from the [eBible Arabic Van Dyck edition](https://ebible.org/bible/details.php?id=arb-vd). Extraction used the USFM verse fields and validated chapter/verse identifiers against the English KJV Pentateuch. See `locales/ar/judgement/scripture-LICENSE.txt` and `locales/ar/README.md`. Narrative and legal explanations are translated game prose and remain subject to native-speaker and subject-matter review.

## Active v8 recheck — 24 December 2026

Run `python3 scripts/audit-scripture-v7.py /path/to/source-folder --version v8` (historical default remains v7). KJV/RV register excerpts (613 each), 12 complete tribe verses per edition, Exodus 13:21, 66 narrative reference fields per language, 134 legacy court citation strings, 20 authored petition references and 50 lore articles' in-corpus references passed. One later historical cross-reference (Ezion-geber, 1 Kings 9:26) is outside the six-book corpus; checked directly against [KJV 1 Kings 9:26](https://www.biblegateway.com/passage/?search=1+Kings+9%3A26&version=KJV). It describes Solomon's later fleet, not a wilderness-year event. Spanish reference is 1 Reyes 9:26, not a new Scripture quotation. `scripts/audit-story-chronology.py` checked 75 passage spans for 66 events. No failed in-corpus reference or quotation match.

All 613 generic register entries are now explicitly identified as procedural study, not automatically applicable camp rulings. 58 have exact containing-passage pointers to pre-existing draft law-context notes (land, sanctuary, role, recurring or conditional settings). The other 555 explicitly say individual applicability has not been assessed. This is an educational context aid, not 613 independently adjudicated rulings. The complete review ledger remains the independent reviewer’s queue.


## In-game passage reader (24 December 2026)

The Journey lore and story-source links now expand inline. A local JSON mirror is generated from the [Free Use Bible API simplified edition endpoint](https://bible.helloao.org/docs/reference/translations/simplified.html) and included in the offline app cache. The API catalogue identifies the chosen editions as public-domain: KJV (`eng_kjv`), Reina-Valera 1909 (`spa_r09`), Westminster Leningrad Codex Hebrew OT (`hbo_wlc`), and Arabic Van Dyck (`arb_vdv`). Metadata, exact source URLs and license links are stored with each mirror. Only Genesis, Exodus, Leviticus, Numbers, Deuteronomy and Joshua are retained, covering all current story and route passage references. The source text is not machine-translated. Canonical English references are mapped to the actual displayed edition’s verse numbers. The Hebrew Numbers 26:1 split and Spanish Numbers 12/13 and 29/30 boundary/merged verses are preserved, without inventing text or silently duplicating merged verses. Long readings expand 40 verses at a time. Failures show an explicit retry and optional source link rather than automatically launching another tab.

Rebuild the compact mirror with `python3 scripts/build-scripture-reader.py /path/to/API-responses` after downloading the four named `complete.simple.json` responses. `node --test v9/tests/scripture-reader.test.mjs` checks every authored story passage across all four editions. The isolated browser test `v9/tests/scripture-browser.cjs` verifies the Rameses source link opens all four editions inline, expands a multi-chapter range, and never opens an external tab. No claim is made that all interpretations have independent scholarly approval.
