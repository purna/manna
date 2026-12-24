# Mobile Journey controls — v9 preview

The default is tap-to-move; no permanent joystick. Tap valid ground to walk over a verified route; tap a reachable station, market, villager, campfire or spring to approach the target and use the existing interaction. Trials allow their existing wood/stone actions; the main campaign still sends crews for resources. The route never grants free food/water or bypasses station requirements. Water/cliff/collision checks are shared with normal walking; unreachable targets are rejected with localized feedback. The route is an input hint, not saved progression, and is cancelled by a new gesture, manual movement, a modal or an obstruction.

Drag one finger to pan, pinch two fingers to zoom, tap the recenter icon to return to Moses. Drag/pinch do not issue accidental walking or defense placements. In Settings → Controls, choose **Tap and joystick** for the optional analog stick; it releases on pointer-up, cancel and focus loss. Screen-oriented controls remain in the same physical orientation in Arabic/Hebrew. Mobile action buttons offer Eat, Drink and contextual Interact. Building/defence mode keeps its original pointer controls, and keyboard navigation remains available.

## Preview
Build only v9, leaving v8 and the flat release unchanged:
```sh
cd v9
../node_modules/.bin/vite build
python3 -m http.server 5509 --directory dist
```
Then open localhost:5509/index.html?lang=en (or es, he, ar). Use the isolated port to avoid sharing browser saves with the current release.

## Verification
Node tests cover open route, obstacles and unreachable paths, interaction approach, diagonal corner and cliff rejection. Browser checks use an isolated profile, with the world renderer substituted for mobile layout; tap on actual game canvas, route movement, drag/pinch/pointer release, optional controller settings and localization were tested at 320×640, 390×844 and short landscape. Actual physical iOS/Android touch devices remain a beta acceptance check.

## Mobile overlap regression — 24 December 2026
The first rectangle audit found actual overlaps in 414 of 520 combinations (mostly the independently positioned tutorial, survival HUD, camera buttons and stage menu). Replaced those offsets with three coordinated regions: a compact top toolbar, one measured scrollable survival/collection stack, and a stacked bottom dock. On mobile the camera controls open on demand in the same space as the movement controls. Guidance is collapsible and, when expanded in short landscape, occupies a bounded right-side column. The five stages stay in a single row with icons and accessible labels. Defense tools use the right side in landscape and temporarily fold when the camera tray is opened in short viewports. Nonessential camp summary chips are omitted on short screens rather than placed over the action controls; the Camp panel still exposes them.

- 624 field layouts: all 13 portrait/landscape sizes, four locales, 100% and 140% text, collapsed/expanded HUD, tap/joystick, guidance and camera tray. **0 measured clashes or offscreen rectangles** after fixes.
- 384 panel layouts: eight sizes, all four locales, both text sizes: Camp, Assign the Tribes, Journey map, Settings, Defend and Defend with camera. **0 measured lateral overflow, offscreen sheet/controls or defense dock collisions**. Vertical scrolling remains intentional for long panels.
- 346 game regression tests passed; previous gesture and four-language touch regression also passed on the final build.
- Sizes: 320×568, 360×640, 375×667, 390×844, 412×915, 430×932, 600×960, 768×1024, 568×320, 667×375, 844×390, 915×412 and 1024×600 CSS pixels.
- Reproduce: build v9, then run `PLAYWRIGHT_PATH=/path/to/playwright node tests/mobile-field-layout-browser.cjs` and `PLAYWRIGHT_PATH=/path/to/playwright node tests/mobile-panel-layout-browser.cjs` from v9. Isolated Chromium captures the actual DOM with a substituted world renderer. Physical phone/browser safe-area and real touch/performance testing remain outstanding. v8 and the release selector were not changed.
