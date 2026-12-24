# v9 accessibility and interface polish

## Player-facing controls

Settings is now reachable from the title menu before starting a campaign, or from the field. In Accessibility:

- Text sizes 100%, 120% and 140% remain available. **Reading font** adds a simpler sans-serif option to dialogue, menus and instructions; historical brand wordmark remains intact.
- **High contrast** has System (OS contrast preference), Normal, and High. High brightens text and strengthens outlines while keeping the wilderness terrain unchanged. **Animations** has System (OS reduced-motion preference), Full, Quiet and Off. Quiet suppresses nonessential interface animation and uses the existing reduced world-effects mode; Off uses the existing still-world mode. Explicit choices override the OS. Old stored motion preferences migrate unchanged.
- Preferences are local to the app, not the journey save. No unwanted speech; existing optional read-aloud, language-specific voice availability, independent volume and master mute remain unchanged. No new narration is generated.
- Larger mobile settings hit targets, clearer labels, brighter secondary text, common focus styling and selected tab indication.
- The top modal gets an accessible name, dialog semantics, and focus; closed/background overlays and HUD are inert while a modal is open. Tab and Shift+Tab stay in the top dialog. Closing restores the previous visible control or field canvas. The modeless Defend dock is excluded so the scene remains interactive. Opening modals releases held movement keys. Native buttons, editable fields and range sliders keep their expected keyboard behaviour; WASD continues working after returning to field toolbar focus. Settings tabs support arrow/Home/End and RTL.
- Landing pages have localized skip navigation, keyboard-accessible active gallery slide (other slides removed from its tab sequence), reduced-motion style, contrast media query and collapsible transcript of all visual trailer captions and callouts. Trailer has no spoken content; audio remains optional. Real gameplay stills are captioned. No change to game rules, story dates, or save schema.

## Verification

- 353 game tests passed (including two new preference tests).
- Actual v9 entry in isolated Chromium, substituted WebGL renderer: 56 accessibility settings layouts (4 languages × 7 viewport sizes, 100/140%); verified keyboard focus, nested menu/settings restoration, range keyboard input, OS media preferences, persistence and returning to field movement. 91 brand/landing, 40 audio layouts, 624 field and 384 panel cases passed. Journey touch and gesture regression passed in all four languages / three sizes.
- Actual WebGL (desktop Chromium/SwiftShader): new game, first story choice and confirm, auto assignment, day-one crew receipt, eight-times pace option and drawn field. More than one million triangles, context not lost, no page errors. This verifies real rendering and initial progression, not physical-device FPS.
- Five built landing URLs play correct localized trailer, muted; transcript has eight scene descriptions plus end card.
- Manual assistive technology testing with VoiceOver/TalkBack/NVDA, native language editing, physical device testing and full manual campaign still required. This is not a claim of WCAG conformance or full keyboard-only access to every pointer-based 3D interaction.

## Run

```sh
(cd v9 && ../node_modules/.bin/vite build && npm test)
PLAYWRIGHT_PATH=/Users/nigelmorris/node_modules/playwright node v9/tests/accessibility-browser.cjs
PLAYWRIGHT_PATH=/Users/nigelmorris/node_modules/playwright node v9/tests/real-webgl-browser.cjs
PLAYWRIGHT_PATH=/Users/nigelmorris/node_modules/playwright node v9/tests/promo-browser.cjs
```
