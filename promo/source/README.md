# MANNA promotional trailer source

All four cuts are 28 seconds, 1280 × 720 at 24 fps, H.264 video with an AAC soundtrack. The imagery is taken from the actual v7 game in isolated sample campaign states. The original synthesized music motif from `score.py` was extended to the new edit length. No stock or fabricated game images are used. Short animated headlines, subtitle reveals, and supporting side callouts explain the eight mechanics while keeping the actual game interface unobstructed.

## Regenerate the English trailer on macOS

From the repository root:

```sh
python3 promo/source/score.py 28 /tmp/manna-score-v7.wav
swiftc -O promo/source/render-v7.swift -o /tmp/manna-render-v7
/tmp/manna-render-v7 "$PWD" "$PWD/promo/source/trailer-en.json" /tmp/manna-trailer-en.mp4 /tmp/manna-score-v7.wav /tmp/manna-poster-en.jpg
```

Review the rendered video before copying to `promo/manna-promo.mp4` and `promo/manna-promo-poster.jpg`, then run `npm run build:pages`.

Spanish, Hebrew and Arabic use the same timing, brand treatment and score, with localized scene JSON and genuine localized captures in `v7/assets/social/gallery/<language>-<scene>.jpg`. Render with the respective `trailer-es.json`, `trailer-he.json` or `trailer-ar.json` and save as `promo/manna-promo-<language>.mp4` and `promo/manna-promo-<language>-poster.jpg`. The final title card intentionally contains no hosting URL or mock button.

The original 20-second source renderer and captures (`render.swift`, `shot1.png`–`shot5.png`) remain here for reference.
