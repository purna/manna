# Mana — AI instructions


## Scope — 1.0.0-beta.1 (24 December 2026)

Work in `v10/`. This is the private beta development baseline, copied from the latest v9 source. V9 remains the default root release and its files are preserved. Use the beta-specific commands in [README.md](README.md) and [beta acceptance checklist](BETA_ACCEPTANCE.md). All older version headings and evidence below are historical; new results must be recorded against v10. Keep save and accessibility keys compatible, and do not publish without owner approval.

## Context loading
Read this file first. Open `ARCHITECTURE.md` for runtime/asset structure, `FEATURES.md` for current feature status, `TESTING.md` for verification, and `IMPROVEMENTS.md` for backlog items. Avoid loading the large minified bundle except when searching for a specific symbol.

## Implement
- Preserve published paths and runtime behavior: `index.html`, `assets/index-*.js`, `assets/index-*.css`, `js/tribes.json`, `plugins/*`, `assets/audio/*`, and fonts.
- The game has a local Vite + Three.js source under `js/` and `styles/`. Edit the source and rebuild (`../node_modules/.bin/vite build` inside v9; beta Pages build for v10); do not hand-patch generated bundles in `dist/` or stale `assets/index-*.js` files.
- 3D model assets live in `models/blender/` (`.blend`) and `models/glb/` (`.glb`). Keep names stable, origins grounded, scale consistent, and export GLBs with transforms applied.
- Gameplay/state changes must preserve save/load compatibility where practical (`localforage` save data), accessibility controls, audio behavior, and tribe/household tuning data in `js/tribes.json`.

## Verify and report
- Run beta checks from the repository root: `npm run test:beta`, `npm run test:viewer`, `npm run test:beta:campaign`, `npm run build:beta`, `npm run test:text`, `npm run test:dialogues`; regenerate review inventories only with an explicit beta target (shared legacy helpers currently select the stable v9 distribution). Never commit, push or publish on the owner’s behalf without a specific request. For static changes, verify file references and JSON validity; do not claim unrun browser checks passed.
- For model changes, record Blender export/validation steps and note that runtime GLB loading may require source/build integration.
- Update `FEATURES.md`/`IMPROVEMENTS.md` for status changes, `ARCHITECTURE.md` for structure/interface changes, and `CHANGELOG.md` for meaningful shipped changes.
- Report changed files, checks/results, affected paths, and remaining risks.

## Art & content rules

- **No emoji anywhere in the game UI.** Icons, motifs, badges and glyphs must be inline SVG or hand-drawn pixel-style canvas shapes. This covers tribe motifs, role icons, HUD buttons and any future iconography.
- Tribe motifs follow the traditional emblems (rising sun, walls, breastplate, lion, scales, hind, tent, olive tree, burdens, ship, wheat sheaf, wolf) drawn as simple geometric SVG so they read at 16–34px inside shield badges.
- Static graphics live in `assets/graphics/` (`tribes/`, `roles/`, `ui/`), one self-contained SVG per icon; the game currently renders these inline (identical markup), and the folder is the canonical source. Add a folder to the `vite.config.js` copy list before referencing files from the runtime.
