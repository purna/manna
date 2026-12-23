# Arabic localization — review draft (v7)

Modern Standard Arabic is available as `ar`, alongside English, Spanish
and Hebrew. It uses the shared RTL controls and bundled Noto Sans Arabic
font (SIL Open Font License). It preserves English source keys, identifiers,
placeholders, saved-game data and canonical court answers.

- 2,718 effective game dictionary keys, including supplemental keys; 997
  narrative keys in `../events/ar.json` plus the common file and 40 annual files.
- Separate court content, UI, codex, authored petitions and procedural
  templates in `judgement/`. 613 Scripture readings and reference records.
- The Arabic prose was drafted locally using Helsinki-NLP OPUS-MT
  English→Arabic, with Modern Standard Arabic target token and offline ONNX
  inference; common gameplay, accessibility, story titles and early events,
  selected judgement text and failed model outputs were manually corrected.
  This is a review draft, not native-speaker approval. In particular review
  legal terms, translations of complex choices, gender/number and proper
  names. Technical identifiers and keyboard shortcuts remain unchanged.
- Direct Bible readings are from the public-domain Smith–Van Dyck Arabic
  Bible (1865), downloaded in USFM from eBible.org. The five Pentateuch
  books' chapter/verse identifiers were compared to the English KJV corpus
  before extracting the 613 corrected register reference ranges. This
  proves the excerpts are sourced, not that every interpretation is correct.
  See `judgement/scripture-LICENSE.txt`.
- Review `examples/text-qa-ar.html` offline. The reviewer distinguishes
  active locale entries from archive and source-only candidates, permits
  review flags and proposed text, and exports/imports independent Arabic
  review records. It does not edit game source automatically.

Run `python3 scripts/split-events-chronicle.py` at the repository root
after editing the narrative monolith. Run `npm run review:text`,
`npm run test:text`, `npm test`, and `npm run build:pages`.
