# v9 trailer rebrand (24 December 2026)

These are the version-local previews linked by v9 landing pages. All four cuts retain 28s, 1280×720, 24fps, the existing sequence of genuine localized gameplay captures and captions. Owner's exact favicon appears beside each scene and on the new outlined wordmark end card. Poster matches the final card. No new audio or sound effects have been generated. The source uses the corresponding authorized existing local trailer MP4 audio track and AVAssetExportPresetPassthrough; all four compressed audio streams matched their previous SHA256 fingerprints exactly, 186,596 bytes per stream. No source music was changed.

From repo root, after regenerating approved logo assets:
```sh
swiftc -O v9/promo/source/render-v9.swift -o /tmp/manna-render-v9
/tmp/manna-render-v9 "$PWD" "$PWD/v9/promo/source/trailer-en.json" "$PWD/v9/promo/manna-promo.mp4" "$PWD/promo/manna-promo.mp4" "$PWD/v9/promo/manna-promo-poster.jpg"
swiftc -O v9/promo/source/verify-v9.swift -o /tmp/manna-verify-promo-v9
/tmp/manna-verify-promo-v9 "$PWD/promo/manna-promo.mp4" "$PWD/v9/promo/manna-promo.mp4" /tmp/v9-promo-frames
```
For Spanish/Hebrew/Arabic change config and suffix; source wordmark-transparent.png is the rasterized v9 approved outlined SVG. Retain the root originals for v8. V9 Vite copies no video into offline precache; future Pages build selects v9 landing and video files only when authorized version promotion occurs. Original v9 soundtrack and independent rights review remain deferred. Existing stills show gameplay from the previous build; capture fresh final gameplay for 1.0 when approved.
