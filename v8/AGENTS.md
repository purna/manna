# Mana — AI instructions

## Scope
`v8/` is the active 0.8.0 development source of MANNA, a static Three.js browser game. It was copied from the 0.7.0 baseline on 23 December 2026; v7 is retained for comparison and rollback. Work in v8, not historical version folders. See the [0.8 milestone acceptance plan](../docs/MANNA_0_8_ACCEPTANCE.md).

## Context loading
Read this file first. Open `ARCHITECTURE.md` for runtime/asset structure, `FEATURES.md` for current feature status, `TESTING.md` for verification, and `IMPROVEMENTS.md` for backlog items. Avoid loading the large minified bundle except when searching for a specific symbol.

## Implement
- Preserve published paths and runtime behavior: `index.html`, `assets/index-*.js`, `assets/index-*.css`, `js/tribes.json`, `plugins/*`, `assets/audio/*`, and fonts.
- The game has a local Vite + Three.js source under `js/` and `styles/`. Edit the source and rebuild (`npm run build:pages` from the repository root, or `npm run build` from v8); do not hand-patch generated bundles in `dist/` or stale `assets/index-*.js` files.
- 3D model assets live in `models/blender/` (`.blend`) and `models/glb/` (`.glb`). Keep names stable, origins grounded, scale consistent, and export GLBs with transforms applied.
- Gameplay/state changes must preserve save/load compatibility where practical (`localforage` save data), accessibility controls, audio behavior, and tribe/household tuning data in `js/tribes.json`.

## Verify and report
- Run supported checks from the repository root: `npm test`, `npm run test:viewer`, `npm run test:campaign`, `npm run build:pages`, `npm run test:text`, `npm run test:dialogues`; regenerate review inventories as needed. Never commit, push or publish on the owner’s behalf without a specific request. For static changes, verify file references and JSON validity; do not claim unrun browser checks passed.
- For model changes, record Blender export/validation steps and note that runtime GLB loading may require source/build integration.
- Update `FEATURES.md`/`IMPROVEMENTS.md` for status changes, `ARCHITECTURE.md` for structure/interface changes, and `CHANGELOG.md` for meaningful shipped changes.
- Report changed files, checks/results, affected paths, and remaining risks.

## Art & content rules

- **No emoji anywhere in the game UI.** Icons, motifs, badges and glyphs must be inline SVG or hand-drawn pixel-style canvas shapes. This covers tribe motifs, role icons, HUD buttons and any future iconography.
- Tribe motifs follow the traditional emblems (rising sun, walls, breastplate, lion, scales, hind, tent, olive tree, burdens, ship, wheat sheaf, wolf) drawn as simple geometric SVG so they read at 16–34px inside shield badges.
- Static graphics live in `assets/graphics/` (`tribes/`, `roles/`, `ui/`), one self-contained SVG per icon; the game currently renders these inline (identical markup), and the folder is the canonical source. Add a folder to the `vite.config.js` copy list before referencing files from the runtime.
