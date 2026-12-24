# Hebrew localisation — review draft (v7)

This folder contains the modern Hebrew draft for MANNA 0.7.0. The stable
English keys and story/court identifiers are unchanged. This is a **review
draft**, not a claim that every Hebrew sentence or legal interpretation has
been approved by a native speaker. Review using `examples/text-qa-he.html`
before release, particularly contextual word order, gender and number in
generated court cases, idioms, and the meaning of choices and consequences.

## Content

- Domain JSON: 2,950 English-domain entries across the manifest; 2,718
  effective keys including Spanish-only supplemental keys. All expected
  English keys are present; placeholders are preserved and duplicate values
  across domains agree.
- Narrative: `../events/he.json` has all 997 story keys; the
  `../events/he/` directory contains the common catalogue and all 40
  year catalogues. Keep the monolith and split files in sync.
- Court: Hebrew UI (539 entries), codex (239), common content (55),
  petitions (196), legacy procedural strings (1,261), and 613 Torah
  excerpts. Two empty legacy evidence strings are intentionally empty in
  the English source; macro-only fields preserve their original syntax.
- Numeric-only strings, key combinations, CSS font names and programmatic
  IDs are intentionally unchanged where needed by runtime.

## How the translation draft was prepared

The translation pass ran locally on the Mac using the Helsinki-NLP OPUS-MT
English-to-Hebrew model (OPUS/Tatoeba eng-heb, 2020-10-04), quantised to int8
using CTranslate2. No game content was sent to an outside translation service.
Model downloads and temporary translation dependencies are not shipped in
the game or repository. Source/model attribution:

- Model card: https://huggingface.co/Helsinki-NLP/opus-mt-en-he
- Original numeric Marian parameter archive:
  https://object.pouta.csc.fi/Tatoeba-MT-models/eng-heb/opus-2020-10-04.zip
- Model licence: Creative Commons Attribution 4.0 International
  (https://creativecommons.org/licenses/by/4.0/).
- https://github.com/OpenNMT/CTranslate2 for local inference.

For reproducibility, extract the original model archive to a private temporary
directory and use the CTranslate2 Marian converter with the NPZ parameter
file and its shared YAML vocabulary for both source and target, quantisation
`int8`; encode English with the source SentencePiece tokenizer, translate in
local batches, and decode using target SentencePiece. Protect/reinsert
`{name}`, `{@axis.ev}`, gender-slot syntax, tags, references and numbers.
Where whole-sentence inference lost or changed tokens, a segmented draft was
used, followed by manual completion and terminology corrections. All original
failed strings were completed manually or intentionally preserved if they
contained only data tokens. Important interface labels, game names,
locations, biblical names, opening narrative passages, all 66 story titles
and common mechanics received human-authored translation overrides.
Do not automatically overwrite those reviewed values when re-translating.
The generated drafts still require native-reader QA.

## Biblical quotations and citation numbering

The 613 law excerpts, 12 tribe quotations, and the opening Exodus 13:21
quotation are **not machine-translated**. They use Westminster Leningrad
Codex (WLC), which is public domain, sourced from the Open Scriptures Hebrew
Bible. Original work of the Open Scriptures Hebrew Bible available at
https://github.com/openscriptures/morphhb.

Public source files: `wlc/Gen.xml`, `Exod.xml`, `Lev.xml`, `Num.xml`,
`Deut.xml`. The extraction retains Hebrew letters, vowel points, maqaf and
verse punctuation; morphology annotations and cantillation marks were
removed. Marked qere reading forms are used wherever directly documented
in the source. Marked-up large letters are retained as ordinary letters.

For the Torah law register, English citations were mapped by the ordered
verse sequence of each Torah book. Hebrew and KJV chapter boundaries
differ in Genesis 31–32, Exodus 7–8 and 21–22, Leviticus 5–6,
Numbers 16–17 and 29–30, and Deuteronomy 12–13, 22–23 and 28–29.
Numbers additionally splits the start of KJV 26:1 into Hebrew 25:19 and
26:1; those two Hebrew verses were combined for mapping the sequence
(no law entry directly uses KJV Numbers 26:1). The extracted Hebrew
reference for every legal reading is in
`judgement/scripture-references.json`, keyed by mitzvah ID. Thus, for
example, KJV Genesis 32:32 correctly maps to Hebrew בראשית 32:33.
Other narrative/lore citations retain the game's underlying source
numbering unless reviewed individually; review Hebrew reading-number
differences before treating them as Hebrew-edition citation labels.

For repeated legal reviews, compare the actual Hebrew reference and quoted
reading, not simply the numeric KJV reference, and distinguish the original
verse from the game's interpretation of it.
