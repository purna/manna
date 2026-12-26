# Audio polish — 1.0 beta local preview
25 December 2026: the approved original Sound-produced soundtrack is now integrated. Existing four-channel settings and recorded effects remain unchanged. Seven contextual loops crossfade; judgement, victory, defeat and journey-complete are one-shot music cues triggered only on real resolution. See the soundtrack manifest in assets/audio/music.

## Experience
Settings → Audio separates music, desert ambience, effects and read-aloud levels. Preferences are browser-local, independent of campaign saves. Playback is unlocked by a trusted user gesture; menu/desert crossfade without starting over each day or each panel. The existing desert wind is low under ordinary field/camp play, quieter at night, and quiet during story/legal decisions or danger. Existing music ducks while optional device narration is active. Master mute immediately pauses tracked music/wind and ongoing recorded effects, suppresses existing tactical audio output, and stops narration. Background/pagehide pauses playback; resume preserves position. The original recorded water and coin assets use the pre-existing documented sprite intervals (2.34s/0.9s and 0.36s/1.2s). Effects are bounded and throttled; no new audio or music generated. The original title theme, six contextual loops and four one-shots are now available in the beta.

## Provenance
See [credits](assets/audio/CREDITS.md) and [inventory](assets/audio/inventory.json). Publisher terms checked on 24 December 2026; specific DailySounds item links not independently accessible. Prototype MP3s and uncredited WAVs are **not cleared for final distribution**. Owner must provide source/rights or replace/omit them before promoting v9. No claim of new original music or complete rights clearance. Existing source copies are retained for the local preview only.

## Testing
Five deterministic unit tests use fake media elements and check lazy start, menu/desert transitions, ducking, independent settings, mute/background/resume, bounded cue handling and read-aloud level. Browser settings QA uses fake audio (no playback), actual v9 entry, four languages, 100/140% text and five viewport sizes. Actual phone/headphone speaker mix and uninterrupted loops remain a listening/playtest task.

## Original score production
See [SOUNDTRACK_PRODUCTION.md](SOUNDTRACK_PRODUCTION.md) for the 11-cue Sound plugin generation queue and integration acceptance checks. All eleven original cues were generated using Sound and installed. Physical listening and commercial release acceptance remain to be verified.

## Local beta verification — 25 December 2026
- 367/367 beta tests passed, including seven mixer tests. Pages/Chrome/Facebook beta package checks passed (4 platform tests), with no publishing.
- Native macOS AVFoundation decoded all eight local video audio streams (1,440,000 samples each, 48 kHz stereo; 30 seconds, correct aspect ratios). New posters were extracted from the actual trailers.
- Four localized press pages checked at 1440, 390 and 320 px: no horizontal overflow; images decoded; landing links, both video downloads and ZIP responses verified.
- Native browser Audio elements successfully played every one of the 11 local music files. A separate isolated game-shell test with rendering suppressed verified real native playback selection for all seven loops, the victory stinger and master mute. No user save or full campaign was tested.
- Offline cache includes all 11 playable music tracks; it excludes press ZIPs and promotional videos.
- Reproduce: `PLAYWRIGHT_PATH=/Users/nigelmorris/node_modules/playwright node v10/tests/media-browser.cjs` from the project root after `npm run build:beta`. Physical-device listening and manual campaign acceptance remain pending.

26 December: original deterministic non-musical effects replaced the active unverified prototype and previously attributed effects, including seamless wind and water/coin timing-compatible sprites. Existing source files are preserved but filtered from v10 distribution; final listening remains outstanding.
