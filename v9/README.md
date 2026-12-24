# MANNA v8 — Game source

This is the separate **0.9.0 Journey-controls preview**, copied from the completed v8 local release candidate on 24 December 2026. The root release selector remains v8. Build in this folder (`../node_modules/.bin/vite build`); serve the preview on its own origin (`python3 -m http.server 5509 --directory dist`) to keep test saves separate. See [mobile Journey controls](MOBILE_JOURNEY.md).

- [Play MANNA](https://purna.github.io/manna/)
- [GitHub repository](https://github.com/purna/manna)

The repository-root commands develop, verify and publish this version:

```bash
npm run dev
npm test
npm run test:campaign
npm run build:pages
```

The root Pages build stages the landing at `dist/index.html` and playable game at `dist/game.html` (no version subdirectory), with localized pages at `dist/en.html`, `dist/es.html`, `dist/he.html` and `dist/ar.html` and compatible `dist/landing.html`. For a game-only build, from this directory run `npm run build` (output: `v8/dist/`). Use the normal root build for Pages rather than manually copying generated assets.

Source entry point: `index.html`. Classic game modules live in `js/game/`; localisation is in `locales/`, authored map data in `js/location-map.json`, and validated terrain overrides in `js/location-terrain-scenes.js`.

The inherited campaign retains the previous browser save keys and Chronicle recovery flow. Export an existing save before testing substantial balancing or terrain changes.

- [0.8 milestone acceptance plan](../docs/MANNA_0_8_ACCEPTANCE.md)
- [Current implementation plan and next steps](../docs/IMPLEMENTATION_PLAN.md)
- [Feature tracker](FEATURES.md)
- [Architecture](ARCHITECTURE.md)
- [Changelog](CHANGELOG.md)
- [Testing guide](TESTING.md)
- [Terrain authoring workflow](../docs/patches/MANNA_TERRAIN_SCENE_IMPORT.md)

## Install and share

The default web build is installable at HTTPS or localhost after its first online load, with the complete game runtime cached. See [Share cards, SEO and local installation](../docs/INSTALL_AND_SHARE.md), [Chrome extension](../extensions/chrome/README.md) and [Facebook Instant Games packaging](../docs/FACEBOOK_INSTANT_GAMES.md). Editable base SVG map artwork lives in [assets/maps](assets/maps/README.md).

### Reading accessibility

Settings → Accessibility offers 100%, 120%, and 140% text in game sheets, plus optional Read aloud and normal/slow speech. Once enabled, a listening button appears on story, station, court, map, Journey, trial-result and monthly-report panels. It reads visible text in the selected game language, including ruling options without exposing hidden answers. The voice preview uses the browser’s speech engine; actual device voices and offline speech availability vary. Preferences are stored in the browser, independently of journey saves. Master mute and closing/changing the panel stop narration.

On phone-width screens, Assign the tribes has a native tribe selector. Choose a particular tribe to edit its crew plan and contributions or All tribes to add/remove one crew per eligible tribe. The latter never reallocates existing jobs automatically. Forecast and exact collection history use stacked cards without horizontal scrolling; desktop retains the table.

Battle collections are separate receipts in the tribe assignment and dossier screens and Projected stores → Collection history. Captured silver and flocks are credited to actual balances at battle settlement, with camp and tribal allocations reconciled exactly. Recovered goods are tracked separately; older saved inventory is retained but previous receipts cannot be reconstructed.
