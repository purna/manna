# MANNA — itch.io HTML5 edition (1.0.0)

Upload **MANNA-1.0.0-itch-html5.zip** as the playable browser build. It contains the game directly at index.html, all four languages (select under Settings → Accessibility), original music and effects, the complete 42-station terrain catalog and canonical campaign, story, court and tactical systems. No service worker or separate PWA install button runs in the itch.io embed. Press kits and promotional videos remain on the official landing pages:

- https://purna.github.io/manna/#press-kit
- https://purna.github.io/manna/es.html#press-kit
- https://purna.github.io/manna/he.html#press-kit
- https://purna.github.io/manna/ar.html#press-kit

## Itch.io upload
1. On your game's edit page choose **HTML Game** as the kind of game.
2. Upload the ZIP and mark it as playable in the browser.
3. Use an initial viewport of 1280 × 720, enable fullscreen and mobile-friendly launch.
4. Save as a draft and preview on desktop and a physical phone before publishing.
5. Browser saves belong to the itch.io origin, not GitHub Pages; players can use export/import to transfer their journeys.

See https://itch.io/docs/creators/html5 for official instructions.

Rebuild from the repository root with `npm run build:itch`. The independently generated upload ZIP is deliberately ignored by git. The ordinary website, extension and Facebook packages are not changed by the itch.io packaging script.
