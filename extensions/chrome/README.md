# MANNA — desktop Chrome extension (Manifest V3)

This packages the **full active Manna game** (v8 development source, 0.8.0), not a shortcut to the website. The source of truth is the ordinary web distribution; the extension launcher opens its own bundled copy of index.html in a full browser tab. Maps, English, Spanish, Hebrew and Arabic content, game logic, audio, models and the Judgement module are included. The extension has **no access permissions for websites or browsing data**. Its toolbar action only opens the local game.

## Build and install locally

1. In the project's root folder run `npm run build:chrome`. This builds the active v8 web distribution and copies it into `extensions/chrome/dist/` with the MV3 manifest and launcher. If the web distribution was just rebuilt, `node scripts/build-chrome-extension.mjs` packages it without repeating the build.
2. On desktop Chrome, go to `chrome://extensions`.
3. Enable **Developer mode**, then choose **Load unpacked**.
4. Select the folder `extensions/chrome/dist` (not the parent folder). Click the MANNA icon in Extensions or pin it to your toolbar to launch the game.
5. For a game update, rebuild into the same folder and click **Reload** on the extension's card. Don't uninstall or delete the browser profile if you want to retain your saves.

Run `node scripts/test-chrome-extension.mjs` after packaging to validate the generated manifest, launch action, bundled data and public share URLs.

The build disables the website service-worker registration in the extension copy. Extension updates are handled by Chrome instead. It also strips the web-app manifest and external Google font links; local bundled fonts/system fallbacks remain. Journey share URLs still point to the public game rather than the private extension URL.

## Saves and offline play

The extension's `chrome-extension://` origin has its own localStorage. Your existing website/PWA saves are **not copied automatically**. Use MANNA's existing export-save and import-save functions to transfer journeys. Save a JSON backup before replacing or removing an extension. The unpacked extension runs locally without a web server; public social links/share URLs naturally need internet when opened. Desktop Chrome extensions do not run as installed Chrome extensions on Android or iOS; use the installable web app there.

## Publishing later

This is a **local unpacked developer package**, not a published Chrome Web Store listing. A public release requires a developer account, a zipped extension package, a listing/privacy disclosures and Chrome Web Store review. No account or publication was requested or attempted; no real Chrome profile was changed in testing.

Official references:
- [Load an unpacked extension](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world)
- [Manifest V3 requirements](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
- [Extension content security policy](https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy)
- [Chrome Web Store publishing](https://developer.chrome.com/docs/webstore/publish)
