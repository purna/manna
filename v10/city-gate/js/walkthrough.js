/* City Gate — walkthrough UI.
 * A compact, one-screen-at-a-time presentation of the judgement system for
 * embedding in the game: Step 1 hear the petition, Step 2 the verdict,
 * Step 3 the court adjourns. No roaming chrome, no page
 * scrolling: only the step in play is on screen.
 *
 * CityGate.Walkthrough.boot(root, {
 *   data: window.CityGateData,          // same bundle as the game
 *   casesPerSession: 2, difficulty: 'casual',
 *   onSessionComplete(result) {},        // mirrors the full UI's callback
 *   onVerdict(verdict) {},
 *   onContinue(result) {}                // player closed the court
 * });
 * → api.startSession({ round }) / api.getState() / api.getStanding() …
 */
(function (g) {
  'use strict';
  const CG = (g.CityGate = g.CityGate || {});

  const translate = key => key; // The display localisation adapter translates the rendered text nodes.
  function verdictFeedback(v, current) {
    const correct = !!v.rawCorrect && !v.timedOut;
    const title = v.timedOut ? 'Time expired' : correct ? (v.appealed ? 'Correct on appeal' : 'Correct') : 'Incorrect';
    return { title, correct, detail: !correct && !v.timedOut ? current.wrongRationale || '' : '', rationale: current.rationale || '' };
  }

  async function boot(root, options) {
    options = options || {};
    const data = options.data;
    if (!data) throw new Error('Walkthrough needs CityGateData (city-gate/data/bundle.js)');
    if (CG.Locale) await CG.Locale.load(data).catch(error => console.warn(error));

    const TIER = ['', 'Routine', 'Contested', 'Complex'];
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const caseReading = (c, value) => CG.Locale?.caseReadingText(c, value) ?? value;
    const sign = (n) => (n > 0 ? '+' + n : String(n));
    const cls = (d) => d > 0 ? 'cgw-up' : d < 0 ? 'cgw-down' : '';

    const CSS = `
.cgw-root,.cgw-actions{--cgw-gold:#e8b84a;--cgw-dim:#cbb894;--cgw-ink:#f6e9d0;--cgw-sage:#9dbb74;--cgw-red:#e05a4a;--cgw-line:rgba(232,184,74,.34)}
.cgw-root{height:100%;display:flex;flex-direction:column;text-align:start;color:var(--cgw-ink);
  font-family:'EB Garamond','Cormorant Garamond',Georgia,serif;-webkit-font-smoothing:antialiased}
.cgw-root *{box-sizing:border-box}
.cgw-bar{flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:2px 0 8px;flex-wrap:wrap}
.cgw-chip{font-size:calc(12.5px * var(--manna-text-scale, 1));color:var(--cgw-dim);white-space:nowrap}
.cgw-chip b{color:var(--cgw-gold)}
.cgw-spacer{flex:1}
.cgw-root select{background:#2b1d12;color:var(--cgw-ink);border:1px solid var(--cgw-line);border-radius:8px;padding:5px 8px;font:inherit;font-size:calc(13px * var(--manna-text-scale, 1))}
:is(.cgw-root,.cgw-actions) :is(.cgw-btn-gold,.cgw-btn-ghost){font-family:Cinzel,serif;font-weight:700;letter-spacing:.04em;font-size:calc(13px * var(--manna-text-scale, 1));
  border-radius:8px;cursor:pointer;padding:11px 18px}
:is(.cgw-root,.cgw-actions) .cgw-btn-gold{background:linear-gradient(180deg,#e8b84a,#c9932f);color:#241708;border:0;text-transform:uppercase}
:is(.cgw-root,.cgw-actions) .cgw-btn-gold:hover:not(:disabled){background:linear-gradient(180deg,#f5cf73,#dfa840);color:#241708}
:is(.cgw-root,.cgw-actions) .cgw-btn-gold:disabled{background:#4d3b20;color:#e1cfaa;opacity:1;cursor:default}
.cgw-root .cgw-btn-ghost{background:#24190f;color:var(--cgw-ink);border:1px solid var(--cgw-line);text-transform:none}
.cgw-root .cgw-btn-ghost:hover:not(:disabled){background:#3d2b16}
.cgw-root button:disabled{opacity:.45;cursor:default}
.cgw-root .cgw-btn-ghost:disabled{opacity:1;color:var(--cgw-dim)}
:is(.cgw-root,.cgw-actions) button:focus-visible{outline:2px solid var(--cgw-gold);outline-offset:2px}
.cgw-rail{flex:0 0 auto;display:flex;gap:6px;padding:0 0 8px}
.cgw-rail span{flex:1;text-align:center;font-size:calc(10.5px * var(--manna-text-scale, 1));letter-spacing:.08em;text-transform:uppercase;color:var(--cgw-dim);
  padding:4px 2px;border:1px solid transparent;border-radius:999px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:default}
.cgw-rail span.is-now{color:var(--cgw-gold);border-color:var(--cgw-line);background:rgba(232,184,74,.08)}
.cgw-rail span.is-done{color:var(--cgw-sage)}
.cgw-rail span.can-go{cursor:pointer}
.cgw-rail span.can-go:hover{border-color:var(--cgw-line);background:rgba(232,184,74,.16)}
.cgw-guide{flex:none;margin:0 0 8px;padding:7px 10px;border-inline-start:3px solid var(--cgw-gold);background:#e8b84a14;color:var(--cgw-ink);font-size:calc(13px * var(--manna-text-scale, 1))}
.cgw-root .cgw-disclosure{margin:8px 0;color:var(--cgw-dim)}
.cgw-root .cgw-disclosure summary{cursor:pointer;color:var(--cgw-gold)}
.cgw-register-list{max-height:14rem;overflow:auto;padding-inline-start:24px;font-size:calc(12.5px * var(--manna-text-scale, 1))}
.cgw-register-list li{margin:3px 0}
.cgw-register-search{padding:4px 8px;background:#2b1d12;color:var(--cgw-ink);border:1px solid var(--cgw-line);border-radius:6px}
.cgw-ruling-label{margin:12px 0 0;color:var(--cgw-gold);font-family:Cinzel,serif;font-size:calc(13px * var(--manna-text-scale, 1))}
.cgw-stage{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;overflow:auto;
  border:1px solid var(--cgw-line);border-radius:12px;background:rgba(0,0,0,.25);padding:12px 14px}
:is(.cgw-root,.cgw-actions) .is-hidden{display:none !important}
.cgw-kicker{font-family:Cinzel,serif;font-size:calc(10.5px * var(--manna-text-scale, 1));letter-spacing:.18em;text-transform:uppercase;color:var(--cgw-gold-dim,#b98c34);margin:0 0 8px}
.cgw-stage h3{font-family:Cinzel,serif;font-size:calc(22px * var(--manna-text-scale, 1));color:var(--cgw-gold);margin:0}
.cgw-stage p{margin:9px 0;font-size:calc(14px * var(--manna-text-scale, 1));line-height:1.5;color:#e8dcc4}
.cgw-muted{color:var(--cgw-dim)} .cgw-small{font-size:calc(12.5px * var(--manna-text-scale, 1))}
.cgw-row{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.cgw-petition{border:1px solid var(--cgw-line);border-radius:10px;padding:8px 11px;background:rgba(0,0,0,.25);margin:6px 0}
.cgw-petition p{margin:0}
.cgw-pressure{border:1px dashed var(--cgw-amber,#e8a04a);border-radius:10px;padding:7px 12px;color:var(--cgw-amber,#e8a04a);font-size:calc(13.5px * var(--manna-text-scale, 1));margin:8px 0}
.cgw-badge{display:inline-block;font-size:calc(11px * var(--manna-text-scale, 1));padding:2px 9px;border-radius:999px;border:1px solid var(--cgw-line);color:var(--cgw-gold);margin:0 6px 4px 0}
.cgw-badge.ok{color:var(--cgw-sage);border-color:rgba(157,187,116,.5)}
.cgw-badge.bad{color:var(--cgw-red);border-color:rgba(224,90,74,.5)}
.cgw-timer{font-size:calc(12.5px * var(--manna-text-scale, 1));color:var(--cgw-gold);white-space:nowrap}
.cgw-timer.urgent{color:var(--cgw-red)}
.cgw-options{display:grid;grid-template-columns:1fr;gap:7px;margin:9px 0}
@media (min-width:700px){ .cgw-options{grid-template-columns:1fr 1fr} }
.cgw-root .cgw-opt{display:flex;gap:8px;align-items:flex-start;text-align:start;width:100%;background:rgba(0,0,0,.25);
  border:1px solid var(--cgw-line);border-radius:10px;padding:7px 10px;color:var(--cgw-ink);font-family:inherit;
  font-size:calc(13.5px * var(--manna-text-scale, 1));letter-spacing:0;font-weight:400;line-height:1.35;text-transform:none}
.cgw-opt > span:last-child{font-weight:700}
.cgw-opt .cgw-letter{font-family:Cinzel,serif;color:var(--cgw-gold);flex:0 0 auto}
.cgw-practical-effects,.cgw-practical-report{color:var(--cgw-gold,#e8b84a)}
.cgw-practical-report{margin:9px 0;padding:8px;border:1px solid #e8b84a44;border-radius:7px;background:#e8b84a0d}
.cgw-practical-report p{margin:5px 0}
.cgw-opt small{display:block;color:var(--cgw-dim);font-size:calc(12.5px * var(--manna-text-scale, 1));font-weight:400}
.cgw-root .cgw-opt:hover:not(:disabled):not(.is-selected){border-color:var(--cgw-gold);background:rgba(232,184,74,.07)}
.cgw-opt.is-selected{border-color:var(--cgw-gold);background:rgba(232,184,74,.12)}
.cgw-opt.is-correct{border-color:var(--cgw-sage);background:rgba(157,187,116,.12)}
.cgw-opt.is-wrong{border-color:var(--cgw-red);background:rgba(224,90,74,.12)}
.cgw-root .cgw-opt:disabled{opacity:1}
.cgw-root .cgw-opt.is-removed{color:var(--cgw-dim);text-decoration:line-through}
.cgw-wager{display:inline-flex;gap:6px;flex-wrap:wrap;margin:0 0 0 6px;vertical-align:middle}
.cgw-wager button{background:rgba(0,0,0,.25);border:1px solid var(--cgw-line);color:var(--cgw-ink);text-transform:none;font-family:inherit;
  font-size:calc(12.5px * var(--manna-text-scale, 1));letter-spacing:0;font-weight:400;padding:4px 10px;border-radius:8px}
.cgw-wager button b{color:var(--cgw-gold);font-family:Cinzel,serif;font-size:calc(12px * var(--manna-text-scale, 1));margin-right:5px}
.cgw-wager button small{color:var(--cgw-dim)}
.cgw-wager button.is-selected{border-color:var(--cgw-gold);background:rgba(232,184,74,.12)}
.cgw-verdict{border-radius:10px;padding:8px 12px;margin:6px 0;border:1px solid var(--cgw-line)}
.cgw-verdict.is-blessing{border-color:rgba(157,187,116,.6);background:rgba(157,187,116,.08)}
.cgw-verdict.is-penalty{border-color:rgba(224,90,74,.6);background:rgba(224,90,74,.08)}
.cgw-verdict h4{font-family:Cinzel,serif;margin:0 0 4px;font-size:calc(18px * var(--manna-text-scale, 1))}
.cgw-verdict.is-blessing h4{color:var(--cgw-sage)} .cgw-verdict.is-penalty h4{color:var(--cgw-red)}
.cgw-hint{position:relative;border:1px solid rgba(232,184,74,.55);border-left:4px solid var(--cgw-gold);border-radius:12px;padding:10px 14px 10px 50px;font-size:calc(13.5px * var(--manna-text-scale, 1));line-height:1.55;background:linear-gradient(180deg,rgba(232,184,74,.16),rgba(232,184,74,.05));margin:9px 0;box-shadow:0 0 22px rgba(232,184,74,.14),inset 0 1px 0 rgba(255,236,190,.1);color:#f2e6cc}
.cgw-hint::before{content:"";position:absolute;left:13px;top:12px;width:26px;height:26px;background:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><g fill='%23e8b84a' opacity='.38'><rect x='3' y='2.5' width='18' height='19' rx='3.5'/></g><g fill='none' stroke='%23e8b84a' stroke-width='1.7' stroke-linecap='round'><path d='M6.5 6.5h11M6.5 10h11M6.5 13.5h7'/></g></svg>") no-repeat center/contain}
.cgw-h-label{display:block;font-family:Cinzel,serif;font-size:calc(10.5px * var(--manna-text-scale, 1));letter-spacing:.16em;text-transform:uppercase;color:var(--cgw-gold);margin:0 0 3px}
.cgw-h-label.cites{margin-top:9px}
.cgw-h-cite{display:inline-block;font-size:calc(12px * var(--manna-text-scale, 1));border:1px solid rgba(232,184,74,.5);border-radius:999px;padding:2px 10px;margin:3px 5px 0 0;background:rgba(0,0,0,.32);color:#ecd9ac;letter-spacing:.03em}
.cgw-v-hero,.cgw-s-hero{display:flex;gap:14px;align-items:center;margin:2px 0 12px}
.cgw-v-medal,.cgw-s-medal{flex:none;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;border:1px solid var(--cgw-line);background:radial-gradient(circle at 35% 28%,rgba(255,240,210,.14),rgba(0,0,0,.4))}
.cgw-v-medal svg,.cgw-s-medal svg{width:44px;height:44px;display:block}
.cgw-s-medal{color:#e8b84a;border-color:rgba(232,184,74,.6);box-shadow:0 0 24px rgba(232,184,74,.2)}
.cgw-verdict.is-blessing .cgw-v-medal{color:#e8b84a;border-color:rgba(232,184,74,.6);box-shadow:0 0 24px rgba(232,184,74,.22)}
.cgw-verdict.is-penalty .cgw-v-medal{color:#e0685a;border-color:rgba(224,90,74,.6);box-shadow:0 0 24px rgba(224,90,74,.18)}
.cgw-v-title,.cgw-s-title{font-family:Cinzel,serif;font-size:calc(24px * var(--manna-text-scale, 1));margin:0;letter-spacing:.02em}
.cgw-s-title{color:var(--cgw-gold)}
.cgw-verdict.is-blessing .cgw-v-title{color:var(--cgw-sage)} .cgw-verdict.is-penalty .cgw-v-title{color:var(--cgw-red)}
.cgw-v-issue,.cgw-s-sub{font-size:calc(13px * var(--manna-text-scale, 1));color:var(--cgw-dim);margin:3px 0 0;font-style:italic}
.cgw-v-stats{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}
.cgw-v-stat{flex:1;min-width:92px;border:1px solid var(--cgw-line);border-radius:10px;padding:7px 10px;text-align:center;background:rgba(0,0,0,.28)}
.cgw-v-stat b{display:block;font-family:Cinzel,serif;font-size:calc(18px * var(--manna-text-scale, 1));color:var(--cgw-gold)}
.cgw-v-stat b.up{color:var(--cgw-sage)} .cgw-v-stat b.down{color:var(--cgw-red)}
.cgw-v-stat small{font-size:calc(10px * var(--manna-text-scale, 1));letter-spacing:.12em;text-transform:uppercase;color:var(--cgw-dim)}
.cgw-v-rows{display:flex;flex-direction:column;gap:6px;margin:0 0 8px}
.cgw-v-row{display:grid;grid-template-columns:150px 1fr;gap:10px;align-items:baseline;border:1px solid var(--cgw-line);border-radius:10px;padding:8px 12px;background:rgba(0,0,0,.28)}
.cgw-v-row .k{font-family:Cinzel,serif;font-size:calc(10.5px * var(--manna-text-scale, 1));letter-spacing:.14em;text-transform:uppercase;color:var(--cgw-gold);opacity:.9}
.cgw-v-row .t{font-size:calc(14.5px * var(--manna-text-scale, 1));color:var(--cgw-ink)}
.cgw-v-row.torah{border-color:rgba(157,187,116,.5)} .cgw-v-row.torah .k{color:var(--cgw-sage);opacity:1}
.cgw-v-quote{margin:8px 0;padding:9px 14px;border-left:3px solid rgba(157,187,116,.55);background:rgba(157,187,116,.07);border-radius:0 10px 10px 0;font-style:italic;font-size:calc(13.5px * var(--manna-text-scale, 1));color:#e8dcc4}
.cgw-v-weigh{margin:6px 0 0;display:flex;flex-wrap:wrap;gap:6px}
.cgw-v-weigh em{font-style:normal;font-size:calc(11.5px * var(--manna-text-scale, 1));color:var(--cgw-dim);border:1px solid rgba(255,255,255,.12);border-radius:999px;padding:3px 10px;background:rgba(0,0,0,.25)}
.cgw-s-cases{display:flex;flex-direction:column;gap:6px;margin:10px 0}
.cgw-s-case{display:flex;align-items:center;gap:10px;border:1px solid var(--cgw-line);border-radius:10px;padding:8px 12px;background:rgba(0,0,0,.28)}
.cgw-s-case .t{flex:1;font-size:calc(14px * var(--manna-text-scale, 1));color:var(--cgw-ink)}
.cgw-s-case .t small{display:block;font-size:calc(10px * var(--manna-text-scale, 1));color:var(--cgw-dim);letter-spacing:.12em;text-transform:uppercase;margin-top:2px}
.cgw-s-case .pill{font-family:Cinzel,serif;font-size:calc(10.5px * var(--manna-text-scale, 1));letter-spacing:.1em;text-transform:uppercase;padding:3px 11px;border-radius:999px;border:1px solid;white-space:nowrap}
.cgw-s-case .pill.ok{color:var(--cgw-sage);border-color:rgba(157,187,116,.55);background:rgba(157,187,116,.1)}
.cgw-s-case .pill.bad{color:var(--cgw-red);border-color:rgba(224,90,74,.55);background:rgba(224,90,74,.1)}
.cgw-s-case .d{font-weight:700;min-width:40px;text-align:end}
.cgw-up{color:var(--cgw-sage);font-weight:700} .cgw-down{color:var(--cgw-red);font-weight:700}
.cgw-stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin:10px 0}
.cgw-stat{border:1px solid var(--cgw-line);border-radius:10px;padding:8px 10px;text-align:center;background:rgba(0,0,0,.28)}
.cgw-stat b{display:block;font-size:calc(19px * var(--manna-text-scale, 1));color:var(--cgw-gold);font-family:Cinzel,serif}
.cgw-stat b.cgw-up{color:var(--cgw-sage)} .cgw-stat b.cgw-down{color:var(--cgw-red)}
.cgw-stat span{font-size:calc(10.5px * var(--manna-text-scale, 1));letter-spacing:.08em;text-transform:uppercase;color:var(--cgw-dim)}
.cgw-foot{flex:0 0 auto;display:flex;gap:10px;align-items:center;padding-top:9px;margin-top:8px;border-top:1px solid rgba(255,255,255,.08)}
.cgw-foot .cgw-spacer{flex:1}
/* Duotone court symbols, independent of translated text nodes. */
.cgw-rail [data-step="1"]::before,
[data-w="hud-petition"]::before,
[data-w="p-petition"]::before,
.cgw-rail [data-step="2"]::before,
[data-w="p-question"]::before,
[data-w="p-submit"]::before,
[data-w="p-cat"]::before,
.cgw-rail [data-step="3"]::before,
[data-w="hud-diff"]::before,
[data-w="p-hint-btn"]::before,
[data-w="p-scroll-btn"]::before,
[data-w="p-register"] summary::before,
.cgw-v-row.torah .k::before,
[data-w="p-pressure"]::before,
.cgw-opt .cgw-temptation::before,
[data-w="p-witness"]::before,
[data-w="p-witness-btn"]::before,
[data-w="p-evidence2"]::before,
.cgw-s-case .pill.ok::before,
.cgw-s-case .pill.bad::before,
[data-w="p-next"]::before,
[data-w="v-continue"]::before,
#gateClose::before,
[data-w="continue"]::before,
[data-w="p-timer"]::before,
[data-w="p-cat"][data-domain-icon="house"]::before,
[data-w="p-cat"][data-domain-icon="coins"]::before,
[data-w="hud-standing"]::before,
[data-w="p-tier"]::before,
[data-w="p-cat"][data-domain-icon="shield"]::before{content:"";display:inline-block;width:1.15em;height:1.15em;background:currentColor;vertical-align:-.19em;margin-right:.42em;-webkit-mask:var(--cgw-icon) center/contain no-repeat;mask:var(--cgw-icon) center/contain no-repeat}
.cgw-rail [data-step="1"],[data-w="hud-petition"],[data-w="p-petition"]{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Cpath%20opacity%3D%22.36%22%20d%3D%22M5%203h11l4%204v14H5z%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20d%3D%22M5%203h11l4%204v14H5zM16%203v5h4M8%2012h9M8%2016h7%22%2F%3E%3C%2Fsvg%3E")}
.cgw-rail [data-step="2"],[data-w="p-question"],[data-w="p-submit"],[data-w="p-cat"]{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Cpath%20opacity%3D%22.4%22%20d%3D%22M2%2014h8a4%204%200%200%201-8%200m12%200h8a4%204%200%200%201-8%200%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%221.7%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20d%3D%22M12%203v17M5%206h14M6%206l-4%208h8L6%206m12%200-4%208h8l-4-8M8%2021h8%22%2F%3E%3C%2Fsvg%3E")}
.cgw-rail [data-step="3"],[data-w="hud-diff"]{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Crect%20x%3D%223%22%20y%3D%223%22%20width%3D%2218%22%20height%3D%2218%22%20rx%3D%223%22%20opacity%3D%22.36%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20d%3D%22M7%208h10M7%2012h10M7%2016h6%22%2F%3E%3C%2Fsvg%3E")}
[data-w="p-hint-btn"],[data-w="p-scroll-btn"],[data-w="p-register"] summary,.cgw-v-row.torah .k{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Cpath%20opacity%3D%22.35%22%20d%3D%22M2%205q5-3%2010%201%205-4%2010-1v14q-5-3-10%201-5-4-10-1z%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%221.6%22%20stroke-linejoin%3D%22round%22%20d%3D%22M2%205q5-3%2010%201%205-4%2010-1v14q-5-3-10%201-5-4-10-1zM12%206v14%22%2F%3E%3C%2Fsvg%3E")}
[data-w="p-pressure"],.cgw-opt .cgw-temptation{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Cpath%20opacity%3D%22.42%22%20d%3D%22M12%202%2023%2021H1z%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%221.6%22%20stroke-linejoin%3D%22round%22%20d%3D%22M12%202%2023%2021H1z%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20d%3D%22M12%208v5%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2217%22%20r%3D%221.2%22%2F%3E%3C%2Fsvg%3E")}
[data-w="p-witness"],[data-w="p-witness-btn"]{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%227%22%20r%3D%224%22%20opacity%3D%22.8%22%2F%3E%3Cpath%20opacity%3D%22.35%22%20d%3D%22M3%2021v-3a9%207%200%200%201%2018%200v3z%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%221.5%22%20d%3D%22M3%2021v-3a9%207%200%200%201%2018%200v3%22%2F%3E%3C%2Fsvg%3E")}
[data-w="p-evidence2"]{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Ccircle%20cx%3D%2210%22%20cy%3D%2210%22%20r%3D%226.5%22%20opacity%3D%22.36%22%2F%3E%3Ccircle%20cx%3D%2210%22%20cy%3D%2210%22%20r%3D%226.5%22%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%221.7%22%2F%3E%3Cpath%20stroke%3D%22white%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20d%3D%22m15%2015%206%206%22%2F%3E%3C%2Fsvg%3E")}
.cgw-s-case .pill.ok,.cgw-opt.is-correct .cgw-letter{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%2210%22%20opacity%3D%22.36%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%222.2%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20d%3D%22m7%2012%203%203%207-7%22%2F%3E%3C%2Fsvg%3E")}
.cgw-s-case .pill.bad,.cgw-opt.is-wrong .cgw-letter{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%2210%22%20opacity%3D%22.36%22%2F%3E%3Cpath%20stroke%3D%22white%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20d%3D%22m8%208%208%208m0-8-8%208%22%2F%3E%3C%2Fsvg%3E")}
[data-w="p-next"],[data-w="v-continue"]{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Cpath%20opacity%3D%22.35%22%20d%3D%22M2%208h12V3l9%209-9%209v-5H2z%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20d%3D%22M2%2012h18m-7-7%207%207-7%207%22%2F%3E%3C%2Fsvg%3E")}
#gateClose,[data-w="continue"]{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Cpath%20opacity%3D%22.35%22%20d%3D%22M21%208H9V3l-9%209%209%209v-5h12z%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20d%3D%22M21%2012H3m7-7-7%207%207%207%22%2F%3E%3C%2Fsvg%3E")}
[data-w="p-timer"]{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%229%22%20opacity%3D%22.34%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%229%22%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%221.7%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20d%3D%22M12%206v6l4%202%22%2F%3E%3C%2Fsvg%3E")}
[data-w="p-cat"][data-domain-icon="house"]{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Cpath%20opacity%3D%22.4%22%20d%3D%22M3%2010%2012%202l9%208v11H3z%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%221.7%22%20stroke-linejoin%3D%22round%22%20d%3D%22m1%2011%2011-9%2011%209M4%209v12h16V9M9%2021v-7h6v7%22%2F%3E%3C%2Fsvg%3E")}
[data-w="p-cat"][data-domain-icon="coins"]{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Cellipse%20cx%3D%229%22%20cy%3D%227%22%20rx%3D%226%22%20ry%3D%223%22%20opacity%3D%22.4%22%2F%3E%3Cpath%20opacity%3D%22.35%22%20d%3D%22M3%207v8c0%202%203%203%206%203s6-1%206-3V7z%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%221.6%22%20d%3D%22M3%207v8c0%202%203%203%206%203m6-11c0%202-3%203-6%203S3%209%203%207s3-3%206-3%206%201%206%203zm-3%206c0-2%203-3%206-3s5%201%205%203v4c0%202-2%203-5%203s-6-1-6-3z%22%2F%3E%3C%2Fsvg%3E")}
[data-w="hud-standing"],[data-w="p-tier"],[data-w="p-cat"][data-domain-icon="shield"]{--cgw-icon:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Cpath%20opacity%3D%22.35%22%20d%3D%22m12%202%209%204v5c0%206-5%209-9%2011-4-2-9-5-9-11V6z%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%221.7%22%20d%3D%22m12%202%209%204v5c0%206-5%209-9%2011-4-2-9-5-9-11V6z%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22white%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%20d%3D%22M12%207v9m-4-4h8%22%2F%3E%3C%2Fsvg%3E")}
[data-w="p-evidence2"]:empty::before,[data-w="p-witness"]:empty::before{display:none}
[data-w="p-evidence2"]{color:var(--cgw-dim)}
[data-w="p-question"]::before,[data-w="p-hint-btn"]::before{color:var(--cgw-gold)}
.cgw-opt .cgw-letter{display:grid;place-items:center;min-width:1.65em;height:1.65em;border-radius:50%;border:1px solid currentColor;background:rgba(232,184,74,.15);font-size:.9em;line-height:1}
.cgw-opt.is-correct .cgw-letter{color:var(--cgw-sage)}.cgw-opt.is-wrong .cgw-letter{color:var(--cgw-red)}
.cgw-reading-context[hidden]{display:none}.cgw-reading-context{overflow-wrap:anywhere}.cgw-reading-context a{color:var(--cgw-gold);text-decoration:underline}.cgw-reading-context .cg-context-chip{display:inline-block;padding:.15em .4em;border:1px solid var(--cgw-line);border-radius:7px;margin:.1em}.cgw-context-ref{display:inline-block;margin-inline-start:.4em}
.cgw-timer{font-variant-numeric:tabular-nums}
@media(max-width:450px){.cgw-rail span::before{display:none}}
`;

    /* ---------- markup ---------- */
    root.classList.add('cgw-root');
    const style = document.createElement('style');
    style.textContent = CSS;
    root.appendChild(style);
    const wrap = document.createElement('div');
    wrap.innerHTML = `
<header class="cgw-bar">
  <span class="cgw-chip" data-w="hud-petition"></span>
  <details class="cgw-session-meta">
    <summary>Court information</summary>
    <span class="cgw-chip" data-w="hud-standing"></span>
    <span class="cgw-chip" data-w="hud-diff"></span>
  </details>
</header>
<nav class="cgw-rail" data-w="rail">
  <span data-step="1">1 · Read and rule</span><span data-step="2">2 · Review verdict</span><span data-step="3">3 · Court summary</span>
</nav>
<div class="cgw-guide" data-w="task" aria-live="polite"></div>
<main class="cgw-stage" data-w="stage">

  <section data-step-block="1" class="is-hidden">
    <div class="cgw-row" style="justify-content:space-between">
      <p class="cgw-kicker" data-w="p-kicker" style="margin:0 0 6px"></p>
      <span class="cgw-timer is-hidden" data-w="p-timer"></span>
    </div>
    <h3 data-w="p-title" style="margin:0 0 4px"></h3>
    <div><span class="cgw-badge" data-w="p-cat"></span><span class="cgw-badge" data-w="p-tier"></span></div>
    <p class="cgw-small cgw-muted is-hidden" data-w="p-language-note">Spanish narrative unavailable for this saved case.</p>
    <p class="cgw-small cgw-muted" data-w="p-witness" style="margin:2px 0"></p>
    <div class="cgw-petition"><p data-w="p-petition" style="margin:0"></p><p class="cgw-small cgw-muted" data-w="p-evidence2" style="margin:4px 0 0"></p></div>
    <details class="cgw-disclosure cgw-reading-context" data-w="p-reading-context" hidden></details>
    <div class="cgw-pressure is-hidden" data-w="p-pressure"></div>
    <div class="cgw-hint is-hidden" data-w="p-hint"></div>
    <div class="cgw-row is-hidden" data-w="p-tools" style="margin:5px 0">
      <button class="cgw-btn-ghost" data-w="p-hint-btn" style="padding:6px 12px"></button>
      <button class="cgw-btn-ghost" data-w="p-scroll-btn" style="padding:6px 12px"></button>
      <button class="cgw-btn-ghost" data-w="p-witness-btn" style="padding:6px 12px"></button>
    </div>
    <h4 class="cgw-ruling-label" data-w="p-question"></h4>
    <div class="cgw-options" data-w="p-options" role="group" aria-label="Rulings"></div>
    <details class="cgw-disclosure" data-w="p-wager-wrap">
      <summary>Optional · Adjust the stakes</summary>
      <p class="cgw-muted">Cautious is the default. Higher confidence increases the reward and the penalty.</p>
      <div class="cgw-wager" data-w="p-wager"></div>
    </details>
    ${data.lawRegister ? `<details class="cgw-disclosure" data-w="p-register">
      <summary>Browse Torah law register</summary>
      <label>Search by book, citation or entry number <input class="cgw-register-search" data-w="p-register-search" type="search"></label>
      <p class="cgw-small" data-w="p-register-count" role="status"></p>
      <ol class="cgw-register-list" data-w="p-register-list"></ol>
    </details>` : ''}
    <div class="cgw-verdict is-hidden" data-w="p-appeal">
      <h4 role="status">${esc(translate('Incorrect'))}</h4>
      <p class="cgw-small">That ruling will not stand. You hold an <strong>Appeal to the Elders</strong>: re-judge at half credit and keep your streak, or accept the penalty.</p>
      <div class="cgw-row">
        <button class="cgw-btn-gold" data-w="p-appeal-yes">Use the Appeal</button>
        <button class="cgw-btn-ghost" data-w="p-appeal-no">Accept the Penalty</button>
      </div>
    </div>
    <div class="cgw-foot">
      <span class="cgw-small cgw-muted" data-w="p-status"></span>
      <span class="cgw-spacer"></span>
      <button class="cgw-btn-gold" data-w="p-submit" disabled>Submit ruling</button>
      <button class="cgw-btn-gold is-hidden" data-w="p-next">Next Petition</button>
    </div>
  </section>

  <section data-step-block="2" class="is-hidden">
    <p class="cgw-kicker">Step 2 · The verdict</p>
    <div class="cgw-verdict" data-w="v-panel"></div>
    <div class="cgw-foot">
      <span class="cgw-small cgw-muted" data-w="v-note"></span>
      <span class="cgw-spacer"></span>
      <button class="cgw-btn-gold" data-w="v-continue"></button>
    </div>
  </section>

  <section data-step-block="3" class="is-hidden">
    <p class="cgw-kicker">Step 3 · Court adjourned</p>
    <div class="cgw-s-hero"><span class="cgw-s-medal" data-w="s-medal"></span><div>
      <h3 class="cgw-s-title">Court Adjourned</h3>
      <p class="cgw-s-sub" data-w="s-line"></p></div></div>
    <div class="cgw-stat-grid" data-w="s-grid"></div>
    <div class="cgw-s-cases" data-w="s-cases"></div>
    <blockquote class="cgw-v-quote" data-w="s-band"></blockquote>
    <p data-w="s-earned"></p>
    <div class="cgw-foot">
      <span class="cgw-small cgw-muted">This result now feeds the journey.</span>
      <span class="cgw-spacer"></span>
      <button class="cgw-btn-gold" data-w="continue">Return to the journey</button>
    </div>
  </section>

</main>`;
    while (wrap.firstChild) root.appendChild(wrap.firstChild);

    const footer = options.footerActions;
    const $ = (n) => {
      const selector = '[data-w="' + n + '"]';
      return root.querySelector(selector) || footer?.querySelector(selector);
    };
    let renderRegister = null;
    if (data.lawRegister){
      const register = $('p-register'), search = $('p-register-search');
      renderRegister = () => {
        const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
        const value = normalize(search.value.trim());
        const matches = data.lawRegister.filter(law =>
          String(law.number) === value || [law.reference, law.reading].filter(Boolean).some(ref => normalize(ref).includes(value) || normalize(CG.Locale?.reference(ref) || ref).includes(value)));
        $('p-register-count').textContent = matches.length > 30
          ? `Showing 30 of ${matches.length} entries. Narrow the search to see more.`
          : `${matches.length} entries`;
        $('p-register-list').innerHTML = matches.slice(0,30).map(law =>
          `<li value="${law.number}"><b>${esc(CG.Locale?.scriptureReference(law) || law.reading || law.reference)}</b>${law.reading && law.reading !== law.reference ? ' · <small><span>' + esc(translate('Index reference:')) + '</span> ' + esc(CG.Locale?.reference(law.reference) || law.reference) + '</small>' : ''}${law.excerpt ? ' · ' + esc(CG.Locale?.scripture(law) || law.excerpt) + ' (' + (CG.Locale?.scriptureEdition(law) || 'KJV') + ')' : ' · <span>No source excerpt available.</span>'}<br><small>${law.examples.length} ${esc(translate('practice variants'))}</small></li>`
        ).join('');
      };
      register.addEventListener('toggle', () => { if (register.open) renderRegister(); });
      search.addEventListener('input', renderRegister);
    }
    const footerSteps = new Map();
    if (footer){
      footer.classList.add('cgw-actions');
      footer.replaceChildren();
      for (const [step, actions] of [[1,['p-submit','p-next']],[2,['v-continue']]]){
        const group = document.createElement('div');
        group.hidden = true;
        group.append(...actions.map($));
        footer.append(group);
        footerSteps.set(step,group);
      }
      $('continue').classList.add('is-hidden');
    }
    let legacyCase = null;
    const localize = () => {
      const note = $('p-language-note');
      if (note) note.classList.toggle('is-hidden', !legacyCase || CG.Locale?.language() === 'en' || CG.Locale?.registerCase(legacyCase));
      CG.Locale?.localizeTree(root);
      if (footer) CG.Locale?.localizeTree(footer);
    };
    if (CG.Locale && typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(localize);
      observer.observe(root, {childList:true, subtree:true, characterData:true});
      if (footer) observer.observe(footer, {childList:true, subtree:true, characterData:true});
    }
    CG.Locale?.onChange(() => {
      if ($('p-register')?.open) renderRegister?.();
      if($('p-reading-context')?.dataset.caseId) CG.Locale?.renderLawContext($('p-reading-context'),{templateId:$('p-reading-context').dataset.caseId});
      localize();
    });
    localize();
    const stepEls = Array.prototype.slice.call(root.querySelectorAll('[data-w="rail"] span'));
    const blockEls = Array.prototype.slice.call(root.querySelectorAll('[data-step-block]'));

    /* ---------- engine ---------- */
    const engine = CG.Engine.create(data, options);
    return engine.load().then(() => {
      if (options.difficulty) engine.setDifficulty(options.difficulty);

      let step = 1, wager = 'cautious', selected = null, timerInt = null;
      const ui = {};

      /* The rail is a working index, not decoration: tapping a reachable
         step opens it again (back to the bench, the last verdict, the
         summary of the adjourned court). The listener is delegated at the
         document so it survives span re-renders and the overlay stack. */
      const railTitles = { 1: 'Open the bench', 2: 'Review the last verdict', 3: 'Review the adjourned court' };
      const railNav = root.querySelector('[data-w="rail"]');
      stepEls.forEach((el) => {
        const t = Number(el.getAttribute('data-step'));
        if (railTitles[t]) el.setAttribute('aria-label', railTitles[t]);
      });
      const followRail = (e) => {
        const el = e.target && e.target.closest ? e.target.closest('span[data-step]') : null;
        if (!el || !railNav || !railNav.contains(el) || !root.contains(el)) return;
        const t = Number(el.getAttribute('data-step'));
        if (t === step || !railCan(t)) return;
        if (t === 1) { selected = null; show(1); renderStep2(); }
        else if (t === 2) { show(2); renderStep3(); }
        else if (t === 3) { show(3); renderStep4(engine.state.lastSession); }
      };
      document.addEventListener('click', followRail);

      /* Which rail steps open right now: the bench while a hearing sits,
         the verdict once one has been delivered, the adjourned summary
         once the court has closed. */
      function railCan(target) {
        const s = engine.state.session;
        if (target === 1) return !!s && step !== 1;
        if (target === 2) return !!s && s.results.length > 0 && step !== 2;
        if (target === 3) return !s && !!engine.state.lastSession && step !== 3;
        return false;
      }
      function show(n) {
        if (step !== n) { $('stage').scrollTop = 0; root.scrollTop = 0; }
        step = n;
        options.onStep?.(n);
        $('task').textContent = [
          '', 'Read the petition and evidence, select a ruling, then press Submit ruling. Leaving cases unheard raises unrest.',
          'Compare your choice with the verdict, then continue to the next petition or finish the sitting.',
          'Review the results, then return to camp.'
        ][n];
        footerSteps.forEach((group, key) => { group.hidden = key !== n; });
        blockEls.forEach((b) => b.classList.toggle('is-hidden', b.getAttribute('data-step-block') !== String(n)));
        stepEls.forEach((el) => {
          const s = Number(el.getAttribute('data-step'));
          el.classList.toggle('is-now', s === n);
          el.classList.toggle('is-done', s < n);
          el.classList.toggle('can-go', railCan(s));
        });
      }
      function hud() {
        const st = engine.state, band = engine.getBand(), rank = engine.getRank();
        $('hud-standing').innerHTML = `Standing <b>${st.standing}</b> · <span>${esc(band.label)}</span> · <span>${esc(rank.title)}</span>`;
        const s = st.session;
        $('hud-petition').innerHTML = s ? `Petition <b>${s.index + 1}</b> of <b>${s.cases.length}</b>` : 'Court not sitting';
        const d = engine.difficulty();
        $('hud-diff').innerHTML = `Difficulty <b>${esc(d.label)}</b>${d.renownMult && d.renownMult !== 1 ? ` · renown ×${d.renownMult}` : ''}`;
      }

      /* The court's strictness is not the player's to choose: the years in
         the wilderness set it (the game passes difficultyFor). Each sitting
         syncs the difficulty the round calls for before it opens. */
      const diffFor = options.difficultyFor || null;
      function syncDifficulty(round) {
        if (!diffFor) return;
        const want = diffFor(round == null ? engine.state.round + 1 : round);
        if (want && engine.cfg.difficulties[want] && engine.state.difficulty !== want) {
          engine.setDifficulty(want);
          hud();
        }
      }

      /* ---- step 1: the petition ---- */
      function renderWager() {
        const w = engine.cfg.scoring.wagers;
        $('p-wager').innerHTML = Object.keys(w).map((k) =>
          `<button type="button" data-wager="${k}" class="${wager === k ? 'is-selected' : ''}"><b>${esc(w[k].label)}</b>${esc(w[k].note)}</button>`).join('');
        $('p-wager').querySelectorAll('[data-wager]').forEach((b) => b.onclick = () => { wager = b.getAttribute('data-wager'); renderWager(); });
      }
      function renderTools(c, u) {
        const inv = engine.state.inventory, hint = engine.canUseHint(), active = !u.done && !u.pendingWrong;
        $('p-tools').classList.toggle('is-hidden', !active);
        if (!active) return;
        const hb = $('p-hint-btn');
        if (hint) { hb.textContent = `${hint.label} (−${hint.cost} Standing, ×${hint.winMult} reward)`; hb.disabled = false; }
        else { hb.textContent = (u.hintStage > 0) ? 'All counsel received' : 'No counsel on this difficulty'; hb.disabled = true; }
        hb.onclick = () => { engine.useHint(); renderStep2(); };
        const sb = $('p-scroll-btn');
        sb.classList.toggle('is-hidden', inv.scroll < 1 || u.freeHint);
        sb.textContent = `Scroll of the Elders (${inv.scroll})`;
        sb.onclick = () => { engine.useScroll(); renderStep2(); };
        const wb = $('p-witness-btn');
        wb.classList.toggle('is-hidden', inv.witness < 1 || u.removed.length > (u.appealed ? 1 : 0));
        wb.textContent = `Second Witness (${inv.witness})`;
        wb.onclick = () => { engine.useWitness(); renderStep2(); };
        const hp = $('p-hint');
        if (u.hintStage >= 1) {
          let html = `<span class="cgw-h-label">Torah principle</span>${esc(caseReading(c, c.hint))}`;
          if (u.hintStage >= 2) html += `<span class="cgw-h-label cites">Elders point you to</span>` +
            c.citations.map((x) => `<span class="cgw-h-cite">${esc(caseReading(c, x))}</span>`).join('');
          hp.innerHTML = html; hp.classList.remove('is-hidden');
        } else hp.classList.add('is-hidden');
      }
      function campEffectLine(effects){
        if(!effects)return '';
        const labels={stamina:'Energy',morale:'Tribal morale',health:'Tribal health'};
        return Object.entries(labels).filter(([key])=>Number.isFinite(effects[key])&&effects[key]!==0)
          .map(([key,label])=>'<span>'+esc(translate(label))+'</span> '+esc(sign(effects[key]))).join(' · ');
      }
      function renderOptions(c, u) {
        const list = $('p-options'), v = u.verdict;
        list.innerHTML = c.options.map((o, i) => {
          const removed = u.removed.indexOf(o.id) !== -1;
          let k = 'cgw-opt';
          if (u.done) { if (o.id === c.correctId) k += ' is-correct'; else if (v && o.id === v.chosenId) k += ' is-wrong'; else if (removed) k += ' is-removed'; }
          else { if (removed) k += ' is-removed'; if (selected === o.id) k += ' is-selected'; }
          const tag = c.pressure && c.pressure.optionId === o.id && !u.done ? `<small class="cgw-temptation" style="color:var(--cgw-amber,#e8a04a)">${esc(c.pressure.tag)}</small>` : '';
          return `<button type="button" class="${k}" data-opt="${esc(o.id)}" aria-pressed="${selected === o.id}" ${u.done || removed || u.pendingWrong ? 'disabled' : ''}>` +
            `<span class="cgw-letter">${String.fromCharCode(65 + i)}</span><span><span>${esc(o.label)}</span>${o.summary ? '<small>'+esc(o.summary)+'</small>' : ''}${o.campEffects ? '<small class="cgw-practical-effects">'+'<span>'+esc(translate('Practical effects at adjournment:'))+'</span> '+campEffectLine(o.campEffects)+'</small>' : ''}${tag}</span></button>`;
        }).join('');
        list.querySelectorAll('[data-opt]').forEach((b) => b.onclick = () => { selected = b.getAttribute('data-opt'); renderStep2(); list.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true}); });
      }
      function stopTimer() { if (timerInt) { clearInterval(timerInt); timerInt = null; } }
      function renderTimer(u) {
        stopTimer();
        const chip = $('p-timer');
        if (!u.deadline || u.done) { chip.classList.add('is-hidden'); return; }
        chip.classList.remove('is-hidden');
        const tick = () => {
          const left = u.deadline - Date.now();
          if (left <= 0) { stopTimer(); engine.timeout(); show(2); renderStep3(); return; }
          const s = Math.ceil(left / 1000);
          chip.textContent =  Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
          chip.classList.toggle('urgent', left < 10000);
        };
        if (Date.now() >= u.deadline) { tick(); return; }
        tick(); timerInt = setInterval(tick, 250);
      }
      function renderStep2() {
        hud();
        const s = engine.state.session; if (!s) return;
        const c = engine.currentCase(), u = engine.cur();
        legacyCase = !/^(mitzvah-|torah-)/.test(c.templateId) ? c : null;
        if (legacyCase) CG.Locale?.registerCase(c);
        $('p-kicker').textContent = `Petition ${s.index + 1} of ${s.cases.length} · Year ${s.calendar.year}, Month ${s.calendar.month} · ${TIER[c.tier]}`;
        $('p-title').textContent = c.title;
        $('p-cat').textContent = c.category;
        const domain = String(c.category).toLowerCase();
        $('p-cat').dataset.domainIcon = /property|negligence|family|marriage|land/.test(domain) ? 'house'
          : /economic|commerce|debt|theft|restitution/.test(domain) ? 'coins'
          : /ritual|purity|sacral|worship|covenant/.test(domain) ? 'shield' : 'scales';
        $('p-tier').textContent = 'Tier ' + c.tier + (c.review ? ' · Review' : '');
        $('p-witness').textContent = c.witness;
        $('p-petition').textContent = caseReading(c, c.petition);
        $('p-question').textContent = translate(c.question || 'What ruling should the elders give?');
        $('p-evidence2').textContent = c.evidence ? 'Evidence note: ' + c.evidence : '';
        CG.Locale?.renderLawContext($('p-reading-context'),c);
        const pr = $('p-pressure');
        if (c.pressure) { pr.innerHTML = '<strong>A whisper at your ear.</strong> ' + esc(c.pressure.text); pr.classList.remove('is-hidden'); }
        else pr.classList.add('is-hidden');
        renderTools(c, u);
        $('p-wager-wrap').classList.toggle('is-hidden', u.done || u.appealed || !!u.pendingWrong);
        if (!u.done && !u.pendingWrong) renderWager();
        renderOptions(c, u);
        $('p-appeal').classList.toggle('is-hidden', !u.pendingWrong);
        $('p-submit').classList.toggle('is-hidden', u.done || !!u.pendingWrong);
        $('p-next').classList.toggle('is-hidden', !u.done);
        $('p-submit').disabled = !selected;
        $('p-next').textContent = s.index < s.cases.length - 1 ? 'Next Petition' : 'Close the Session';
        $('p-status').textContent = u.done ? 'Ruling delivered — see the verdict.' : (selected ? '' : 'Choose a ruling to continue.');
        if (u.done) { stopTimer(); show(2); renderStep3(); return; }
        renderTimer(u);
      }
      $('p-submit').onclick = () => {
        if (!selected) return;
        const res = engine.submit(selected, wager);
        if (res && res.status === 'appealOffer') selected = null;
        renderStep2();
      };
      $('p-appeal-yes').onclick = () => { engine.useAppeal(); selected = null; renderStep2(); };
      $('p-appeal-no').onclick = () => { engine.declineAppeal(); renderStep2(); };
      $('p-next').onclick = () => {
        const r = engine.next();
        if (r && r.status === 'complete') { show(3); renderStep4(r.result); }
        else { selected = null; wager = 'cautious'; renderStep2(); }
      };

      /* ---- step 2: the verdict ---- */
      /* Duotone scales of justice: halo and pans in a soft tone, the frame
         in full colour. The medal takes its hue from the panel class. */
      const verdictIcon = '<svg viewBox="0 0 48 48" aria-hidden="true">' +
        '<g fill="currentColor" opacity=".35"><circle cx="24" cy="24" r="21"/>' +
        '<path d="M3.5 26.5a7.5 6.5 0 0 0 15 0Z"/><path d="M29.5 26.5a7.5 6.5 0 0 0 15 0Z"/></g>' +
        '<g fill="currentColor"><circle cx="24" cy="8" r="2.6"/>' +
        '<rect x="22.8" y="10" width="2.4" height="25" rx="1.2"/>' +
        '<rect x="9" y="13.4" width="30" height="2.4" rx="1.2"/>' +
        '<rect x="9.7" y="15.4" width="1.3" height="10.6"/><rect x="37" y="15.4" width="1.3" height="10.6"/>' +
        '<path d="M16 35h16l3 5H13l3-5Z"/></g></svg>';
      function renderStep3() {
        stopTimer(); hud();
        const s = engine.state.session; if (!s) return;
        const v = s.results[s.results.length - 1]; if (!v) return;
        const current = engine.currentCase();
        const feedback = verdictFeedback(v,current);
        const panel = $('v-panel');
        panel.className = 'cgw-verdict ' + (feedback.correct ? 'is-blessing' : 'is-penalty');
        panel.setAttribute('role','status');
        const shownTorah = !feedback.correct;
        panel.innerHTML =
          `<div class="cgw-v-hero"><span class="cgw-v-medal">${verdictIcon}</span><div>` +
            `<h4 class="cgw-v-title">${esc(feedback.title)}</h4>` +
            `<p class="cgw-v-issue">The issue: ${esc(v.title)}</p></div></div>` +
          `<div class="cgw-v-rows">` +
            `<div class="cgw-v-row"><span class="k">Your ruling</span><span class="t">${esc(v.chosenLabel || 'No ruling given')}</span></div>` +
            (shownTorah ? `<div class="cgw-v-row torah"><span class="k">${esc(translate('Supported ruling'))}</span><span class="t">${esc(v.correctLabel)}</span></div>` : '') +
          `</div>` +
          (feedback.detail ? '<p>'+esc(feedback.detail)+'</p>' : '') +
          (feedback.rationale ? '<blockquote class="cgw-v-quote">'+esc(caseReading(current, feedback.rationale))+'</blockquote>' : '') +
          (v.campEffects?'<div class="cgw-practical-report"><strong>'+esc(translate('Practical effects at adjournment:'))+'</strong><p>'+esc(caseReading(current,v.campExplanation||''))+'</p><p>'+campEffectLine(v.campEffects)+'</p><small>'+esc(translate('Game trade-offs are separate from the legal ruling; stat limits apply.'))+'</small></div>':'') +
          (current.citations?.length ? '<p class="cgw-small">'+esc(translate('Source:'))+' '+esc(current.citations.map(x => caseReading(current, x)).join(' · '))+'</p>' : '') +
          '<details class="cgw-score-details"><summary>'+esc(translate('Score details'))+'</summary>' +
          `<div class="cgw-v-stats">` +
            `<span class="cgw-v-stat"><b class="${v.standingDelta >= 0 ? 'up' : 'down'}">${sign(v.standingDelta)}</b><small>Standing</small></span>` +
            `<span class="cgw-v-stat"><b class="up">+${v.renown}</b><small>Renown</small></span>` +
            (v.streak ? `<span class="cgw-v-stat"><b>${v.streak}</b><small>Righteous run</small></span>` : '') +
          `</div>` +
          (v.breakdown && v.breakdown.length ? `<p class="cgw-v-weigh">${v.breakdown.map((b) => `<em>${esc(b)}</em>`).join('')}</p>` : '') + '</details>';
        const more = s.index < s.cases.length - 1;
        $('v-note').textContent = more ? `Petition ${s.index + 2} of ${s.cases.length} awaits.` : 'That was the last petition — the court will adjourn.';
        $('v-continue').textContent = more ? 'Next petition' : 'Finish the sitting';
        $('v-continue').onclick = () => {
          /* advance the session from here, whichever petition this was */
          const r = engine.next();
          if (r && r.status === 'complete') { show(3); renderStep4(r.result); }
          else { selected = null; wager = 'cautious'; show(1); renderStep2(); }
        };
      }

      /* ---- step 3: adjourned ---- */
      /* Duotone of the setting sun: the day's sitting is done. */
      const adjournIcon = '<svg viewBox="0 0 48 48" aria-hidden="true">' +
        '<g fill="currentColor" opacity=".35"><circle cx="24" cy="24" r="21"/></g>' +
        '<g fill="currentColor"><path d="M24 13a9 9 0 0 1 9 9H15a9 9 0 0 1 9-9Z"/>' +
        '<rect x="22.8" y="4.5" width="2.4" height="5" rx="1.2"/>' +
        '<rect x="10.2" y="9.6" width="2.4" height="5" rx="1.2" transform="rotate(-45 11.4 12.1)"/>' +
        '<rect x="35.4" y="9.6" width="2.4" height="5" rx="1.2" transform="rotate(45 36.6 12.1)"/>' +
        '<rect x="7" y="25.5" width="34" height="2.6" rx="1.3" opacity=".85"/>' +
        '<rect x="12" y="31.5" width="24" height="2.6" rx="1.3" opacity=".6"/>' +
        '<rect x="17" y="37.5" width="14" height="2.6" rx="1.3" opacity=".4"/></g></svg>';
      function renderStep4(r) {
        hud();
        $('s-medal').innerHTML = adjournIcon;
        $('s-line').innerHTML = `Year ${r.calendar.year}, Month ${r.calendar.month} · round ${r.round} — <b style="font-style:normal;color:var(--cgw-ink)">${r.correctCount} of ${r.total}</b> rulings upheld the Torah`;
        $('s-grid').innerHTML = `
          <div class="cgw-stat"><b class="${cls(r.standingDelta)}">${sign(r.standingDelta)}</b><span>Standing (${r.standingBefore} → ${r.standingAfter})</span></div>
          <div class="cgw-stat"><b class="cgw-up">+${r.renownGained}</b><span>Renown earned</span></div>
          <div class="cgw-stat"><b>${r.streak}</b><span>Righteous run</span></div>
          <div class="cgw-stat"><b>${esc(r.rank.title)}</b><span>Current rank</span></div>`;
        $('s-cases').innerHTML = r.cases.map((c) =>
          `<div class="cgw-s-case"><span class="t">${esc(c.title)}<small>${esc(c.category)}</small></span>` +
          `<span class="pill ${c.correct ? 'ok' : 'bad'}">${c.timedOut ? 'Timed out' : c.correct ? 'Righteous' : 'Flawed'}</span>` +
          `<span class="d ${cls(c.standingDelta)}">${sign(c.standingDelta)}</span></div>`).join('') +
          (r.flawless ? '<p><span class="cgw-badge ok">Flawless session</span></p>' : '');
        $('s-band').innerHTML = `<strong>${esc(r.band.label)}.</strong> <span class="cgw-muted">${esc(engine.getBand().narrative)}</span>`;
        $('s-earned').innerHTML = (r.newBadges.length || r.powerupsEarned.length)
          ? r.newBadges.map((b) => `<span class="cgw-badge ok">${esc(b.label || b)} of ${esc(b.category || '')}</span>`).join('') +
            r.powerupsEarned.map((k) => `<span class="cgw-badge">${esc(engine.cfg.powerups[k].label)}</span>`).join('')
          : '';
      }
      $('continue').onclick = () => { if (options.onContinue) options.onContinue(engine.state.lastSession); };

      engine.on('verdict', (v) => { if (options.onVerdict) options.onVerdict(v); });
      syncDifficulty();
      show(1); hud();

      return {
        engine: engine,
        show: show,
        startSession: (o) => {
          selected = null; wager = 'cautious';
          $('p-wager-wrap').open = false;
          $('stage').scrollTop = 0; root.scrollTop = 0;
          syncDifficulty(o && o.round);
          if (!engine.startSession(o || {})) return false;
          CG.Locale?.registerCases(engine.state.session?.cases);
          show(1); renderStep2();
        },
        render: hud,
        getState: () => JSON.parse(JSON.stringify(engine.state)),
        getStanding: () => engine.state.standing,
        getBand: () => engine.getBand(),
        getRank: () => engine.getRank(),
        setDifficulty: (d) => { engine.setDifficulty(d); hud(); },
        suspend: stopTimer,
        hasSessionInProgress: () => !!engine.state.session,
        on: engine.on
      };
    });
  }

  CG.Walkthrough = { boot, verdictFeedback };
})(typeof globalThis !== 'undefined' ? globalThis : window);
