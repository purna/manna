# MANNA — Facebook Instant Games local upload candidate

This is a separate **local upload candidate**, not a published or approved Facebook game. The active development milestone is 0.8.0 (v8); rebuild and validate before producing a new candidate. The earlier 0.7.0 package remains historical evidence.
The standard browser/PWA build in `dist/` is unchanged by the Facebook packaging process. Sharing the ordinary game at https://purna.github.io/manna/ on Facebook is separate from hosting and playing an Instant Game in Facebook.

## Build

From the repository root:

```sh
npm run build
node scripts/build-facebook-game.mjs
node --test integrations/facebook/instant-platform.test.mjs
```

Upload artifact: `integrations/facebook/dist/manna-facebook-0.8.0.zip` (the filename follows the game version).
A loose copy is also in `integrations/facebook/dist/bundle/`. The ZIP has `index.html` and `fbapp-config.json` directly at its root, not an enclosing folder.
Output directories are ignored by Git and can be regenerated. The packager uses the standard macOS/Linux `zip` and `unzip` commands.

## What's included

- Active Manna game, local game assets, English/Spanish/Hebrew/Arabic locale files, models, audio, maps and game logic.
- Meta Instant Games SDK 8.0 and Zero Permissions initialization in `instant-platform.js`. Manna waits for initialization and locale readiness before booting, then signals 100% and starts the SDK game session.
- Required `NAV_BAR` navigation setting in `fbapp-config.json`. Orientation is left unspecified because the web game adapts to desktop and mobile.
- No Meta identity, player name, data collection, permissions, ads, purchases, or external game-player link is implemented.
- No PWA manifest/service worker or promo/landing pages. Web journey-link sharing is hidden in this version; browser-local saves and file import/export remain, subject to host support.
- Google font requests are removed to reduce CSP requirements; the bundled Cinzel font and standard serif fallback are used. No network access is needed for game assets.

## Nigel's one-time developer setup and remaining verification

1. Sign into Meta for Developers, create an eligible game app and select Instant Games with Network Enabled Zero Permissions (NEZP), SDK 8.0. Follow the dashboard's current developer/account eligibility steps.
2. Complete the app details, icon, screenshots, platform/age declarations, privacy policy and terms, and data-deletion/privacy review requirements as applicable. Do not claim cross-device progress: the existing game stores progress locally, and persistence in Meta's embedded browser is not yet verified.
3. Use the Instant Games bundle upload area in the App Dashboard; upload the ZIP as a test bundle, rather than providing the GitHub Pages URL. Manual bundle upload is supported; no access token or App ID is required by this local script.
4. Test it in Meta's test environment on desktop and supported mobile players. Verify WebGL, touch, audio unlock, language choice, save reload and privacy controls, any unsupported/browser-blocked UI, first-load time, and landscape/portrait behavior. Declare only required network domains in the platform's Content Security Policy (SDK is served by Meta).
5. Request applicable access (including Zero Permissions access), complete App Review, and only release when Meta approves it. The actual platform SDK, sandbox, game account and reviewer acceptance are **not** verified by the local mock tests.

## Official references (checked December 2026)

- [Meta Games changelog](https://developers.facebook.com/documentation/games/whats-new/changelog/): SDK 8.0 / NEZP for new games, legacy Web Games sunset, October 12 bundle configuration and 400 MB limit, December 2 restriction on external game-player links, manual bundle upload.
- [Meta official SDK 8.0 HTML template](https://raw.githubusercontent.com/meta/meta-instant-games-unity-plugin/main/Assets/WebGLTemplates/FB/index.html): SDK version marker, SDK URL template and initialization sequence.
- [Meta official SDK API reference](https://meta.github.io/meta-instant-games-unity-plugin/documentation/API_REFERENCE.html): SDK startup and loading progress.
- [Lifecycle guide](https://developers.facebook.com/docs/games/instant-games/guides/lifecycle/).
- [Meta app review introduction](https://developers.facebook.com/docs/resp-plat-initiatives/app-review/introduction/).

Legacy Facebook Canvas/Web Games are not the recommended route for a new game: the platform requires the current Instant Games system. A 400 MB limit is not a target; keep the HTML5 bundle as small as practical.
