# Private MANNA 1.0.0-beta.1 playtest pack

Use a separate test profile or origin; no public release. The v9 stable distribution has not changed. The campaign fixtures below were inherited from v9 and are not continuous beta playthroughs.

## Start safely

1. Export an existing journey before importing any checkpoint. A new beta test origin starts with its own browser storage.
2. From the repository root run `npm run build:beta`, then `npm run preview:beta`. Open http://127.0.0.1:5510/ or /game.html?lang=en. Use a fresh campaign for continuous testing.
3. For physical phones on the same trusted Wi-Fi, stop the loopback preview and run `python3 -m http.server 5510 --bind "$(ipconfig getifaddr en0)" --directory v10/release-preview/dist`. Open http://MAC-WIFI-IP:5510/ on the phone (replace MAC-WIFI-IP with the address printed by `ipconfig getifaddr en0`). Do not port-forward, expose the server to the internet, or serve the repository root. Stop with Ctrl+C after testing. A LAN HTTP origin does not prove HTTPS PWA/offline installation behavior.
4. Record each device/browser, orientation, text scale, journey day, screenshots and observed behavior. Physical Android Chrome and iPhone Safari require the actual handset; desktop emulation is supplemental.
5. For later diagnostic checks, import a checkpoint from `checkpoints/` in the isolated test profile. These synthetic accelerated story snapshots test intended screens, not a full manual campaign.

For normal hands-on performance measurement open `/game.html?lang=en&playtest=1` (same query works with es, he or ar). Play normally for at least 20–30 minutes, then Pause → Download playtest report. It records elapsed/active time, phase, frame rate, quality, WebGL memory counts, optional heap usage, context loss and viewport; no save contents or network telemetry. The report is session-local, so export before refreshing. Attach the JSON with any device notes.

The bounded active-play performance run starts from the actual menu and uses real WebGL, game clock and UI actions, with a disposable browser profile. It records samples in `reports/beta.1/active-soak.json`; it does not certify a human manual playthrough. To run again, use `PLAYWRIGHT_PATH="$HOME/node_modules/playwright/index.js" SOAK_SECONDS=1200 node v10/tests/active-play-soak.cjs` from the root on a persistent Mac browser environment.

| File | Date | What to inspect |
|---|---:|---|
| sinai-arrival.json | day 15 | Early story, route, provisions, camp assignments |
| failed-invasion.json | day 116 | Year 2 Hormah opportunity, court, camp needs |
| second-census.json | day 3333 | Year 40 census, Chronicle, late laws and journey |
| midian.json | day 3340 | Year 40 named encounter, late campaign and epilogue preparation |

## 20–30 minute participant script (English)

- Begin fresh with no coaching: explain what you think the aim is, what manna and provisions mean, and how to assign tribes.
- Start a day with auto assign; change one clan manually, check forecast versus daily deliveries. Find Camp Needs, observe an exhausted supply, preview move and cancel. On a test checkpoint commit a move and confirm wood/stone losses and no collection during travel.
- Journey: tap a valid destination (mobile), drag/pinch or keyboard/camera (desktop). Inspect Journey map, historic first four stops, Scripture source and hidden future locations. Test a water/cliff placement rejection. Confirm a sentry/watchtower preview and observe range/upgrade feedback.
- Test portrait and landscape, large text, contrast, simplified font, reduced motion, muted game and read-aloud if device offers voices. Switch to Spanish if comfortable and check labels.
- Exercise a voluntary encounter and one night defense. Complete a battle, replay and return to results; confirm award/loss applied once. Test a hearing and feedback, Sabbath/appointed times and Chronicle.
- In a separate test profile use a checkpoint to see Year 40, complete the final events and confirm the ending. Export/reimport a save, restart, try offline after installation on a supported origin.
- Note first unclear instruction, any blocked action, inconsistent resources, UI clash, performance or accessibility problem. Do not enter names, addresses, account details or sensitive information.

## Guion breve (español)

- Empieza una partida nueva sin ayuda. Explica el objetivo y comprueba las provisiones y la asignación de tribus.
- Usa la asignación automática, cambia un clan, compara la previsión con lo recogido y comprueba las consecuencias de trasladar el campamento.
- Explora con teclado o pantalla táctil, revisa el mapa y las referencias bíblicas. Comprueba que no se pueda construir en agua o acantilados.
- Prueba en vertical y horizontal, texto grande, contraste alto, movimiento reducido, silencio y lectura en voz alta si está disponible.
- Completa una defensa nocturna y una audiencia; revisa la repetición de la batalla, el sábado, las celebraciones y la crónica.
- Abre un punto de prueba del año 40 en un perfil separado. Prueba guardar, restaurar y jugar sin conexión después de la instalación. Registra los problemas sin datos personales.

## Performance checklist

Record device model, OS/browser version, display size, orientation, quality setting (Auto/On/Off), time to menu, typical FPS shown in Settings, stutters on zoom/pan/day change, memory pressure/heat, offline reconnect and any graphics context loss. Repeat with full and high-performance rendering. Target 60fps desktop/30fps physical mobile; record observed data rather than assuming targets are met.

Use the local `feedback.html` to export anonymous JSON. Severity: **blocker** (can't progress, lost save, crash); **major** (wrong outcome/misleading information or repeated serious UI issue); **minor** (cosmetic, unclear wording). Include steps, expected and observed result; screenshot optional. Do not recruit participants or collect identifying information without owner approval; follow safeguarding and consent requirements for any minors.

## Automated evidence

The reports directory contains six complete controlled campaign traces, all 66 event UI decisions, six named council openings and selected checkpoint outcomes; software WebGL benchmark rows. These are not equivalent to one fully played manual campaign or physical-device acceptance. The tests can be regenerated from `v9/tests/campaign-fast-forward.cjs`, `campaign-checkpoints-browser.cjs` and `performance-browser.cjs`.
