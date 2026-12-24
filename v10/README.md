# MANNA v10 — 1.0.0-beta.1 development

Private beta baseline copied from the latest v9/0.9.0 source on 24 December 2026. The v9 root release selector and root dist remain unchanged. No public beta launch is authorized.

From the repository root:

```sh
npm run dev:beta             # source development at http://localhost:5510
npm run test:beta            # v10 game regression suite
npm run test:beta:campaign   # controlled full-campaign baseline
npm run build:beta           # version-local Pages, Chrome and Facebook packages
npm run test:beta:packages   # package diagnostics
npm run preview:beta         # local flat preview at http://127.0.0.1:5510/
```

Stop the dev server before starting the preview server. Use a separate browser profile/origin and synthetic or explicitly imported test saves. The stable save keys and installation identity are retained for future migration. Do not overwrite an actual campaign with a test fixture.

- Testable Pages site: `v10/release-preview/dist/` (game.html plus four languages).
- Game-only Vite output: `v10/dist/`.
- Chrome: `v10/release-preview/chrome/dist/` (numeric MV3 version 0.9.99.1, display version 1.0.0-beta.1).
- Facebook: `v10/release-preview/facebook/dist/` (local package only).
- [Beta acceptance and manual testing](BETA_ACCEPTANCE.md) · [physical-device and local report instructions](playtest/README.md)
- [Previous candidate evidence](FINAL_0_9_QA.md)
- [Architecture](ARCHITECTURE.md) · [Testing](TESTING.md) · [Changelog](CHANGELOG.md)

Shared terrain and editorial tools still target the stable v9 selector; do not assume their reports are beta evidence. The normal Pages build and publication workflow remain v9 until the owner approves promotion.
