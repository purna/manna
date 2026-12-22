# MANNA v6 — Game source

This is the current playable Manna project (game version 0.6.0). See the [root README](../README.md) for game status, build instructions, play links and remaining work.

- [Play MANNA](https://purna.github.io/manna/)
- [GitHub repository](https://github.com/purna/manna)

The repository-root commands develop, verify and publish this version:

```bash
npm run dev
npm test
npm run test:campaign
npm run build:pages
```

The root build stages the local game at `dist/index.html` (no version subdirectory), with promotional pages at `dist/landing.html`, `dist/en.html` and `dist/es.html`. For a game-only build, from this directory run `npm run build` (output: `v6/dist/`). Use the normal root build for Pages rather than manually copying generated assets.

Source entry point: `index.html`. Classic game modules live in `js/game/`; localisation is in `locales/`, authored map data in `js/location-map.json`, and validated terrain overrides in `js/location-terrain-scenes.js`.

The current v6 retains the previous browser save keys and Chronicle recovery flow. Export an existing save before testing substantial balancing or terrain changes.

- [Current implementation plan and next steps](../docs/IMPLEMENTATION_PLAN.md)
- [Feature tracker](FEATURES.md)
- [Architecture](ARCHITECTURE.md)
- [Changelog](CHANGELOG.md)
- [Testing guide](TESTING.md)
- [Terrain authoring workflow](../docs/patches/MANNA_TERRAIN_SCENE_IMPORT.md)
