# MANNA — Forty Years in the Wilderness

An Exodus-inspired wilderness survival, settlement-management and campaign game. Lead the Israelites as Moses, gather manna, manage resources, defend the camp and guide the people towards the Holy Land.

## Play

- [Landing page](https://purna.github.io/Mana/)
- [English](en.html)
- [Español](es.html)

The landing page offers English and Spanish entry points. Each language page includes the game information and an embedded promotional video.

[![MANNA promotional video poster](promo/manna-promo-poster.jpg)](promo/manna-promo.mp4)

[Watch the MANNA promo](promo/manna-promo.mp4)

## Current development

The Pages build publishes the v5 game under `v5/`. The language pages open `v5/index.html?lang=en` or `v5/index.html?lang=es`.

- [v5 source](v5/)
- [v4 feature inventory](v4/FEATURES.md)
- [Product direction](docs/SOURCE_OF_TRUTH.md)
- [Campaign implementation plan](docs/IMPLEMENTATION_PLAN.md)

## Development

From the repository root

```bash
npm install
npm run build:pages
python3 -m http.server 5500 --directory dist
```

Open http://localhost:5500/ for the landing page. The game loads its translation files over HTTP.

For game development

```bash
cd v5
npm install
npm run dev
npm test
npm run build
```

## Historical versions

- `v1/` — the original Three.js game.
- `v2/` — the isometric prototype.
- `v3/` and `v4/` — earlier campaign builds retained for reference.
