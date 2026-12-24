# Private MANNA 0.9 playtest pack

For local testing, not a released campaign save. Do not publish this folder or send participant details. No recruitment or external messages have been sent.

## Start safely

1. Export any existing journey first. Use an isolated browser profile or a separate local origin so importing a checkpoint **cannot replace your usual game save**.
2. From repo root build v9: `(cd v9 && ../node_modules/.bin/vite build)`.
3. Start the local preview (root remains v8): `python3 -m http.server 5509 --directory v9/dist`. Open `http://localhost:5509/landing.html` or `http://localhost:5509/index.html?lang=en` in that test profile. Use a LAN URL only on a trusted network for a physical phone; local HTTP does not enable all PWA features remotely.
4. Start fresh for first-session onboarding; for the later tests use Settings → Export / Import and a checkpoint from `checkpoints/`. These are **synthetic accelerated story snapshots** created by actual UI choices and date jumps, not fully travelled or perfectly balanced campaigns. Camp geography, population and resource amounts are test fixtures. Use only to verify the intended screens and source links; actual manual journey remains separate.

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
