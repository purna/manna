# MANNA — original soundtrack production brief (1.0 beta)

**Status (25 December 2026):** 11 original instrumental cues produced with Sound; title theme approved by Nigel. Verified 11 game-ready MP3s, seven loop treatments, four one-shots and eight scored promo videos added to v10. Full original master and prior media are preserved in the ignored local `v10/.media-import-20261225/` folder. The game-ready manifest records per-track source/output SHA256, levels and loop overlap. Manual phone speaker, headphone and full campaign listening remain open; no public beta release or third-party prototype rights clearance is implied.

## Creative direction

An austere, cinematic wilderness score: intimate human scale, long desert horizons, uncertainty, survival, community and reverence. Use acoustic plucked-string, breathy reed/flute, soft frame-drum and hand-percussion timbres, with restrained low strings and warm sustained textures. Keep the sound grounded, spacious, and emotionally nuanced, rather than triumphant Hollywood spectacle. This is a contemporary interpretation inspired by the setting, not a reconstruction of ancient Israelite music. No lyrics, voices, recognizable copyrighted melodies, artist imitation or sound effects embedded in the music. Leave space for narration and the separately mixed desert ambience. Have the Sound plugin establish the original musical identity; reuse the approved theme as the reference for subsequent cues if the tool supports it.

## Generation queue

Generate the title theme first and approve its sound before generating variants. Duration targets are approximate; request a clean loopable boundary without silence for looping cues, a natural resolved tail for one-shots. If the tool offers shorter outputs, keep the actual generated duration and review before adapting; never reconstruct missing music.

| ID / target file | Length | Intended scene and generation prompt |
|---|---:|---|
| manna-theme | 60–90s | Title menu. An original instrumental theme for MANNA: quiet wonder and a sense of an immense journey, distinct memorable identity, ancient Near Eastern-inspired acoustic colour, restrained build and return to a calm opening texture. Seamless loop. |
| dawn-journey | 60–120s | Dawn and purposeful travel. Hopeful but measured forward motion, light percussion and open, airy acoustic textures; gentle energy, not celebratory. Loop. |
| desert-day | 60–120s | Daytime exploration. Spacious, sparse instrumental background for a sunlit harsh wilderness; reflective, minimal rhythmic activity, room for environmental sound. Loop. |
| desert-night | 60–120s | Night travel and watch. Quiet, cool, watchful, low detail; not horror, no sudden sounds, little percussion. Loop. |
| camp-rest | 60–120s | Camp and crew management. Warm, communal and contemplative, tactile acoustic colours, calm pacing, unobtrusive over dialogue. Loop. |
| sacred-moment | 60–120s | Biblical story, Sabbath and observances. Reverent, restrained, solemn yet compassionate; unusually spacious, no sermon or singing, suitable beneath read-aloud. Loop. |
| danger-raid | 60–120s | Fictional game danger and battle. Tense, urgent and restrained, sparse percussion and acoustic low texture; no gunfire or screams; leave space for warnings. Loop. |
| judgement | 5–10s | Court decision transition. A short neutral reflective instrumental punctuation, neither declaring victory nor guilt. One-shot. |
| victory | 5–10s | Battle success. Relief and restrained gratitude rather than conquest spectacle. One-shot. |
| defeat | 5–10s | Battle loss. A sober, compassionate musical transition, no melodrama. One-shot. |
| journey-complete | 10–20s | Campaign completion. Satisfying, reflective closure in the same musical identity. One-shot. |

All entries: **generated and installed in v10**. Prefer a lossless master where the Sound plugin provides one; preserve original file and tool metadata. Use stable IDs, plus versioned master files if more than one take is delivered. No empty or disguised placeholder audio files.

## Integration and acceptance

- Keep master captures in a clearly documented source location; place only approved, game-ready exports in `assets/audio/music/` (e.g. `manna-theme.mp3`). Preserve existing prototype source recordings until replacement is verified; do not ship uncredited prototypes in the final release.
- Store source, generation date, actual duration, input prompt, model/tool metadata, usage terms and checksums in the audio inventory; verify commercial game and trailer permission before copying to a distribution.
- Check actual decoded duration, peak headroom (target ≤ −1 dBTP), comparable integrated loudness (initial target around −20 LUFS-I for music), clean transitions, compatibility and package size. Use gain adjustment or trimming of authorized generated files only. Listen to at least three repeats of each loop for audible discontinuity. Retain quiet passages.
- Use existing four-channel mixer, master mute, browser gesture unlock, narration ducking and page visibility behaviour. Only select loaded, approved cues. Suggested priorities for later runtime wiring: menu/title; pause keeps the current cue at lower gain; danger overrides ordinary field state; story/observance overrides camp/day; camp/rest overrides travel; otherwise dawn, day or night. No cue restart just because a panel opens or a day rolls over. Trigger one-shot cues once per resolved event, not every frame or on reopening a result. Never double-trigger from replay. Provide silent fallback for missing/unavailable tracks.
- Verify all four languages and text sizes, narration intelligibility, offline precache, mute/background recovery and storage size; listen on a phone speaker and headphones. Update local v9 preview only, leaving v8 active. 
