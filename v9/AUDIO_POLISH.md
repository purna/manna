# Audio polish — 0.9 local preview
The current source recordings are unchanged. This phase audits existing audio and introduces a mixer rather than fabricating a score.

## Experience
Settings → Audio separates music, desert ambience, effects and read-aloud levels. Preferences are browser-local, independent of campaign saves. Playback is unlocked by a trusted user gesture; menu/desert crossfade without starting over each day or each panel. The existing desert wind is low under ordinary field/camp play, quieter at night, and quiet during story/legal decisions or danger. Existing music ducks while optional device narration is active. Master mute immediately pauses tracked music/wind and ongoing recorded effects, suppresses existing tactical audio output, and stops narration. Background/pagehide pauses playback; resume preserves position. The original recorded water and coin assets use the pre-existing documented sprite intervals (2.34s/0.9s and 0.36s/1.2s). Effects are bounded and throttled; no new audio or music generated. The original score, six distinct variations and cues remain outstanding.

## Provenance
See [credits](assets/audio/CREDITS.md) and [inventory](assets/audio/inventory.json). Publisher terms checked on 24 December 2026; specific DailySounds item links not independently accessible. Prototype MP3s and uncredited WAVs are **not cleared for final distribution**. Owner must provide source/rights or replace/omit them before promoting v9. No claim of new original music or complete rights clearance. Existing source copies are retained for the local preview only.

## Testing
Five deterministic unit tests use fake media elements and check lazy start, menu/desert transitions, ducking, independent settings, mute/background/resume, bounded cue handling and read-aloud level. Browser settings QA uses fake audio (no playback), actual v9 entry, four languages, 100/140% text and five viewport sizes. Actual phone/headphone speaker mix and uninterrupted loops remain a listening/playtest task.

## Original score production
See [SOUNDTRACK_PRODUCTION.md](SOUNDTRACK_PRODUCTION.md) for the 11-cue Sound plugin generation queue and integration acceptance checks. Generation is pending plugin availability; no replacement audio has been produced.
