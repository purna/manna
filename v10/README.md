# MANNA v10 — 1.0.0

Promoted from the private beta to public 1.0 release source on 26 December 2026 with owner approval. The root selector now builds v10; v9 is retained as rollback. The remaining manual and real-device QA is recorded in [release readiness](RELEASE_1_0.md).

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
- Chrome: `v10/release-preview/chrome/dist/` (numeric MV3 version 1.0.0).
- Facebook: `v10/release-preview/facebook/dist/` (local package only).
- [Beta acceptance and manual testing](BETA_ACCEPTANCE.md) · [physical-device and local report instructions](playtest/README.md)
- [Previous candidate evidence](FINAL_0_9_QA.md)
- [Architecture](ARCHITECTURE.md) · [Testing](TESTING.md) · [Changelog](CHANGELOG.md)

The normal Pages build, terrain importer and editorial tools now target v10. Commands with :beta in their names remain supported as isolated local preview builds. For publication use the root Pages workflow; Chrome and Facebook packages are local candidates only.
