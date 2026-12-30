**Release note (26 December 2026):** the 1.0.0 web release was authorized by the owner. The generator now prints the 1.0 version and web release date in each language. The following production notes describe its original private beta development.

# MANNA localized press kit
Development media kit for the 1.0 beta: English, Spanish, Hebrew, Arabic.
Each page contains a download of the fact sheet, 11 gameplay screenshots with
localized captions, nine official logo files (SVG and transparent PNG), two
social media cards and a trailer poster. The existing localized trailer is
linked from the page, not included in the ZIP. Development captures are not a
claim that final beta UI or a public release is approved.

## Integration
If applying the portable installer, run:
`python3 install.py ~/Projects/__Mana/v10`
It updates only the 1.0 beta's five landing pages, CSS, and Vite asset-copy hook;
it does not commit, push, change the stable release selector, or publish.
The source generator lives in `v10/press-kit/build.py`. Use it to regenerate the
press kit after updating screenshots, branding, or version metadata. Dependencies:
Python 3.10+ standard library. Vite regenerates the kit on dev server startup and
at build time. Media ZIPs are deliberately excluded from the gameplay precache;
the press pages use existing version-local assets and are copied into the beta
Pages preview as part of the standard build. The source-generated `press/`
folder is ignored by Git.

## Review
Run `npm run build:beta`, then `npm run preview:beta`. Open each language
landing page and its press link. Check the link to the existing trailer, full
ZIP downloads, individual images, branding and right-to-left layout. The copy
is ready for the owner's approval; Hebrew and Arabic editorial review is
recommended. Keep the beta release date unannounced until approved.

## Cinematic media-page design
The page uses real development gameplay artwork as a cinematic hero backdrop,
the existing MANNA brand masters, the game's Cinzel/EB Garamond font files and
Hebrew/Arabic font files, ornamental gold rules, a three-stat introduction,
section navigation, individually downloadable galleries, contrasting logo
swatches and full-size archive downloads. The hero uses hero-scene.jpg, a fresh 1600 × 900 UI-free capture of the actual
MANNA 1.0 camp renderer. Its image fades into a dedicated title and text area;
all original screenshots remain uncropped in the gallery and unchanged in the ZIP.
The generator copies this press-only asset after game precache generation. The four languages use dedicated pages, with logical RTL
layout and reduced-motion support. All 12 Chromium checks (1440, 390 and
320 CSS pixels × four languages), actual ZIP downloads and five landing links
passed in a disposable cloud checkout of commit ad8c56507a1c. Local beta
integration must still be tested on the Mac.

Landing pages include a localized Press Kit section before the trailer, with a hero shortcut and a direct ZIP download. Press resources are available only from the landing pages. The media kit remains online-only and does not enlarge the offline game cache.
