# MANNA — local installation, sharing and release

The canonical public language landing is **https://purna.github.io/manna/** and the active development source is **v8 (game version 0.8.0, in progress)**. The production build goes directly into `dist/`; the normal website, Chrome extension and Facebook Instant Games package all are built from the active source; the public 0.8 release is not yet verified.

## Gameplay gallery

The landing and language information pages include eleven actual v7 baseline screenshots inherited in `v8/assets/social/gallery/`. Each language page shows its own real in-game screenshots, with localized captions and gallery controls. Each 28-second trailer shows that same language and uses animated gameplay explanations and has a clean MANNA end card without a fixed URL or unclickable button. Use `node scripts/build-landing-gallery.mjs` to regenerate the shared gallery markup. No autoplay, and the images can be opened full-size.

## Share cards

The screenshot cards use the captured gameplay image `promo/source/shot2.png` (from the December 16 game capture), with the original camp, Tabernacle, tents and Pillar of Cloud visible.

| Source asset (edit in v8) | Size | Purpose |
| --- | --- | --- |
| `assets/social/manna-landscape.jpg` | 1200 × 630 | Normal desktop/social Open Graph and X large-image card |
| `assets/social/manna-portrait.jpg` | 1080 × 1350 | Portrait mobile sharing and downloadable social image |
| `assets/social/gameplay-screenshot.jpg` | 1280 × 695 | Actual gameplay screenshot in the installation manifest |

The **Share game**, **Facebook** and **X / Twitter** controls are available on the start and pause panels, promotional landing page and each language's information and portrait pages. They share the selected language, never a player's private save or journey code.

| Language | Desktop share URL (site-relative) | Mobile portrait share URL |
| --- | --- | --- |
| English | `en.html` | `share-portrait.html` |
| Español | `es.html` | `share-portrait-es.html` |
| עברית | `he.html` | `share-portrait-he.html` |
| العربية | `ar.html` | `share-portrait-ar.html` |

Each has static localized Open Graph/X titles and descriptions. Spanish, Hebrew and Arabic cards have localized promotional copy and the original screenshot background (`manna-landscape-{es,he,ar}.jpg` and `manna-portrait-{es,he,ar}.jpg`); download either format from the portrait page. The titles and descriptions also follow the active language in native sharing and X draft text. Facebook receives the localized URL, not an injected post. Native sharing falls back to copying that same URL. X uses the landscape card for both orientations. Social networks decide their final crop, preview and link-cache behavior. Nothing posts automatically. After publishing, use the [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) to check the actual previews.

To regenerate the six localized screenshot cards, use `node scripts/render-localized-share-cards.mjs` with Playwright and Chromium (set `CHROME_BIN` for a specific installed Chrome).

The playable page and promotional language pages now include canonical URLs, descriptions, Open Graph and X metadata and language alternates. The game has truthful WebApplication/VideoGame JSON-LD, sitemap and a robots file. No invented ratings, reviews, or search ranking guarantees. Submit the published sitemap to Search Console if the domain/property is verified.

## Install the web game (PWA)

On the published HTTPS game, click **Install game** in the menu or use the browser's Install app / Add to Home Screen command. For local testing:

```bash
npm run build
python3 -m http.server 5500 --directory dist
```

Open http://localhost:5500/ in Chrome/Edge or an appropriate mobile browser, choose a language and click Play. The game runs at `game.html`, while the installed PWA launches directly into the game using the selected language’s manifest and explicit language launch URL. The installed app retains its original identity and save origin. A direct `file://` tab is not a service-worker install origin. Browser support differs; iPhone/iPad users can use their browser's Add to Home Screen option.

The first successful online installation precaches the versioned game code, all four languages, maps, models, audio, graphics, fonts and icons. Let that load complete before disconnecting. The normal local journey save stays in the same website origin; use the Export save option for a backup. Trailer/online sharing and external geography/research links naturally require connectivity.

The 192/512 icons and maskable icon are rendered from the project's existing pillar logo. A root-relative manifest scope is preserved by the build. The worker confines its fetch/cache handling to this game and waits for the player's update acceptance. It does not clear neighboring projects' registrations. Local isolated Chromium testing checked manifest installability (zero reported errors), full precache availability, and a fresh menu boot with networking disabled; the GPU renderer was substituted for that browser test. Real-device installation remains the final platform check.

## Other installable versions

- **Desktop Chrome extension:** `npm run build:chrome`, or after the Pages build `node scripts/build-chrome-extension.mjs`. Load the unpacked folder `extensions/chrome/dist` under Chrome Extensions → Developer mode. See [extension instructions](../extensions/chrome/README.md). No Web Store publication; extension and website saves have separate origins.
- **Facebook Instant Games:** after the final web build run `node scripts/build-facebook-game.mjs`, then see [Meta packaging and review instructions](FACEBOOK_INSTANT_GAMES.md). This is a separate SDK 8.0 upload candidate, not the Facebook share card and not a published app. Actual Meta developer-account configuration, hosted sandbox QA and app review are necessary.

Official references: [Chrome manifest installability](https://developer.chrome.com/docs/lighthouse/pwa/installable-manifest), [Chrome PWA installation](https://developer.chrome.com/docs/modern-web-guidance/guides/pwa/install-web-app), [Meta sharing](https://developers.facebook.com/docs/sharing/webmasters/), [Google software app structured data](https://developers.google.com/search/docs/appearance/structured-data/software-app), [Meta Instant Games changelog](https://developers.facebook.com/documentation/games/whats-new/changelog/).
