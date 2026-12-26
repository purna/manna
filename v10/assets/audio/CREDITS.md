# Audio attribution
Sound effects from DailySounds.org, downloaded 23 October 2026.

- desert-wind.mp3: Desert Winds Ambiance — https://dailysounds.org/sounds/1439
- water.mp3: Water Bubbling — https://dailysounds.org/sounds/1497
- coins.mp3: Picking Up Pocket Change — https://dailysounds.org/sounds/1744

License: https://dailysounds.org/license (updated October 5, 2026). Free for personal and commercial games; editing and layering permitted. Do not redistribute these as a standalone sound library or claim authorship of the recordings. Full files are included only as embedded game assets. Playback uses trimmed sprites for water and coins. Existing prototype music and remaining effects were retained; their provenance is unchanged.

## v9 audit — 24 December 2026
The publisher's [current license](https://dailysounds.org/license) (updated 5 November 2026) permits audio embedded in games and marketing, and prohibits standalone redistribution or claims of authorship. The three recorded individual item URLs could not be opened during this check, so the prior attribution above is retained, not independently confirmed file provenance. No source audio was downloaded or replaced. The two 30.77-second prototype MP3 music tracks and eight other WAV effects have no demonstrated creator/rights record in the checkout; their source evidence must be provided or they must be replaced/omitted before public release. See `inventory.json` for exact identity hashes and durations. v9 remains a private local preview. Do not publish these prototype files as a soundtrack library.

## v10 original music — 25 December 2026
The 11 contextual music cues were originally generated using OpenAI Sound. The title was approved by the developer; remaining loops and event cues were derived from that musical identity or generated as original takes. No third-party soundtrack was fetched. Game-ready edits and hashes are documented in music/game-audio-manifest.json. Prototype music is retained locally for comparison, not selected by the beta mixer. Existing effects provenance and final release usage clearance still need review.

## 26 December 2026 release-candidate effects
All active game effects (including wind, water and coins) now use original procedurally synthesized non-musical PCM WAVs in sfx/original. Source generator: ../../scripts/generate-original-effects.py; asset manifest: sfx/original/manifest.json. The archived prototype recordings and prior attribution are retained in source only; they are excluded from v10 Vite runtime and release packages. The 11 Sound-produced music cues remain unchanged. Subjective on-device listening and final approval remain open.
