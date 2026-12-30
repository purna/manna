# MANNA — reading and teaching update
This source-only update targets the v10 project after the Joshua epilogue. It does not replace any previous work, game data, story material or saved journeys.

- 19 CSS-pixel mobile narrative/Scripture/choice body copy with comfortable line spacing; 17 desktop baseline. Existing 120% and 140% text settings still multiply the reading size.
- Prominent decision prompt and selected/confirm guidance; visible narrative and educational rationale before game stats. Original game-calculation notes and court scoring remain expandable.
- Court information and difficulty are available on demand; evidence, verdict, rationale and citations remain in view. Clearer camp, assignments, reports, settings and HUD reading.

Run from the extracted folder:
```
python3 apply-reading-update.py /Users/nigelmorris/Projects/__Mana --check
python3 apply-reading-update.py /Users/nigelmorris/Projects/__Mana
cd /Users/nigelmorris/Projects/__Mana
npm test
npm run build:itch
node scripts/test-pages-entry.mjs
```
If the preflight fails, don't overwrite anything: reconcile the exact changes with the current source. The newer guided-opening changes were local-only when this patch was prepared, so validate the combined checkout with its guided-opening and journey-review browser tests as well as editorial-reading-browser.cjs.
