# MANNA 0.9 — visual identity

Design exploration, 24 December 2026. All original art remains in `Artwork/`; the previous in-game SVG is preserved as `assets/graphics/brand/previous-v8-logo.svg`.

## Identity decision

Three alternative vector treatments are saved in `assets/graphics/brand/concepts/`: two-form cloud/flame pillar, single flame, circular cloud/flame seal. The review sheet `assets/graphics/brand/identity-review.png` shows the three alternatives at 16, 24, 32 and 48 px and the production lockup on dark and light backgrounds.

**Production mark:** Nigel updated `v9/favicon.svg` during this phase. That exact file is authoritative; the new Cinzel wordmark and transparent mark use his edited fire silhouette rather than replacing his choice. The original vector alternatives are retained only for comparison. The title mark stays Latin and left-to-right in all four locales; subtitles remain translated as real HTML text.

## Masters and usage

- `favicon.svg`: owner-edited source, copied byte-for-byte to the normal SVG tile and runtime HUD/landing icon.
- `assets/graphics/brand/`: transparent symbol (SVG and PNG), single-colour variants, standalone outlined wordmark, stacked and horizontal lockups, parchment lockup, 16/32/48/96/192/512px normal icon exports, full-bleed maskable master.
- The app install icon, Apple touch icon and ICO have been regenerated from the source mark. The maskable icon has a dark full-bleed background and safe-area inset for OS cropping.
- Palette: gold `#E8B84A`, cream `#F0E2C4`, deep brown `#23180F`, darkest `#18100B`, parchment `#F5E8CA`. Use the full two-tone mark against dark brown; use the dark variant on parchment. No added glow required for standalone transparent assets. Wordmark outlines use bundled Cinzel 700 (OFL); subtitle uses Cinzel 600. Body text retains EB Garamond and Noto scripts.
- Menu and credits use the transparent mark; survival HUD uses the exact tile, so it reads on light parchment. The main menu retains a real accessible heading and translated subtitle. Compact landscape entry uses the wordmark alone if vertical space is limited.
- Four language landing pages and the landing selector use the new brand. Eight social cards (1200×630 and 1080×1350) retain genuine existing gameplay screenshots with localized copy. The screenshot library is unchanged; v9 has rebranded local trailer previews and posters for every language.

## Reproduction

From the repository root:
```sh
/usr/bin/python3 v9/scripts/build-brand.py
PLAYWRIGHT_PATH=/Users/nigelmorris/node_modules/playwright node v9/scripts/render-brand.cjs
PLAYWRIGHT_PATH=/Users/nigelmorris/node_modules/playwright node v9/scripts/render-brand-social.cjs
(cd v9 && ../node_modules/.bin/vite build)
PLAYWRIGHT_PATH=/Users/nigelmorris/node_modules/playwright node v9/tests/brand-browser.cjs
```
Use a Python interpreter with fontTools and a local Playwright installation. The source script will stop if the owner's SVG paths change format, rather than silently overwrite the edited mark. The standalone v9 build includes the new assets and accessible landing pages. The four v9 trailers have owner-mark end cards, with exact original embedded audio streams retained. Root v8 Pages, extension packages and promo files are not promoted or replaced. See [trailer source](promo/source/README.md).

No original music, narration or new sound assets were created or modified during branding.

Brand verification: local v9 build succeeded; 351/351 game tests; 56 game menu layouts (four locales, seven CSS viewport sizes, 100/140% text) and 35 landing layouts passed with no browser page errors using the isolated renderer. ICO contains 16/32/48px images; maskable 512px export is fully opaque. Exact owner favicon bytes verified in source, HUD and preview build. Physical device verification remains outstanding.
