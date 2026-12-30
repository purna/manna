/* MANNA tactical battles — the three.js battlefield engine from
   examples/Desert Siege-17, vendored behind the campaign's Siege API:
   Siege.open(cfg, onEnd), Siege.briefing(cfg, cb), Siege.close().
   cfg: {mode:'defend'|'attack', layout:[{t,x,y,lv,loot,integrity,defenseIndex}],
         level, day, seed, squadType, reserve, storm, title, rec, outpost,
         loot, lootMax, menPerSquad} -> onEnd(result). */
(function () {
'use strict';
if (typeof document === 'undefined' || typeof window === 'undefined') return;
if (!window.THREE) { console.error('siege: three.js must load first'); return; }
let opts = null, onEnd = null, ended = false, running = false, raf = 0;
let battleFrames=[],battleIds=new WeakMap(),nextBattleId=1,replay=null;
(function ensureDom() {
  if (document.getElementById('siegeOverlay')) return;
  const css = document.createElement('style');
  css.textContent = `
#siegeOverlay{--sg-panel:clamp(290px,29vw,410px);position:fixed;inset:0;z-index:80;display:none;background:#3d291a;color:#f6e9d0;font:16px/1.3 'EB Garamond',Georgia,serif}
#siegeOverlay.open{display:block}
#sgStage{position:absolute;inset:0 var(--sg-panel) 0 0}
#sgStage canvas{display:block;touch-action:none}
#sgDeployGuide{position:absolute;top:12px;left:12px;z-index:3;pointer-events:none;display:grid;grid-template-columns:36px minmax(0,1fr);gap:8px;align-items:center;width:max-content;max-width:min(420px,calc(100% - 206px));padding:10px 14px;border:1px solid #ecc477;border-radius:10px;background:#302012f2;color:#f7e6c4;box-shadow:0 4px 15px #38251366;font-size:14px;line-height:1.25}
#sgDeployGuide[hidden]{display:none}
#sgDeployGuide svg{width:34px;height:34px;color:#ffe09b}
#sgDeployGuide b{display:block;font:700 13px Cinzel,Georgia,serif;color:#ffda88;margin-bottom:3px}
#sgDeployGuide small{display:block;color:#f4e4c2;font:inherit}
#sgDeployGuide[data-validity="valid"]{border-color:#a6d8a4}
#sgDeployGuide[data-validity="invalid"]{border-color:#ec9c85}
#sgDeployGuide[data-validity="valid"] small{color:#c5edb4}
#sgDeployGuide[data-validity="invalid"] small{color:#ffc0aa}
#sgStage #sgDeployGuide{direction:inherit}
@media(max-width:740px){#sgDeployGuide{top:44px;left:8px;max-width:calc(100% - 16px);grid-template-columns:28px minmax(0,1fr);padding:7px 10px;gap:6px;font-size:12px}#sgDeployGuide svg{width:26px;height:26px}#sgDeployGuide b{font-size:11px;margin-bottom:1px}}

#siegeOverlay #pn{position:absolute;inset:0 0 0 auto;width:var(--sg-panel);display:flex;flex-direction:column;overflow:hidden;padding:clamp(12px,1.5vw,22px);background:linear-gradient(160deg,#2a1b11,#150e09);border-left:1px solid #9e783d;z-index:3}
#siegeOverlay #pn h3{margin:0 0 8px;font:700 clamp(18px,1.5vw,24px) Cinzel,Georgia,serif;color:#f2cc6b}
#siegeOverlay button:not(:where(.sg-view-control)){color:#f6e9d0;background:linear-gradient(#3c2919,#23170f);border:1px solid #8d6b39;border-radius:8px;padding:7px 10px;cursor:pointer;font:600 14px 'EB Garamond',Georgia,serif}
#siegeOverlay button:not(:where(.sg-view-control)):hover:not(:disabled){background:#513719;border-color:#e8b84a}
#siegeOverlay button.on{background:#573b1b;border-color:#f2cc6b;color:#fff1bf}
#siegeOverlay button.go{background:linear-gradient(#f2cc6b,#ca963a);color:#241709;border-color:#e8b84a;font-family:Cinzel,Georgia,serif}
#siegeOverlay button.go:hover:not(:disabled){background:linear-gradient(#ffe39a,#e5b44e)}
#siegeOverlay button:focus-visible{outline:2px solid #f2cc6b;outline-offset:2px}
#siegeOverlay button:disabled{opacity:.58;cursor:default}
#siegeOverlay #pn .row{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
#siegeOverlay .bar{height:6px;background:#503820;border-radius:4px;overflow:hidden;margin:4px 0}
#siegeOverlay .bar i{display:block;height:100%;background:#d7a84b}
#sgHud{position:absolute;z-index:2;left:62px;right:12px;bottom:14px;max-width:500px;pointer-events:none;color:#fff1d4;text-shadow:0 1px 3px #000;font-size:14px}
#sgStatusRow{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
#sgStat{display:inline-block;padding:4px 9px;background:#251910eb;border:1px solid #9e783d;border-radius:6px;font-variant-numeric:tabular-nums}
#sgLog{margin:5px 0 0;padding:5px 9px;list-style:none;background:#251910d9;border-radius:6px}
#sgLog:empty{display:none}
#sgLog li{line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#sgLog li:nth-child(n+4){color:#dcc7a5}
#siegeOverlay .sg-defeat{margin:8px 0 14px;padding:12px;border:1px solid #cb7357;border-radius:8px;background:#63322450;color:#ffe4d3}
#siegeOverlay #pn .sg-defeat h3{color:#ffbb9d}
#siegeOverlay .sg-defeat p{margin:0}
#siegeOverlay .sg-victory{margin:8px 0 14px;padding:12px;border:1px solid #d7a84b;border-radius:8px;background:#5c4a2050;color:#fff3d0}
#siegeOverlay #pn .sg-victory h3{color:#f2cc6b}
#siegeOverlay .sg-victory p{margin:0}
#siegeOverlay .sg-verdict{margin:0 0 6px;font:700 14px Cinzel,Georgia,serif;letter-spacing:.04em}
#siegeOverlay .sg-outcome-report{display:grid;gap:10px;margin:12px 0}
#siegeOverlay .sg-outcome-group{border:1px solid #e8b84a44;border-radius:8px;background:#0002;padding:9px 12px;min-width:0}
#siegeOverlay .sg-outcome-group h4{color:#f2cc6b;font:700 14px Cinzel,Georgia,serif;margin:2px 0 7px}
#siegeOverlay .sg-outcome-group dl{margin:0}
#siegeOverlay .sg-outcome-row{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:6px 0;border-bottom:1px solid #e8b84a24}
#siegeOverlay .sg-outcome-row:last-child{border-bottom:0}
#siegeOverlay .sg-outcome-row dt{min-width:0;overflow-wrap:anywhere;color:#ead9bc}
#siegeOverlay .sg-outcome-row dd{margin:0;font-weight:700;white-space:nowrap;color:#c0d994;font-variant-numeric:tabular-nums}
#siegeOverlay .sg-outcome-loss dd{color:#ffb19e}
#siegeOverlay .sg-outcome-note{display:block;color:#cbb894;font-size:12px;margin:5px 0 0;overflow-wrap:anywhere}
#siegeOverlay #pn small{display:block;color:#d9c5a2;margin-top:5px}
#siegeOverlay #bn,#siegeOverlay #toast{position:absolute;top:12px;left:12px;padding:8px 12px;border:1px solid #8d6b39;border-radius:8px;display:none;color:#fff0ce;background:#382517;z-index:5;max-width:min(460px,65vw);pointer-events:none}
#siegeOverlay #toast{top:55px}
/* Only navigation belongs on the battlefield rail. Wind is information,
   not a control; sound is a compact companion to the orders toggle. */
#siegeOverlay #wd{position:static;display:inline-flex;align-items:center;gap:5px;width:auto;height:auto;max-width:100%;padding:4px 7px;border:1px solid #9e783d;border-radius:6px;background:#251910eb;color:#ecd6ad;box-shadow:none;cursor:default;font:inherit;line-height:1.15}
#siegeOverlay #wda{display:grid;place-items:center;flex:none}
#siegeOverlay #wda svg{width:15px;height:15px}
#siegeOverlay #wdt{display:inline;overflow-wrap:anywhere}
#siegeOverlay #pt[hidden],#siegeOverlay #cb button[hidden]{display:none}
#siegeOverlay #sgTopTools{position:absolute;right:calc(var(--sg-panel) + 12px);top:12px;z-index:4;display:flex;align-items:center;gap:6px}
#siegeOverlay #sgTopTools #mt{width:34px;height:34px;padding:6px;display:grid;place-items:center;background:#382517;border:1px solid #8d6b39;border-radius:8px;color:#f2cc6b;cursor:pointer}
#siegeOverlay #sgTopTools #mt:hover{border-color:#e8b84a;background:#513719}
#siegeOverlay #sgTopTools #mt svg{width:19px;height:19px}
#siegeOverlay #cb{right:auto;left:12px;bottom:14px;z-index:3;--sg-circle:40px}
#siegeOverlay #cb .sg-view-control{width:var(--sg-circle);height:var(--sg-circle);min-width:var(--sg-circle);min-height:var(--sg-circle);max-width:var(--sg-circle);max-height:var(--sg-circle);flex:0 0 var(--sg-circle);aspect-ratio:1;border-radius:50%;padding:0}
#siegeOverlay #cb .sg-view-control svg{width:19px;height:19px}
#sgReplay{position:absolute;top:10px;left:10px;right:10px;z-index:6;max-width:590px;margin-inline:auto;padding:9px 12px;background:#251910f4;border:1px solid #b88d47;border-radius:10px;box-shadow:0 5px 14px #0007}
#sgReplay[hidden]{display:none}
#sgReplay header{display:flex;justify-content:space-between;align-items:center;gap:8px;font:700 15px Cinzel,Georgia,serif;color:#ffe3a0}
#sgReplay small{display:block;color:#d9c5a2;font-size:12px;margin:3px 0}
#sgReplayTime{font-family:Georgia,serif;font-variant-numeric:tabular-nums;white-space:nowrap}
#sgReplaySeek{width:100%;height:24px;accent-color:#e8b84a;touch-action:pan-x;display:block;margin:4px 0}
#sgReplay .sg-replay-actions{display:flex;flex-wrap:wrap;gap:5px}
#sgReplay .sg-replay-actions button{flex:1 1 auto;min-height:40px;padding:5px 8px;font-size:13px}
#siegeOverlay.replay-open #sgTopTools{display:none}
#siegeOverlay.replay-open #sgStage{inset:0}
#siegeOverlay.replay-open #pn{display:none}
#siegeOverlay.replay-open #cb{bottom:10px}
#siegeOverlay.replay-open #sgHud{bottom:14px}
#siegeOverlay.outcome-open .sg-actions button{flex:1 1 128px}

#siegeOverlay .sg-view-control[aria-pressed="false"]{background:linear-gradient(135deg,#ddc694,#b59560);color:#624927}
#siegeOverlay #sgTopTools #mt[aria-pressed="false"]{color:#bfa888;background:#2d2016}
#mt[aria-pressed="true"] .sg-muted,#mt[aria-pressed="false"] .sg-audible{display:none}
#siegeOverlay .sg-roster{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px}
#siegeOverlay .sg-unit{display:grid;justify-items:center;gap:3px;text-align:center;padding:5px;min-height:72px}
#siegeOverlay .sg-unit img{width:92px;height:58px;max-width:100%;pointer-events:none;background:transparent}
#siegeOverlay .sg-unit span{color:#e8b84a}
#siegeOverlay .sg-unit:disabled{opacity:.62;cursor:not-allowed;background:#21170f;border-color:#746041}
#siegeOverlay .sg-unit:disabled img{filter:grayscale(.85)}
#siegeOverlay .sg-unit .sg-unit-reason{font-size:12px;line-height:1.15;color:#f0c8a5;overflow-wrap:anywhere}
#siegeOverlay .sg-unit .sg-unit-reason[hidden]{display:none}
#siegeOverlay .sg-actions .sg-live-control{flex:1 1 auto}
#siegeOverlay .sg-instruction{margin:8px 0;padding:8px;border-left:3px solid #e8b84a;background:#e8b84a14}
#siegeOverlay .sg-raid-dash{display:grid;gap:6px;margin:8px 0;padding:10px;border:1px solid #9e783d;border-radius:9px;background:#e8b84a09}
#siegeOverlay .sg-raid-dash b{color:#f2cc6b}
#siegeOverlay .sg-raid-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;font-variant-numeric:tabular-nums}
#siegeOverlay .sg-raid-grid div{border:1px solid #e8b84a33;border-radius:5px;padding:5px 7px;background:#1a130d}
#siegeOverlay .sg-raid-grid small{margin:0;line-height:1.15}
#siegeOverlay .sg-raid-meter{height:8px;border-radius:6px;background:#713c2f;overflow:hidden}
#siegeOverlay .sg-raid-meter i{display:block;height:100%;background:linear-gradient(90deg,#748f50,#c4df8f);transition:width .2s}
#siegeOverlay .sg-raid-legend{font-size:12px;color:#d9c5a2}
#siegeOverlay .sg-raid-legend span{margin-right:8px}
#siegeOverlay .sg-raid-legend .warning{color:#f2cc6b}
#siegeOverlay .sg-raid-legend .protect{color:#87d4bf}
#siegeOverlay .sg-kicker{color:#ccaa68;font:700 11px Cinzel,Georgia,serif;letter-spacing:.09em}
#siegeOverlay .sg-orders-body{min-height:0;flex:1 1 auto;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:thin}
#siegeOverlay .sg-orders-header,#siegeOverlay .sg-actions{flex:none}
#siegeOverlay .sg-actions:empty{display:none}
#siegeOverlay .sg-actions{display:flex;flex-wrap:wrap;gap:6px;padding:9px 0;background:#1d130c;border-top:1px solid #785a31}
/* Deployment has one primary action. Keep it in the fixed footer, with a
   strongly contrasted horn and full-width touch target. */
#siegeOverlay .sg-deploy-actions{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;padding:10px 0 2px}
#siegeOverlay .sg-deploy-actions button.sg-horn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:58px;padding:9px 12px;border:2px solid #ffdf91;border-radius:10px;background:linear-gradient(#ffe29a,#dfac42);color:#261708;font:700 calc(17px * var(--manna-text-scale,1))/1.2 Cinzel,Georgia,serif;text-align:center;white-space:normal;overflow-wrap:anywhere;box-shadow:0 3px 12px #e8b84a35}
#siegeOverlay .sg-horn svg{width:32px;height:32px;flex:none}
#siegeOverlay .sg-horn span{min-width:0}
#siegeOverlay .sg-deploy-actions button.sg-horn:hover:not(:disabled){background:linear-gradient(#fff0bb,#efbf59);border-color:#fff0bb;box-shadow:0 3px 14px #e8b84a66}
#siegeOverlay .sg-deploy-actions button.sg-horn:disabled{background:linear-gradient(#68532d,#49371e);border-color:#8f7340;color:#e0c797;box-shadow:none;opacity:.65;cursor:not-allowed}
#siegeOverlay .sg-deploy-actions button[data-a="retreat"]{justify-self:center;min-height:44px;width:100%;max-width:100%;background:#21160e;border-color:#785a31;overflow-wrap:anywhere}
@media(max-width:740px){#siegeOverlay .sg-deploy-actions button.sg-horn{min-height:48px;padding:6px 9px;font-size:calc(15px * var(--manna-text-scale,1))}#siegeOverlay .sg-horn svg{width:26px;height:26px}}
@media(max-height:500px) and (orientation:landscape){#siegeOverlay .sg-deploy-actions{grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:6px;padding:5px 0 0}#siegeOverlay .sg-deploy-actions button.sg-horn{min-height:48px;padding:5px 8px;font-size:calc(14px * var(--manna-text-scale,1));gap:5px}#siegeOverlay .sg-horn svg{width:25px;height:25px}#siegeOverlay .sg-deploy-actions button[data-a="retreat"]{min-height:44px;padding:4px 7px}}

#siegeOverlay.panel-closed #pn{display:none}
#siegeOverlay.panel-closed #sgStage{inset:0}
#siegeOverlay.panel-closed #sgTopTools{right:12px}
@media(max-width:740px),(max-height:500px) and (orientation:portrait){
  #sgStage{inset:0 0 46%}
  #sgHud{left:8px;right:8px;bottom:104px;font-size:12px}
  #siegeOverlay.attack-view #sgHud{bottom:56px}
  #siegeOverlay.replay-open #sgHud{bottom:104px}
  #siegeOverlay.replay-open.attack-view #sgHud{bottom:56px}
  #sgLog li:nth-child(n+4){display:none}
  #siegeOverlay #pn{inset:54% 0 0;width:auto;border-left:0;border-top:1px solid #9e783d}
  #siegeOverlay #sgTopTools{right:8px;top:8px}
  #siegeOverlay #cb{bottom:calc(46% + 8px);left:8px;flex-direction:row;flex-wrap:wrap;gap:4px;max-width:calc(100vw - 16px);--sg-circle:44px}
  #siegeOverlay #sgReplay{top:8px;left:8px;right:8px;padding:7px 9px}
  #sgReplay .sg-replay-actions button{min-height:44px;font-size:12px}
  #siegeOverlay .sg-roster{grid-template-columns:repeat(3,minmax(0,1fr))}
  #siegeOverlay.panel-closed #cb{bottom:8px}
  /* Outcome needs more room than the live controls; the field stays visible. */
  #siegeOverlay.outcome-open #sgStage{inset:0 0 62%}
  #siegeOverlay.outcome-open #pn{inset:38% 0 0}
  #siegeOverlay.outcome-open #cb{bottom:calc(62% + 8px)}
  #siegeOverlay.replay-open #cb{bottom:8px}
  #siegeOverlay.outcome-open .sg-outcome-report{gap:6px;margin:8px 0}
  #siegeOverlay.outcome-open .sg-outcome-row{padding:4px 0}
  #siegeOverlay.outcome-open .sg-outcome-group{padding:7px 10px}
}
`;
  document.head.appendChild(css);
  const ov = document.createElement('div');
  ov.id = 'siegeOverlay';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', t('Battle')); ov.setAttribute('data-i18n-aria','Battle');
  const strokeIcon = path => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  const viewIcon = id => document.querySelector(`#${id} svg`)?.outerHTML || '';
  const control = (id,label,icon,toggle = false) =>
    `<button type="button" class="sg-view-control" id="${id}" title="${t(label)}" aria-label="${t(label)}" data-i18n-title="${label}" data-i18n-aria="${label}"${toggle ? ' aria-pressed="true"' : ''}>${icon}</button>`;
  ov.innerHTML = `
<div id="sgStage">
  <div id="sgDeployGuide" hidden>
    <svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="3" width="26" height="26" rx="3" fill="#b17b2f" stroke="#ffe09b" stroke-width="2"/><path d="M16 9v14M9 16h14" stroke="#fff1c6" stroke-width="3" stroke-linecap="round"/></svg>
    <div><b id="sgDeployTitle"></b><small id="sgDeployStatus"></small></div>
  </div>
  <div id="sgHud" aria-label="${t('Battlefield information')}" data-i18n-aria="Battlefield information">
    <div id="sgStatusRow"><div id="sgStat"></div><div class="sg-wind" id="wd" role="img" aria-label="${t('Wind direction')}" data-i18n-aria="Wind direction" title="${t('Wind direction')}" data-i18n-title="Wind direction"><div id="wda">${strokeIcon('<path d="M4 12h15m-6-6 6 6-6 6"/>')}</div><div id="wdt"></div></div></div>
    <ul id="sgLog" aria-label="${t('Recent battle events')}" data-i18n-aria="Recent battle events"></ul>
  </div>
</div>
<div id="pn"></div>
<section id="sgReplay" hidden aria-label="${t('Battle replay')}" data-i18n-aria="Battle replay">
  <header><span data-i18n="Battle replay">${t('Battle replay')}</span><span id="sgReplayTime" dir="ltr"></span></header>
  <small data-i18n="Replay only — the battle result is unchanged.">${t('Replay only — the battle result is unchanged.')}</small>
  <input type="range" id="sgReplaySeek" min="0" max="0" step=".05" value="0" aria-label="${t('Replay timeline')}" data-i18n-aria="Replay timeline">
  <div class="sg-replay-actions">
    <button type="button" id="sgReplayPlay">${t('Pause')}</button>
    <button type="button" id="sgReplayRestart" data-i18n="Restart replay">${t('Restart replay')}</button>
    <button type="button" id="sgReplayFocus" data-i18n="Focus action">${t('Focus action')}</button>
    <button type="button" id="sgReplayReturn" class="go" data-i18n="Return to results">${t('Return to results')}</button>
  </div>
</section>
<div id="toast"></div>
<div id="bn"></div>

<div id="sgTopTools">${control('mt','Battle sound',strokeIcon('<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" stroke="none"/><path class="sg-audible" d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/><path class="sg-muted" d="m16 9 5 6m0-6-5 6"/>'),true)}<button id="pt" data-i18n="Hide orders">${t("Hide orders")}</button></div>
<div class="view-panel" id="cb" role="toolbar" aria-label="${t('Battlefield view controls')}" data-i18n-aria="Battlefield view controls">
  ${control('rl','Turn view left',viewIcon('btnRotL'))}
  ${control('rr','Turn view right',viewIcon('btnRotR'))}
  ${control('zi','Zoom in',viewIcon('btnZoomIn'))}
  ${control('zo','Zoom out',viewIcon('btnZoomOut'))}
  ${control('sgRecenter','Recenter battlefield',strokeIcon('<circle cx="12" cy="12" r="6"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>'))}
</div>`;
  document.body.appendChild(ov);
})();
let seed=11;
const BATTLE_LIMIT = 240;
const BASE_FIELD_SIZE=28;let N=BASE_FIELD_SIZE,C=N/2,CX=C,CY=C;
const SQ=40,PI=Math.PI,TL=.7,D4=[[0,1],[1,0],[0,-1],[-1,0]];
const TCOST=[0,60,110,170,240],WR=l=>5+3.5*l,FR=l=>2.5+l,LOOT={granary:150,pen:100},CAP=640,RATE=22,TENTC=[0,15,25,45],TENTR=[0,1,2,4],TENTK=[0,20,40,80],TENTN=["","Small","Medium","Large"];
const S={wall:{n:"Wall",hp:700,cost:6,blk:1,i:"A line of sentry posts. Raiders path to gaps or hack through if the detour is long."},tower:{n:"Watchtower",blk:1,i:"Early warning: a taller tower spots raiders further out, so troops start mustering sooner. Click a tower with a taller height selected to upgrade it."},spikes:{n:"Spike trench",hp:1,cost:12,i:"Slows raiders 60% and wounds them. Best placed in gaps."},granary:{n:"Grain store",hp:500,cost:40,i:"Your grain. Raiders try to steal it."},pen:{n:"Flock pen",hp:300,cost:30,i:"Your sheep and goats. Raiders try to steal them."},gate:{n:"Gate",hp:1200,cost:0,blk:1},house:{n:"House",hp:350,cost:0,blk:1},firebreak:{n:"Firebreak",hp:1,cost:10,i:"Cleared, wet sand. Fire cannot jump across it: leave one empty tile between two structures and fill the gap with a firebreak."},tent:{n:"Tent",hp:260,cost:25,blk:1,i:"Three sizes. Bigger tents house more troops: they raise muster speed and reserve cap more. Click a tent with a bigger size selected to upgrade it. Tents burn fast and fire jumps to neighbours, so space them apart. Raiders may hack through or torch them."},palace:{n:"Palace",hp:3000,cost:0,blk:1}};
const T={spear:{n:"Spearmen",c:70,hp:30,d:2.6,r:1.6,sp:1.5,i:"Hold lines. Beat swordsmen. Weak to arrows."},sword:{n:"Swordsmen",c:80,hp:30,d:3,r:1.4,sp:1.9,i:"Beat archers, break walls. Weak to spears."},archer:{n:"Archers",c:90,hp:24,d:2.2,r:6,sp:1.6,i:"Volleys at range 6. Beat spears. Weak to swords."},water:{n:"Water carriers",c:50,hp:20,d:.5,r:1.2,sp:1.6,i:"Douse fires within about 14 tiles, saving tents and grain. Weak in a fight, and they never chase raiders."},ram:{n:"Battering ram",c:100,hp:45,d:6,ds:.8,r:1.3,sp:1,i:"Roofed ram crew: shrugs off tower arrows, smashes gates, walls and towers fast. Slow, and weak against soldiers."},ladder:{n:"Ladder team",c:70,hp:30,d:2,ds:2.4,r:1.4,sp:1.7,i:"Plant ladders on a wall: for a few seconds every squad can climb over at that spot. Defenders at the wall knock ladders down fast."},siege:{n:"Siege tower",c:150,hp:60,d:1,ds:.5,r:1.6,sp:.8,i:"Rolls up to a wall, drops its bridge and holds it open for 30 seconds. Troops pour out onto the wall. Takes half arrow damage, but boiling oil sets it alight."}};
const DN={wall:"Sentry post",tower:"Watch tower",granary:"Grain store",pen:"Flock pen",firebreak:"Firebreak",tent:"Tent",palace:"Chief’s tent"},NM=b=>t(G.mode=="defend"&&DN[b.t]?DN[b.t]:S[b.t].n);
const BEAT={spear:"sword",sword:"archer",archer:"spear"},BM={sword:1,spear:.5,archer:.5,water:.1,ram:1,ladder:.4,siege:.2},NAMES=["Greenvale (easy)","Ironwall (medium)","Dread Citadel (hard)","Stonehold (walled city)"],EDGE=["top-right","top-left","bottom-right","bottom-left"];
const mhp=(t,l)=>t=="tower"?450+250*l:t=="tent"?[0,150,260,420][l]:S[t].hp,fullc=b=>b.t=="tower"?TCOST[b.lv]:b.t=="tent"?TENTC[b.lv]:S[b.t].cost,bcost=b=>b.dead?0:fullc(b);
const mkb=(t,x,y,lv=1)=>({t,x,y,lv,hp:mhp(t,lv),max:mhp(t,lv),cd:0,loot:LOOT[t]||0,lootMax:LOOT[t]||0});
const mkq=(side,t,x,y,men)=>({side,t,x,y,hx:x,hy:y,hp:(men||G.mps||SQ)*T[t].hp,max:(men||G.mps||SQ)*T[t].hp,adv:side=="A",seen:0,ac:0,fa:0,mvg:0,cap:60,carry:0,st:"guard"});
const nn=q=>Math.ceil(q.hp/T[q.t].hp),dps=(a,b)=>nn(a)*(T[a.t].ds||T[a.t].d)*(BEAT[a.t]==b.t?1.6:1),dstage=b=>{const r=1-b.hp/b.max;return r<.25?0:r<.5?1:r<.75?2:3};
function gen(L){let o=[mkb("palace",C,C)];const put=(t,x,y,lv)=>{o=o.filter(b=>b.x!=x||b.y!=y);o.push(mkb(t,x,y,lv))};
 const R=[5,6,7][L],gw=[1,1,0][L],gp=[[3,-3,3,-3],[2,-4,99,99],[-2,99,99,99]][L];
 for(let i=-R;i<=R;i++)[[C+i,C-R],[C-R,C+i],[C+R,C+i],[C+i,C+R]].forEach(([x,y],s)=>{const g=gp[s];if(g!=99&&Math.abs(i-g)<=gw){if(L&&i==g)put("spikes",x,y)}else put("wall",x,y)});
 [[-R,-R],[R,-R],[-R,R],[R,R]].forEach(([a,b])=>put("tower",C+a,C+b,[1,2,3][L]));if(L>0)put("tower",C,C-R,2);if(L>1)put("tower",C-R,C,2);
 [[-2,-2],[2,2],[2,-2],[-2,2]].slice(0,L+2).forEach(([a,b])=>put("granary",C+a,C+b));put("pen",C,C-3);put("pen",C,C+3);
 [[-3,-3],[3,3],[-3,3],[3,-3],[-3,0],[3,0]].slice(0,4+L).forEach(([dx,dy])=>put("house",C+dx,C+dy));
 {const cnt=[5,8,11][L],pat=[2,1,3,1,2,1,3,2,1,2,3];for(let i=0;i<cnt;i++){const a=i/cnt*PI*2+.35,x=C+Math.round(Math.cos(a)*(R+2)),y=C+Math.round(Math.sin(a)*(R+2));if(!o.some(b=>b.x==x&&b.y==y)&&okBuild(x,y))put("tent",x,y,pat[i%11])}}return o}
function genCamp(){let o=[mkb("palace",C,C)];const put=(t,x,y,lv)=>{o=o.filter(b=>b.x!=x||b.y!=y);o.push(mkb(t,x,y,lv))},R=5,gp=[3,-3,3,-3];
 for(let i=-R;i<=R;i++)[[C+i,C-R],[C-R,C+i],[C+R,C+i],[C+i,C+R]].forEach(([x,y],s)=>{if(Math.abs(i-gp[s])>1)put("wall",x,y)});
 [[-R,-R],[R,-R],[-R,R],[R,R]].forEach(([a,b])=>put("tower",C+a,C+b,1));[[-2,-2],[2,2]].forEach(([a,b])=>put("granary",C+a,C+b));put("pen",C,C-3);put("pen",C,C+3);
 [[-3,2,3],[3,-2,3],[-4,-1,2],[4,1,2],[-1,-4,2],[-2,0,1],[2,0,1],[1,-3,1],[-1,3,1]].forEach(([a,b,l])=>put("tent",C+a,C+b,l));[[-3,-1],[3,1]].forEach(([a,b])=>put("firebreak",C+a,C+b));return o}
function genStone(){let o=[];const put=(t,x,y,lv,hp)=>{o=o.filter(b=>b.x!=x||b.y!=y);const b=mkb(t,x,y,lv);if(hp){b.stone=1;b.hp=b.max=hp}o.push(b)},R=6;
 put("palace",C,C,1,4000);
 for(let i=-R;i<=R;i++)[[C+i,C-R],[C-R,C+i],[C+R,C+i],[C+i,C+R]].forEach(([x,y])=>put("wall",x,y,1,2600));
 put("gate",C,C+R,1);[[-R,-R],[R,-R],[-R,R],[R,R],[-1,R],[1,R]].forEach(([a,b])=>put("tower",C+a,C+b,3,2200));
 [[-4,-3],[-4,-1],[-4,1],[-4,3],[4,-3],[4,-1],[4,1],[4,3],[-2,-4],[2,-4],[-2,4],[2,4]].forEach(([a,b])=>put("house",C+a,C+b));
 for(let i=-3;i<=3;i++)[[C+i,C-3],[C-3,C+i],[C+3,C+i],[C+i,C+3]].forEach(([x,y])=>put("wall",x,y,1,1800));put("gate",C,C-3,1);{const g0=o.find(b=>b.t=="gate"&&b.x==C&&b.y==C+R);g0.oil=1;g0.oilCd=4;g0.pour=0;g0.fo=[0,1]}
 put("granary",C-2,C-1);put("granary",C+2,C+1);[[-1,1],[1,1]].forEach(([a,b])=>put("spikes",C+a,C+R+b));return o}
const GAR=[[["spear",0,-3],["sword",0,3]],[["spear",-3,0],["sword",3,0],["archer",0,-3]],[["spear",0,-4],["spear",0,4],["sword",-4,0],["archer",4,0],["archer",-1,-1]],[["spear",0,4],["spear",-1,4],["archer",-2,-2],["sword",0,2]]];
const G={mode:"defend",tool:"wall",tl:1,sel:null,sim:null,lv:1,spd:1,city:0,hov:null,sample:null,mine:[],BUD:800,RES:400,ABUD:600,pause:true,showW:false,cine:true,day:1,ts:2,mps:SQ};
const noCamp=()=>({dead:0,hp:0,max:1,t:"wall",x:0,y:0,lv:1,rs:0});
G.mine=[];
const $=id=>document.getElementById(id),live=()=>G.mine.filter(b=>!b.dead),spent=()=>G.mine.reduce((s,b)=>s+bcost(b),0),edgeI=([x,y])=>y==0?0:x==0?1:x==N-1?2:3;
/* ---------- simulation ---------- */
let CUR=null,SOFT=new Uint8Array(N*N);const soft=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&SOFT[(x|0)+(y|0)*N];
const inG=(x,y)=>x>=0&&y>=0&&x<N&&y<N,cellOK=(x,y)=>!CUR||!inG(x,y)||CUR.gtype[x][y]!=2,stepOK=(x0,y0,x1,y1)=>!CUR||!inG(x0,y0)||!inG(x1,y1)||(CUR.gtype[x1][y1]!=2&&Math.abs(CUR.ter[x0][y0]-CUR.ter[x1][y1])<2),
 reachOK=(x,y)=>!CUR||!CUR.reach||CUR.reach[x+y*N]==1,okBuild=(x,y)=>!CUR||(CUR.gtype[x][y]!=2&&!CUR.occ[x][y]&&CUR.FD[x][y]<.55),hgs=(x,y)=>CUR?hgAt(x-N/2,y-N/2):0,WRat=(l,x,y)=>WR(l)+(CUR&&inG(x,y)?Math.max(0,CUR.TH[x][y]-.05)*1.1:0);
const WINDV=[.92,.39],FLAM=(n,mode)=>n.campCentre?0:n.t=="tent"?.35:n.t=="house"&&mode=="attack"?.22:mode=="defend"?({granary:.25,tower:.15,wall:.03,pen:.15,palace:.1}[n.t]||0):0;
let WA=.4,WS=1;function newWind(){WA=Math.random()*PI*2;WS=.6+Math.random()*1.1;WINDV[0]=Math.cos(WA);WINDV[1]=Math.sin(WA)}newWind();
let snd=()=>{},ev=()=>{};
const tentSum=(s,A)=>s.bl.reduce((a,b)=>a+(b.t=="tent"&&b.hp>0?A[b.lv]:0),0);
function rg(s){s.g=[];s.fb=[];s.lad=[];s.bl.forEach(b=>{if(b.hp>0&&!b.campCentre&&S[b.t].blk&&!(b.sentry&&b.lv===1)&&!(b.ladder>0))s.g[b.x+b.y*N]=b;if(b.ladder>0&&b.hp>0)s.lad[b.x+b.y*N]=b.bridge?2:1;if(b.t=="firebreak"&&!b.dead)s.fb[b.x+b.y*N]=1})}
/* Snapshot only visual scalar state (never path fields, cargo pointers or
   campaign objects). Replay is a recording of the original battle, not a rerun. */
function replayId(o){if(!battleIds.has(o))battleIds.set(o,nextBattleId++);return battleIds.get(o)}
function replayFields(o){
 const copy={};for(const [key,value] of Object.entries(o)){
  if(value==null||['number','boolean','string'].includes(typeof value))copy[key]=value;
  else if(Array.isArray(value)&&value.length<=4&&value.every(v=>typeof v==='number'))copy[key]=value.slice();
 }return copy;
}
function captureBattleFrame(s,force=false){
 if(!s||replay||(!s.go&&!force))return;
 const last=battleFrames[battleFrames.length-1];
 if(!force&&last&&s.t-last.t<.2-1e-5)return;
 const frame={t:s.t,bl:s.bl.map(b=>({...replayFields(b),id:replayId(b)})),sq:s.sq.map(q=>({...replayFields(q),id:replayId(q)})),
  arr:s.arr.slice(0,90).map(replayFields),dust:s.dust.slice(0,45).map(replayFields),log:s.log.slice(0,5),
  storm:!!s.storm,warn:s.warn,wind:[WA,WS],res:s.res};
 if(last&&Math.abs(last.t-s.t)<1e-6)battleFrames[battleFrames.length-1]=frame;
 else battleFrames.push(frame);
}
function newSim(bl,sq,mode,res){battleFrames=[];battleIds=new WeakMap();nextBattleId=1;G.sim={bl,sq,arr:[],dust:[],t:0,go:mode=="defend",paused:false,over:false,mode,res,log:[],waves:[],dirty:1,np:0,alert:0,txt:"",warn:null,stolen:0,contact:0,ai:0,k:0,total:bl.reduce((a,b)=>a+(b.loot||0),0)};rg(G.sim);G.sel=null;
 if(mode==="attack"){
  const objective=bl.find(b=>b.t==="palace");
  G.sim.pf=fld(G.sim,objective?.x??CX,objective?.y??CY);
 }
}
const noEmo=t=>String(t).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu,"").replace(/\s{2,}/g," ").trim();
const say=m=>{if(replay)return;const s=G.sim;s.log.unshift(s.t.toFixed(0)+"s "+noEmo(m));s.log.length=Math.min(s.log.length,40)};
function routeStep(x,y,a,b){
  if (!cellOK(a,b) || !stepOK(x,y,a,b)) return false;
  return x===a || y===b ||
    (cellOK(a,y) && cellOK(x,b) && stepOK(x,y,a,y) && stepOK(x,y,x,b) &&
      stepOK(a,y,a,b) && stepOK(x,b,a,b));
}
function fld(s,tx,ty){const D=new Float32Array(N*N).fill(1e9),T0=tx+ty*N,q=[T0];D[T0]=0;let head=0;
 while(head<q.length){const i=q[head++],x=i%N,y=i/N|0,pen=s.g[i]&&i!=T0?(s.g[i].t=="gate"?8:s.g[i].stone?28:18):0;for(let dx=-1;dx<2;dx++)for(let dy=-1;dy<2;dy++){const a=x+dx,b=y+dy;if((!dx&&!dy)||a<0||b<0||a>=N||b>=N||!cellOK(a,b)||!routeStep(a,b,x,y))continue;const j=a+b*N,nd=D[i]+(dx&&dy?1.41:1)+pen+(SOFT[j]?.8:0);if(nd<D[j]){D[j]=nd;q.push(j)}}}return D}
const arrow=(s,x,y,z,x2,y2,f)=>{snd("arrow");s.arr.push({a:[x,y,z],b:[x2,y2,.25],l:.55,m:.55,f})};
const puff=(s,x,y,c,l,z=.1)=>s.dust.push({x,y,z,l,m:l,c});
function mv(s,q,tx,ty,dt,sd=.1){const d=Math.hypot(tx-q.x,ty-q.y);if(d<=sd)return 0;q.fa=Math.atan2(tx-q.x,ty-q.y);const ux=(tx-q.x)/d,uy=(ty-q.y)/d,gr=CUR?(hgs(q.x+ux*.3,q.y+uy*.3)-hgs(q.x,q.y))/.3:0,
 sp=T[q.t].sp*dt*(q.slow?.4:1)*(soft(q.x,q.y)?.65:1)*(s&&s.lad&&s.lad[Math.floor(q.x)+Math.floor(q.y)*N]==1?.5:1)*Math.max(.5,Math.min(1.15,1-.45*gr)),k=Math.min(sp,d-sd)/d;let nx=q.x+(tx-q.x)*k,ny=q.y+(ty-q.y)*k;
 const c0x=Math.floor(q.x),c0y=Math.floor(q.y),c1x=Math.floor(nx),c1y=Math.floor(ny);
 if((c1x!=c0x||c1y!=c0y)&&!stepOK(c0x,c0y,c1x,c1y)){const yx=q.y+Math.sign(ty-q.y)*Math.min(Math.abs(ty-q.y),sp),xx=q.x+Math.sign(tx-q.x)*Math.min(Math.abs(tx-q.x),sp);
  if(Math.abs(ty-q.y)>.01&&stepOK(c0x,c0y,c0x,Math.floor(yx))){nx=q.x;ny=yx}else if(Math.abs(tx-q.x)>.01&&stepOK(c0x,c0y,Math.floor(xx),c0y)){nx=xx;ny=q.y}else return 0}
 q.x=nx;q.y=ny;return 1}
function march(s,q,dt){if(q.docked)return 2;const D=q.ot?q.of:(q.adv?s.pf:null);if(!D)return 0;if(q.x<.5||q.y<.5||q.x>N-.5||q.y>N-.5)return mv(s,q,Math.min(N-.6,Math.max(.6,q.x)),Math.min(N-.6,Math.max(.6,q.y)),dt,.05);if(q.pathField===D&&q.pathTile!=null&&!s.g[q.pathTile]){
  const px=q.pathTile%N+.5,py=(q.pathTile/N|0)+.5;
  if(Math.hypot(px-q.x,py-q.y)>.06&&mv(s,q,px,py,dt,.05))return 1;
 }
 q.pathTile=null;
 const x=q.x|0,y=q.y|0,here=x+y*N;let bi=here,best=Infinity;
 for(let dx=-1;dx<2;dx++)for(let dy=-1;dy<2;dy++){
  const a=x+dx,b=y+dy,j=a+b*N;
  if(!inG(a,b)||D[j]>=D[here]||!routeStep(x,y,a,b))continue;
  const wall=s.g[j],penalty=wall&&D[j]>0?(wall.t==="gate"?8:wall.stone?28:18):0;
  const cost=D[j]+(dx&&dy?1.41:1)+penalty+(SOFT[here]?.8:0);
  if(cost<best){best=cost;bi=j}
 }

 const bd=s.g[bi];if(bd&&bi!=x+y*N){q.fa=Math.atan2(bd.x+.5-q.x,bd.y+.5-q.y);if(q.t=="siege"&&bd.t=="wall"){q.fa=Math.atan2(bd.x+.5-q.x,bd.y+.5-q.y);q.pl=(q.pl||0)+dt;if(q.pl>=3){q.docked=1;bd.ladder=30;bd.bridge=1;bd.bq=q;bd.ld=[q.x-bd.x-.5,q.y-bd.y-.5];s.dirty=1;
  const dx=bd.x+.5-q.x,dy=bd.y+.5-q.y,sx=Math.abs(dx)>=Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)],tr=mkq("A","sword",bd.x+sx[0]+.5,bd.y+sx[1]+.5);tr.hp=tr.max=SQ*30*.85;tr.adv=true;s.sq.push(tr);s.dockN=(s.dockN||0)+1;say(t("🏰 A siege tower docks, troops pour over the wall!"))}return 2}
 if(q.t=="ladder"&&bd.t=="wall"){q.pl=(q.pl||0)+dt;if(q.pl>=2){q.pl=0;bd.ladder=14;bd.ld=[q.x-bd.x-.5,q.y-bd.y-.5];s.dirty=1;say(t("🪜 Ladders are up against the wall!"))}return 2}bd.hp-=nn(q)*T[q.t].d*BM[q.t]*dt;if(bd.t=="tent"&&!(bd.fire>0)&&q.side=="A"&&Math.random()<.8*dt){bd.fire=12;say(t("🔥 Raiders torch a tent!"))}return 2}q.pathTile=bi;q.pathField=D;return mv(s,q,bi%N+.5,(bi/N|0)+.5,dt,.05)}
function step(dt){const s=G.sim;if(!s||replay||s.over||!s.go||s.paused)return;captureBattleFrame(s);s.t+=dt;s.alert=Math.max(0,s.alert-dt);rg(s);WA+=(Math.random()-.5)*.5*dt;WS=Math.max(.4,Math.min(1.8,WS+(Math.random()-.5)*.3*dt));WINDV[0]=Math.cos(WA);WINDV[1]=Math.sin(WA);
 const pal=s.bl.find(b=>b.t=="palace");
 if(s.dirty){s.pf=fld(s,pal?.x ?? CX,pal?.y ?? CY);s.dirty=0;s.sq.forEach(q=>{if(q.ot)q.of=fld(s,q.ot[0],q.ot[1])})}
 while(s.waves.length&&s.waves[0].t<=s.t){const w=s.waves.shift();w.u.forEach((t,k)=>{const[ee,u]=pickSpawn(w.e,Math.max(3,Math.min(N-3,w.p+(k-1)*1.5))),p=[[u,-6],[-6,u],[N+6,u],[u,N+6]][ee];const pos=w.positions?.[k]||p;const q=mkq("A",t,pos[0],pos[1],(opts&&opts.raidMenPerSquad)||((opts&&opts.menPerSquad)||SQ));if(G.lv>=1&&k==0&&w.t>0)q.role="decoy";else if(Math.random()<[.15,.3,.45][G.lv])q.role="arson";s.sq.push(q)})}
 const A=s.sq.filter(q=>q.side=="A"&&q.hp>0),D=s.sq.filter(q=>q.side=="D"&&q.hp>0);
 s.bl.forEach(b=>{if(b.hp<=0||(b.t!="tower"&&!b.sentry))return;const power=postPower(b);if(!power)return;const r=protectiveRange(b);b.cd-=dt;let t=null,m=1e9;A.forEach(q=>{const k=Math.hypot(q.x-b.x-.5,q.y-b.y-.5);if(k<=r&&k<m){m=k;t=q}});
  if(t){t.hp-=power*(t.t=="ram"?.3:t.t=="siege"?.5:1)*dt;if(b.cd<=0){b.cd=.4;for(let i=0;i<3;i++)arrow(s,b.x+.5,b.y+.5,b.sentry?.5:b.lv*TL+.5,t.x+Math.random()-.5,t.y+Math.random()-.5)}}});
 A.forEach(q=>{if(q.seen)return;const tw=s.bl.find(b=>b.hp>0&&(b.t==="tower"||b.sentry)&&warningRange(b,s)>0&&Math.hypot(b.x+.5-q.x,b.y+.5-q.y)<=warningRange(b,s));
  if(tw||(s.mode=="defend"&&Math.hypot(q.x-CX,q.y-CY)<=6)){q.seen=1;const first=s.warn==null;if(first){s.warn=s.t;ev("warn",q)}
   if(s.mode=="defend"){s.alert=3;say(tw?(first?t("⚠ WARNING! "):t("⚠ More raiders: "))+t(T[q.t].n)+t(" spotted ")+Math.round(Math.hypot(tw.x+.5-q.x,tw.y+.5-q.y))+(tw.sentry?t(" tiles from a sentry post"):t(" tiles from a watchtower")):t("🔔 No warning — raiders are already at the camp!"))}else if(first)say(t("🔔 The enemy sounds the alarm! Reinforcements will muster."))}});
 if(s.warn!=null){if(s.mode=="defend"){s.rate=8+tentSum(s,TENTR);s.cap=320+tentSum(s,TENTK);const gained=Math.min(s.reinforcements??Infinity,s.rate*dt,Math.max(0,s.cap-s.res));s.res+=gained;if(s.reinforcements!=null)s.reinforcements-=gained}else if(s.k<8){s.ai+=([4,6,9,2][G.city]+.7*tentSum(s,TENTR)+.1*s.bl.filter(b=>b.t=="house"&&b.hp>0).length)*dt;if(s.ai>=70){s.ai-=70;s.sq.push(mkq("D",["spear","sword","archer"][s.k++%3],C+.5,C+1.5,G.mps));say(t("🥁 Enemy reinforcements muster at the palace"))}}}
 if(s.mode=="defend"&&s.warn!=null&&!s.contact&&A.some(q=>Math.hypot(q.x-CX,q.y-CY)<=9||q.carry>0)){s.contact=s.t;say(t("Raiders reach the camp — you had ")+(s.t-s.warn).toFixed(0)+t("s of warning (")+Math.floor(s.res)+t(" troop points mustered)"));if(G.pause){s.paused=true;s.contactPaused=true;ui()}}
 s.sq.forEach(q=>{if(q.hp<=0)return;const d=T[q.t],foes=q.side=="A"?D:A;let foe=null,m=1e9;
  foes.forEach(f=>{const k=Math.hypot(f.x-q.x,f.y-q.y);if(k<m){m=k;foe=f}});
  q.slow=q.side=="A"&&s.bl.some(b=>b.t=="spikes"&&b.hp>0&&b.x==(q.x|0)&&b.y==(q.y|0));if(q.slow)q.hp-=30*dt;
  q.busy=0;q.mvg=0;q.wat=0;q.stl=0;q.ac-=dt;if(q.burn>0){q.burn-=dt;q.hp-=q.max*.025*dt}
  if(q.side==='A'&&s.mode==='defend'&&s.routed)lootAI(s,q,dt);
  else if(foe&&m<=d.r){q.fa=Math.atan2(foe.x-q.x,foe.y-q.y);foe.hp-=dps(q,foe)*dt;q.busy=1;if(m<3){if(Math.random()<.05)snd("clash");if(Math.random()<.14)puff(s,(q.x+foe.x)/2,(q.y+foe.y)/2,0xffe9a0,.25,.35)}if(q.t=="archer"&&q.ac<=0){q.ac=.5;for(let i=0;i<4;i++)arrow(s,q.x,q.y,.3,foe.x+Math.random()-.5,foe.y+Math.random()-.5)}}
  else if(q.side=="D"&&q.t=="water"&&waterAI(s,q,dt)){}
  else if(q.side=="D"){const ag=q.st=="hold"||q.st=="back"||q.t=="water"?0:q.st=="charge"?16:(q.t=="archer"?7:6),ch=foe&&m<=ag&&Math.hypot(q.x-q.hx,q.y-q.hy)<(q.st=="charge"?99:9);q.mvg=mv(s,q,ch?foe.x:q.hx,ch?foe.y:q.hy,dt,ch?d.r*.8:.1)}
  else if(s.mode=="defend")lootAI(s,q,dt);
  else{let tb=null;if(q.t=="archer"&&q.fire)tb=s.bl.find(b=>b.hp>0&&(b.t=="tent"||b.t=="house")&&!(b.fire>0)&&Math.hypot(b.x+.5-q.x,b.y+.5-q.y)<=d.r);if(!tb&&q.t=="archer")tb=s.bl.find(b=>b.hp>0&&b.t=="tower"&&Math.hypot(b.x+.5-q.x,b.y+.5-q.y)<=d.r)||(pal?.hp>0&&Math.hypot(pal.x+.5-q.x,pal.y+.5-q.y)<=d.r?pal:null);
   if(tb){q.fa=Math.atan2(tb.x+.5-q.x,tb.y+.5-q.y);tb.hp-=nn(q)*d.d*BM.archer*dt;q.busy=1;if(q.ac<=0){q.ac=.5;const fa=q.fire&&(tb.t=="tent"||tb.t=="house");for(let i=0;i<4;i++)arrow(s,q.x,q.y,.3,tb.x+.5,tb.y+.5,fa);if(fa&&Math.random()<.55&&!(tb.fire>0)){tb.fire=12;say(t("🔥 Fire arrows ignite an enemy tent!"))}}}
   else{if(q.fire&&q.t=="archer"&&q.adv&&!(q.hunt>s.t)){let nt=null,mm=1e9;s.bl.forEach(b=>{if(b.hp>0&&(b.t=="tent"||b.t=="house")&&!(b.fire>0)){const k=Math.hypot(b.x+.5-q.x,b.y+.5-q.y);if(k<mm){mm=k;nt=b}}});if(nt){if(!q.ot||q.ot[0]!=nt.x||q.ot[1]!=nt.y){const f=fld(s,nt.x,nt.y);if(f[Math.floor(q.x)+Math.floor(q.y)*N]<26){q.ot=[nt.x,nt.y];q.of=f;q.autoT=1}else{q.ot=null;q.autoT=0;q.hunt=s.t+3}}}else if(q.autoT){q.ot=null;q.autoT=0}}
    const r=march(s,q,dt);q.busy=r==2;q.mvg=r==1}}
  if(q.side=="A"&&s.mode=="defend"){q.st5=(q.st5||0)+dt;if(q.st5>=5){q.st5=0;if(q.px!==undefined&&Math.hypot(q.x-q.px,q.y-q.py)<.4&&!q.busy&&!q.stl)q.stall=(q.stall||0)+1;else q.stall=0;q.px=q.x;q.py=q.y;
   if(q.stall>=3){returnRaidCargo(q);q.gone=1;q.hp=0;say(t("🏃 A raider squad is cut off by the terrain and gives up"))}}}
  if((q.busy||q.mvg)&&Math.random()<.5&&s.dust.length<210)puff(s,q.x+Math.random()-.5,q.y+Math.random()-.5,0xd6b076,.9)});
 s.bl.forEach(b=>{if(b.ladder>0){if(b.bridge&&!(b.bq&&b.bq.hp>0))b.ladder=0;else b.ladder-=dt*(b.bridge?1:D.some(q=>Math.hypot(q.x-b.x-.5,q.y-b.y-.5)<1.6)?3:1);if(b.ladder<=0){b.ladder=0;s.dirty=1;say(t(b.bridge?"🏰 The siege bridge is gone":"🪜 A ladder is thrown down"));b.bridge=0;b.bq=null}}});
 s.bl.forEach(b=>{if(b.oil&&b.hp>0){b.oilCd-=dt;const inZ=q=>{const dx=q.x-b.x-.5,dy=q.y-b.y-.5,out=dx*b.fo[0]+dy*b.fo[1],lat=Math.abs(dx*b.fo[1]-dy*b.fo[0]);return out>-1&&out<2.8&&lat<1.2};
  if(b.pour>0){b.pour-=dt;A.forEach(q=>{if(q.hp>0&&inZ(q)){q.hp-=q.max*.03*(q.t=="ram"||q.t=="siege"?1.3:1)*dt;if(q.t=="ram"||q.t=="siege")q.burn=Math.max(q.burn||0,3.5)}})}
  else if(b.oilCd<=0&&A.some(q=>q.hp>0&&inZ(q))){b.pour=5;b.oilCd=24;s.oilN=(s.oilN||0)+1;say(t("🛢 Boiling oil pours onto the gate approach!"))}}});
 s.bl.forEach(b=>{if(b.fire>0&&b.hp>0){b.fire-=dt;b.hp-=b.max*(b.t=="tent"?.18:b.t=="granary"?.09:b.t=="house"?.1:.07)*dt;
   s.bl.forEach(n=>{if(n===b||n.hp<=0||n.fire>0)return;const f=FLAM(n,s.mode);if(!f)return;const dx=n.x-b.x,dy=n.y-b.y,dd=Math.max(Math.abs(dx),Math.abs(dy));if(dd>2||(dd==2&&!(b.t=="tent"&&n.t=="tent")))return;if(dd==2){const mx=b.x+dx/2,my=b.y+dy/2;if([Math.floor(mx),Math.ceil(mx)].some(X=>[Math.floor(my),Math.ceil(my)].some(Y=>s.fb[X+Y*N])))return}
    const w=dd?(dx*WINDV[0]+dy*WINDV[1])/Math.hypot(dx,dy):0;if(Math.random()<f*(w>0?1.8:.5)*(dd==2?.3:1)*WS*dt){n.fire=n.t=="tent"?12:8;if(n.t!="wall")say(t("🔥 Fire jumps to a {x}!",{x:NM(n).toLowerCase()}))}});
   s.sq.forEach(q=>{if(Math.hypot(q.x-b.x-.5,q.y-b.y-.5)<1.3)q.hp-=q.max*.02*dt})}});
 s.bl.forEach(b=>{if(b.hp<=0&&!b.dead&&b.t!="spikes"&&b.t!="firebreak"){b.dead=1;s.dirty=1;if(s.rec&&b.loot>0)s.recAmt=(s.recAmt||0)+b.loot;if(b.loot>0){say(t(b.t=="pen"?"🐑 The flock scatters in the flames!":"🌾 The grain is lost!"));b.loot=0}b.rs=(Math.random()*1e9)|0;{let m=1e9;s.sq.forEach(q=>{if(q.side=="A"&&q.hp>0){const k=Math.hypot(q.x-b.x-.5,q.y-b.y-.5);if(k<m&&k>.01){m=k;b.ix=(q.x-b.x-.5)/k;b.iz=(q.y-b.y-.5)/k}}})}
 s.bl.forEach(n=>{if(n===b||n.hp<=0||!S[n.t].blk)return;const dd=Math.max(Math.abs(n.x-b.x),Math.abs(n.y-b.y));if(s.mode=="attack"){if(dd<=1){n.hp-=n.max*(b.t=="tower"||b.t=="palace"?.5:.35);if(b.t=="tent"&&n.t=="tent")n.fire=10}else if(dd==2)n.hp-=n.max*.12}else if(dd<=1)n.fire=n.t=="tent"?12:8});
 if(s.mode=="attack")s.sq.forEach(q=>{if(Math.hypot(q.x-b.x-.5,q.y-b.y-.5)<1.6)q.hp-=q.max*(b.t=="tower"?.12:.06)});say(t("✖ {x} destroyed{y}",{x:NM(b),y:s.mode=="attack"?t(" — masonry rains down on its neighbours"):t(" — fire spreads to adjacent structures")}));for(let i=0;i<14;i++)puff(s,b.x+.5+Math.random()-.5,b.y+.5+Math.random()-.5,i%3?0xb59a6a:0x3a3128,1.8,.2+Math.random()*.6)}});
 s.sq.forEach(q=>{if(q.hp<=0&&!q.dead){q.dead=1;if(q.side=="A")s.lostA=(s.lostA||0)+1;else s.lostD=(s.lostD||0)+1;if(q.gone)return;if(q.carry>0){returnRaidCargo(q);say(t("🐑 Loot recovered!"))}say(t("☠ {who}{name} routed",{who:q.side=="A"?t("Raider "):t("Friendly "),name:t(T[q.t].n)}));for(let i=0;i<8;i++)puff(s,q.x+Math.random()-.5,q.y+Math.random()-.5,0xd6b076,1.2,.2)}});
 s.sq=s.sq.filter(q=>q.hp>0);s.arr.forEach(a=>a.l-=dt);s.arr=s.arr.filter(a=>a.l>0);s.dust.forEach(p=>{p.l-=dt;p.z+=dt*.35});s.dust=s.dust.filter(p=>p.l>0);
 const al=s.sq.filter(q=>q.side=="A").length;
 if(s.mode==="defend"&&!s.waves.length&&al&&s.raidSquads>2&&!s.routed&&
    (s.lostA||0)-(s.escaped||0)>=Math.ceil(s.raidSquads*.6)){
   s.routed=true;say(t('The raiders break and flee from the defenders!'));
   for(const q of s.sq)if(q.side==='A'){q.fl=1;q.ot=edgeT(q);q.of=fld(s,q.ot[0],q.ot[1]);}
 }
 if(s.mode=="attack"&&pal&&pal.dead)endBattle("The hall tent lies in ruins.");
 else if(s.mode=="defend"&&!al&&!s.waves.length)endBattle("");
 else if(s.mode=="attack"&&!al&&s.res<70)endBattle("assault-broken");
 else if(s.t>=BATTLE_LIMIT)endBattle("time")}
/* end() supplied by the campaign adapter */
const onB=q=>q.x<1||q.y<1||q.x>N-1||q.y>N-1;
function edgeT(q){let best=null,bd=1e9;for(let i=0;i<N;i++)for(const[a,b]of[[i,0],[i,N-1],[0,i],[N-1,i]]){if(!reachOK(a,b))continue;const d=Math.hypot(a+.5-q.x,b+.5-q.y);if(d<bd){bd=d;best=[a,b]}}return best||[0,q.y|0]}
function waterAI(s,q,dt){if(q.st=="hold")return false;let bt=null,mm=1e9;s.bl.forEach(b=>{if(b.fire>0&&b.hp>0){const k=Math.hypot(b.x+.5-q.x,b.y+.5-q.y);if(k<mm){mm=k;bt=b}}});if(!bt||mm>14)return false;
 if(mm<=2.2){q.fa=Math.atan2(bt.x+.5-q.x,bt.y+.5-q.y);q.wat=1;q.wtx=bt.x+.5;q.wty=bt.y+.5;bt.fire=Math.max(0,bt.fire-dt*nn(q)*.15);bt.hp=Math.min(bt.max,bt.hp+bt.max*.01*dt);if(bt.fire<=0){bt.fire=0;say(t("💧 Water carriers put out the fire at a {x}",{x:NM(bt).toLowerCase()}));puff(s,bt.x+.5,bt.y+.5,0xdde6ea,1.2,.4)}}
 else q.mvg=mv(s,q,bt.x+.5,bt.y+.5,dt,1.8);return true}
function pickEdge(e,u){if(!CUR||!CUR.reach)return u;const tile=v=>e==0?[v,0]:e==1?[0,v]:e==2?[N-1,v]:[v,N-1];for(let d=0;d<N;d++)for(const v of[Math.round(u)+d,Math.round(u)-d]){if(v<1||v>N-2)continue;const[a,b]=tile(v);if(CUR.reach[a+b*N])return v}return u}
function pickSpawn(e,u){for(let k=0;k<4;k++){const ee=(e+k)%4,v=pickEdge(ee,u),[a,b]=ee==0?[v,0]:ee==1?[0,v]:ee==2?[N-1,v]:[v,N-1];if(!CUR||!CUR.reach||CUR.reach[a+b*N])return[ee,v]}return[e,u]}
function returnRaidCargo(q){
  for(const cargo of q.cargo||[]){if(cargo.site.hp>0&&!cargo.site.dead)cargo.site.loot=Math.min(cargo.site.lootMax,cargo.site.loot+cargo.amount);}
  q.cargo=[];q.carry=0;
}
// A badly breached camp can suffer one additional fire incident even when
// no random fire event occurred. This uses a real tent on the battle map;
// normal fire damage, extinguishing, replay and campaign settlement apply.
function raidFireIncident(s,site){
  if(s.mode!=='defend'||s.breachFire||!s.total||s.routed)return;
  const remaining=s.bl.reduce((sum,b)=>sum+(b.dead?0:b.loot||0),0);
  if(remaining>s.total*.4)return;
  if(s.bl.some(b=>b.t==='tent'&&(b.dead||b.fire>0||b.hp<b.max*.99)))return;
  const tents=s.bl.filter(b=>b.t==='tent'&&b.hp>0&&!b.dead)
    .sort((a,b)=>Math.hypot(a.x-site.x,a.y-site.y)-Math.hypot(b.x-site.x,b.y-site.y));
  if(!tents.length)return;
  s.breachFire=true;
  tents[0].fire=12;
  say(t('{name} is set alight!',{name:NM(tents[0])}));
}
function lootAI(s,q,dt){
 const flee=()=>{q.fl=1;q.ot=edgeT(q);q.of=fld(s,q.ot[0],q.ot[1])};
 if(q.carry>=q.cap&&!q.fl){flee();say(t("🐑 {name} flee with loot!",{name:t(T[q.t].n)}))}
 if(q.fl){if(onB(q)){if(q.carry>0){s.stolen+=q.carry;s.escapedLoot||={granary:0,pen:0};for(const cargo of q.cargo||[])s.escapedLoot[cargo.site.t]=(s.escapedLoot[cargo.site.t]||0)+cargo.amount;say(t("💰 {n} loot carried off the map",{n:Math.round(q.carry)}))}s.escaped=(s.escaped||0)+1;q.gone=1;q.hp=0;return}const r=march(s,q,dt);q.busy=r==2;q.mvg=r==1;return}
 if(q.role=="arson"){let tg=q.at;if(!tg||tg.hp<=0||tg.fire>0){tg=q.at=null;let m=1e9;s.bl.forEach(b=>{if(b.hp>0&&!(b.fire>0)&&(b.t=="tent"||b.t=="granary"||b.t=="pen")){const k=Math.hypot(b.x+.5-q.x,b.y+.5-q.y);if(k<m){m=k;tg=q.at=b}}});if(tg){q.ot=[tg.x,tg.y];q.of=fld(s,tg.x,tg.y);if(!q.ann){q.ann=1;say(t("🔥 Arsonists are heading for a {x}!",{x:NM(tg).toLowerCase()}))}}else q.role=null}
  if(tg){if(Math.hypot(tg.x+.5-q.x,tg.y+.5-q.y)<1.5){q.tm=(q.tm||0)+dt;q.busy=1;q.fa=Math.atan2(tg.x+.5-q.x,tg.y+.5-q.y);if(q.tm>1.2){tg.fire=tg.t=="tent"?12:9;q.tm=0;q.at=null;say(t('{name} is set alight!',{name:NM(tg)}));q.torched=(q.torched||0)+1;if(q.torched>=3)q.role=null}}else{const r=march(s,q,dt);q.busy=r==2;q.mvg=r==1}return}}
 if(q.role=="decoy"){let tg=q.dt;if(!tg||tg.hp<=0){tg=q.dt=null;let m=1e9;s.bl.forEach(b=>{if(b.hp>0&&b.t=="tower"){const k=Math.hypot(b.x+.5-q.x,b.y+.5-q.y);if(k<m){m=k;tg=q.dt=b}}});if(tg){q.ot=[tg.x,tg.y];q.of=fld(s,tg.x,tg.y);say(t("⚠ A decoy squad is assaulting a watchtower!"))}else q.role=null}if(tg){const r=march(s,q,dt);q.busy=r==2;q.mvg=r==1;return}}
 let st=q.site;if(!st||st.loot<=.5){let m=1e9;st=q.site=null;s.bl.forEach(b=>{if(b.loot>.5&&!b.dead){const k=Math.hypot(b.x+.5-q.x,b.y+.5-q.y);if(k<m){m=k;st=q.site=b}}});if(st){q.ot=[st.x,st.y];q.of=fld(s,st.x,st.y)}}
 if(!st){flee();return}
 if(Math.hypot(st.x+.5-q.x,st.y+.5-q.y)<1.1){const t=Math.min(st.loot,nn(q)*.35*dt,q.cap-q.carry);st.loot-=t;q.carry+=t;const cargo=(q.cargo||=[]).find(c=>c.site===st);if(cargo)cargo.amount+=t;else q.cargo.push({site:st,amount:t});q.stl=1;if(t>0)raidFireIncident(s,st)}
 else{const r=march(s,q,dt);q.busy=r==2;q.mvg=r==1}}
function runRaid(){const bl=G.mine.map(b=>({...b,hp:b.dead?0:b.max,cd:0,loot:b.lootMax})),tw=bl.filter(b=>b.t=="tower"&&!b.dead),ring=[];
 for(let i=0;i<N;i++)for(let j=0;j<N;j++)if((i==0||j==0||i==N-1||j==N-1)&&reachOK(i,j))ring.push([i,j]);
 const th=([x,y])=>tw.reduce((s,b)=>{const k=Math.hypot(b.x-x,b.y-y),r=WRat(b.lv,b.x,b.y);return s+(k<=r?20:k<=r+3?8:0)},0);ring.sort((a,b)=>th(a)-th(b)||Math.random()-.5);
 const best=ring[0],e0=edgeI(best),seqs=[["sword","spear","sword","archer","spear","archer"],["sword","archer","spear","sword","sword","archer","spear","sword","archer","sword","spear"],["sword","spear","archer","sword","sword","archer","spear","sword","archer","sword","spear","archer","sword","sword","spear","archer"]],sq=seqs[G.lv].slice(),w=[];for(let i=0;i<Math.min(4,Math.floor((G.day-1)/2));i++)sq.push(["sword","archer","spear","sword"][i]);
 for(let k=0;k*3<sq.length;k++)w.push({t:k*16,e:k?[e0,(e0+2)%4,(e0+1)%4,(e0+3)%4][k%4]:e0,p:k?6+(k*7)%16:(e0==0||e0==3?best[0]:best[1]),u:sq.slice(k*3,k*3+3)});
 newSim(bl,[],"defend",Math.max(120,(opts&&opts.reserve)||0));const s=G.sim;s.waves=w;s.wt=w.length;s.weak=EDGE[e0];s.storm=opts&&opts.storm!=null?!!opts.storm:(G.lv>=1&&Math.random()<.4);if(s.storm)say(t("🌪 A sandstorm is blowing — tower warning range cut by 40%!"));G.tool="spear";say(t("Raiders are coming for your flocks and grain. Sentry posts and towers can spot them early."))}
let fieldRevision = 0;
const fieldKey = () => "field" + (seed & 1023) + "-" + fieldRevision;
function setCity(i, fortified = i === 3){newWind();G.city=i;useTerrain(G.sample ? fieldKey() : "city" + (fortified ? 3 : i));newSim(fortified?genStone():gen(i),GAR[i].map(([t,a,b])=>mkq("D",t,C+a+.5,C+b+.5,(opts&&opts.menPerSquad)||SQ)),"attack",(G.ABUD=[600,600,600,1300][i]));G.sim.go=false;G.tool="sword";say(t("Scouted {name}. Deploy from the glowing border.",{name:t(NAMES[i])}))}
/* ---------- three.js scene (Desert Outpost style) ---------- */
const hash=(x,z)=>(((x*73856093)^(z*19349663)^(seed*83492791))>>>0)%1000/1000,sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},W=i=>i-N/2+.5,Wc=v=>v-N/2;
const R=new THREE.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;
// Preserve texture and relief under bright desert sunlight instead of clipping sand highlights.
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.83;
document.getElementById("sgStage").appendChild(R.domElement);
const SC=new THREE.Scene();SC.background=new THREE.Color(0xb49a70);SC.fog=new THREE.FogExp2(0xb49a70,.012);const CAM=new THREE.OrthographicCamera();let yaw=PI/4,yawT=PI/4,zoom=.8;const tgt={x:0,z:0};
function proj(){const st=document.getElementById("sgStage"),sw=st.clientWidth||innerWidth,sh=st.clientHeight||innerHeight;R.setSize(sw,sh);const a=sw/sh,v=Math.max(12.5,N*.45,N*.75/a)/zoom;Object.assign(CAM,{left:-v*a,right:v*a,top:v,bottom:-v,near:.1,far:Math.max(140,N*4)});CAM.updateProjectionMatrix()}
let shake=0,slow=1,slowT=0,gt=0,focus=null,userMoved=0;
function focusOn(x,z,d=2.6){if(G.cine&&!userMoved)focus={x,z,until:clk.elapsedTime+d}}
function cam(){yaw+=(yawT-yaw)*.14;if(focus&&clk.elapsedTime<focus.until&&!userMoved){tgt.x+=(focus.x-tgt.x)*.05;tgt.z+=(focus.z-tgt.z)*.05}
 const d=Math.max(44,N*1.6),el=.6155,sx=(Math.random()-.5)*shake,sz=(Math.random()-.5)*shake;shake*=.88;CAM.position.set(tgt.x+sx+Math.cos(yaw)*Math.cos(el)*d,Math.sin(el)*d,tgt.z+sz+Math.sin(yaw)*Math.cos(el)*d);CAM.lookAt(tgt.x+sx,0,tgt.z+sz)}
const hemiL=new THREE.HemisphereLight(0xfff1dc,0x957757,.67);SC.add(hemiL);const sun=new THREE.DirectionalLight(0xffe9c9,.88);sun.position.set(18,16,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:90});SC.add(sun);SC.add(sun.target);const moonL=new THREE.DirectionalLight(0xadc6ff,0);moonL.position.set(-14,20,-10);SC.add(moonL);
// A gentle cool bounce keeps shaded models readable without flattening the night palette.
const moonFill=new THREE.DirectionalLight(0x9eb7e7,0);moonFill.position.set(19,10,14);SC.add(moonFill);
/* Time of day: the same Desert Outpost sky keyframes the camp scene uses,
   anchored to the game clock hour the battle opened at (opts.hour), so the
   fight starts under the same light the player just left. */
const TOD=[[5,0xf4c49a,0xffd9b8,0x8a6a50,0xffb070,.5,.5],[6.5,0xf3dcae,0xfff0d6,0xb08a5a,0xffe2b0,.9,.75],[12.5,0xecd9a8,0xfff0d6,0xb08a5a,0xffe0a8,.82,.55],[17,0xf0d7a4,0xfff0d6,0xb08a5a,0xffd9a0,.9,.75],[18.75,0xe8a070,0xffb890,0x6a5060,0xff9a55,.6,.5],[20.5,0x1a2342,0x3a4a7a,0x1a1a2a,0x8fa8ff,0,.3],[28.5,0x1a2342,0x3a4a7a,0x1a1a2a,0x8fa8ff,0,.3],[29.4,0x5a4a70,0x7a6a98,0x2a2030,0xffb070,0,.38],[29.99,0xf4c49a,0xffd9b8,0x8a6a50,0xffb070,.5,.5]];
let todSun=.95;const _t1=new THREE.Color(),_t2=new THREE.Color();
function applyTod(){
  const h0=Number.isFinite(opts?.hour)?opts.hour:12.5,h=h0<5?h0+24:h0;
  let i=0;while(i<TOD.length-2&&h>=TOD[i+1][0])i++;
  const a=TOD[i],b=TOD[i+1],u=Math.max(0,Math.min(1,(h-a[0])/Math.max(.001,b[0]-a[0])));
  const mix=k=>_t1.set(a[k]).lerp(_t2.set(b[k]),u);
  SC.background.copy(mix(1));
  hemiL.color.copy(mix(2));hemiL.groundColor.copy(mix(3));hemiL.intensity=a[6]+(b[6]-a[6])*u;
  sun.color.copy(mix(4));
  const vis=Math.max(0,Math.min(1,(h-5.5)/1.5))*Math.max(0,Math.min(1,(19.5-h)/1.5));
  todSun=(a[5]+(b[5]-a[5])*u)*Math.max(0,vis);
  const ang=Math.max(0,Math.min(1,(h-5.5)/14))*PI;
  sun.position.set(tgt.x+Math.cos(ang)*22,4+Math.sin(ang)*15,tgt.z+9);
  sun.target.position.set(tgt.x,0,tgt.z);sun.target.updateMatrixWorld();
  const night=Math.max(0,Math.min(1,(h-18.5)/2,(30-h)/1.5));
  // Blend after twilight keyframes; the day scene retains its original lighting.
  hemiL.color.lerp(_t1.set(0x8fa9df),night);hemiL.groundColor.lerp(_t2.set(0x58566f),night);
  hemiL.intensity+=(.54-hemiL.intensity)*night;
  moonL.intensity=.65*night;moonFill.intensity=.18*night;
  fogS.color.copy(mix(1));
}
const mats={},M=c=>mats[c]||(mats[c]=new THREE.MeshStandardMaterial({color:c,roughness:.9,flatShading:true}));
const gB=new THREE.BoxGeometry(1,1,1),gP=new THREE.ConeGeometry(.8,.75,4),gC=new THREE.CylinderGeometry(1,1,1,8),gS=new THREE.SphereGeometry(1,10,6),gCone=new THREE.ConeGeometry(1,1,12),WOOD=0x6a4628;
const TG=new THREE.Group();SC.add(TG);
const hx=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255],SAND=[0xe6c98f,0xe0c086,0xdcb97c,0xe9cf98,0xd8b678].map(hx),PACK=hx(0xc9a572);
const bm=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false});
const hovM=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-PI/2),bm(0xffffff,.4));hovM.position.y=.05;SC.add(hovM);
const rngF=[],rngL=[];for(let i=0;i<34;i++){const f=new THREE.Mesh(new THREE.CircleGeometry(1,48).rotateX(-PI/2),bm(0xffc23a,.16)),l=new THREE.Mesh(new THREE.RingGeometry(.975,1,64).rotateX(-PI/2),bm(0xffc23a,.9));f.position.y=l.position.y=.06;f.visible=l.visible=false;SC.add(f,l);rngF.push(f);rngL.push(l)}
/* Deployment overlay uses a dark framed gold tile and a high-contrast
   placement glyph, independent of sand lighting/fog. Its footprint is the
   same tile the game validates, not an approximate world-space decal. */
function deploymentTileTexture(fill,edge,mark,blocked=false){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.fillStyle=fill;g.fillRect(0,0,128,128);
  g.strokeStyle='#3e2b19';g.lineWidth=9;g.strokeRect(5,5,118,118);
  g.strokeStyle=edge;g.lineWidth=4;g.strokeRect(11,11,106,106);
  g.strokeStyle=mark;g.lineWidth=6;g.lineCap='round';g.beginPath();
  if(blocked){g.moveTo(46,46);g.lineTo(82,82);g.moveTo(82,46);g.lineTo(46,82);}else{g.moveTo(64,43);g.lineTo(64,85);g.moveTo(43,64);g.lineTo(85,64);}g.stroke();
  return new THREE.CanvasTexture(c);
}
const deploymentGold=deploymentTileTexture('#a97631','#ffe1a0','#fff0cb');
const deploymentValid=deploymentTileTexture('#447b4f','#dbffbd','#ffffff');
const deploymentInvalid=deploymentTileTexture('#9c4438','#ffb6a1','#ffe1d8',true);
const deploymentMaterial=tex=>new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:.9,depthWrite:false,toneMapped:false,fog:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
const zone = new THREE.Group(), zm=deploymentMaterial(deploymentGold);
const entryDepth = 3;
const attackEntry = (x,y) => Math.min(x,y,N-1-x,N-1-y) < entryDepth;
const entryGeometry = new THREE.PlaneGeometry(.92,.92,6,6).rotateX(-PI/2);
function rebuildDeploymentZone(cfg={}){
  for(const tile of [...zone.children]){zone.remove(tile);tile.geometry.dispose();}
  const mirror=!!cfg.mirrorCamp,site=cfg.surveySite||cfg.site||{x:0,y:0};
  const posts=mirror?(cfg.layout||[]).filter(b=>b.t==='tower'||b.t==='sentry').map(b=>[Math.round(b.x)-Math.round(site.x)+C,Math.round(b.y)-Math.round(site.y)+C]):[];
  for(let x=0;x<N;x++)for(let y=0;y<N;y++){
    const eligible=mirror?Math.hypot(x-CX,y-CY)<=6||posts.some(([a,b])=>Math.hypot(x-a,y-b)<=4):attackEntry(x,y)||Math.hypot(x-C,y-C)<=13;
    if(!eligible)continue;
    const tile=new THREE.Mesh(entryGeometry.clone(),zm);
    tile.userData={x,y};tile.renderOrder=4;
    tile.position.set(W(x),0,W(y));zone.add(tile);
  }
}
rebuildDeploymentZone();
SC.add(zone);
const deployHover=new THREE.Mesh(entryGeometry.clone(),deploymentMaterial(deploymentValid));
deployHover.visible=false;deployHover.renderOrder=6;SC.add(deployHover);
const selM=new THREE.Mesh(new THREE.RingGeometry(.58,.68,28).rotateX(-PI/2),bm(0xffe14a,.95));selM.position.y=.07;SC.add(selM);
/* model helpers (bottom-aligned boxes) */
function B(g,w,h,d,c,x,y0,z,ry=0,rx=0,rz=0,m){const o=new THREE.Mesh(gB,m||M(c));o.scale.set(w,h,d);o.position.set(x,y0+h/2,z);o.rotation.order='YXZ';o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;g.add(o);return o}
function Q(g,geo,w,h,d,c,x,y,z,ry=0,m){const o=new THREE.Mesh(geo,m||M(c));o.scale.set(w,h,d);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=o.receiveShadow=true;g.add(o);return o}
const glowM=c=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.9}),FIRE=glowM(0xff7a1a),LAMP=glowM(0xffc060);
const sprTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const scTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,4,64,64,62);gr.addColorStop(0,'rgba(12,8,5,.85)');gr.addColorStop(.55,'rgba(25,16,10,.5)');gr.addColorStop(1,'rgba(30,20,12,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);for(let i=0;i<26;i++){const a=Math.random()*6.28,d=20+Math.random()*34,r=3+Math.random()*9;g.fillStyle='rgba(10,6,4,'+(.15+Math.random()*.25)+')';g.beginPath();g.arc(64+Math.cos(a)*d,64+Math.sin(a)*d,r,0,7);g.fill()}return new THREE.CanvasTexture(c)})();
const scM=new THREE.MeshBasicMaterial({map:scTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
function scorch(g,b){const k=b.t=="tent"?[0,1.4,1.9,2.6][b.lv]:({palace:3.4,tower:2.6,granary:2.2,wall:1.9,gate:2,house:1.8}[b.t]||2),m=new THREE.Mesh(new THREE.PlaneGeometry(k,k).rotateX(-PI/2),scM);m.position.y=.03;m.rotation.y=hash(b.x,b.y)*6;g.add(m)}
function dmgFx(g,H0,w,st,sd){for(let i=0;i<st+1&&st;i++){const f=Math.floor(hash(sd+i,7)*4),[a,b]=D4[f],y=.1+hash(sd+i,11)*Math.max(.05,H0-.3),o=w/2+.012,j=(hash(sd+i,13)-.5)*w*.6;B(g,a?.02:.05,Math.min(.3,H0*.8),b?.02:.05,0x2a2018,a*o+(a?0:j),y,b*o+(b?0:j),0,a?.5:0,a?0:.5)}
 if(st>=2)for(let i=0;i<4;i++){const an=hash(sd+i,17)*PI*2,r=w/2+.1+hash(sd+i,19)*.12;B(g,.12,.07,.1,0x9a8a78,Math.cos(an)*r,0,Math.sin(an)*r,an)}
 if(st>=3){Q(g,gP,.2,.34,.2,0,0,H0+.12,0,PI/4,FIRE);B(g,.22,.2,.22,0x241a12,-.15,H0-.15,.1)}}
/* ---- Wave Function Collapse ruins: tiles + adjacency, collapse wave starts at the impact side ---- */
const LV=[0,0,1,2,2,2,1,1,3,3,2,3,2,0],NT=14,DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
const wOK=(a,b,dx,dz)=>{if(Math.abs(LV[a]-LV[b])>1)return false;const sx=t=>t==4||t==5,hv=t=>t==8||t==9||t==11,cont=(t,x)=>t==x||t==3||t==2;
 for(const[p,q,ddx,ddz]of[[a,b,dx,dz],[b,a,-dx,-dz]]){if(p==4&&ddx&&!cont(q,4))return false;if(p==5&&ddz&&!cont(q,5))return false;if(p==6&&ddx&&(sx(q)||hv(q)))return false;if(p==7&&ddz&&(sx(q)||hv(q)))return false}return true};
const COMP=Array.from({length:NT},(_,a)=>DIRS.map(([dx,dz])=>{let m=0;for(let b=0;b<NT;b++)if(wOK(a,b,dx,dz))m|=1<<b;return m}));
/* tiles: 0 ash, 1 pebbles, 2 low rubble, 3 rubble pile, 4/5 wall stub x/z, 6/7 beam x/z, 8 broken column, 9 arch fragment, 10 dome shell, 11 tall wall slab, 12 broken pole, 13 cloth scraps */
const WT={palaceE:[.4,.4,.8,1.2,1,1,.3,.3,.9,2.6,1.8,1.6,0,0],towerE:[.5,.5,.9,1.2,.5,.5,.4,.4,.8,1.6,.2,2.4,0,0],wallE:[.4,.6,1.2,1,1.2,1.2,.1,.1,0,.9,0,3.5,0,0],granaryE:[.7,.7,1.1,1.1,.6,.6,.7,.7,.1,.6,1.6,.6,0,0],penE:[1,1,1.2,.6,.2,.2,1.6,1.6,0,0,0,0,.4,0],
 palaceD:[1.2,.8,.6,.2,0,0,.8,.8,0,0,0,0,1.2,1.6],tentD:[1.2,.6,.4,0,0,0,.6,.6,0,0,0,0,1.4,1.8],towerD:[1.2,.6,.5,.2,0,0,1.6,1.6,0,0,0,0,1.2,.3],wallD:[.8,.8,.5,0,0,0,1.4,1.4,0,0,0,0,1.8,.2],granaryD:[.8,1,1,.2,0,0,1,1,0,0,0,0,.6,1.2]};WT.penD=WT.penE;WT.wallS=WT.wallE;WT.towerS=WT.towerE;WT.palaceS=WT.palaceE;WT.gateE=[.4,.4,.8,.8,.5,.5,1.2,1.2,.4,1.6,0,.8,0,0];WT.houseE=[.6,.7,1.2,1.2,1,1,.9,.9,.1,.2,.2,.3,0,0];WT.tentE=WT.tentD;
const PAL={wallE:{m:[0xc9a46c,0xbfa066,0xa89060,0x9d8c75]},towerE:{m:[0xc9a46c,0xb8996a,0x9d8c75,0x8a7a65]},palaceE:{m:[0xe3c16f,0xd9b25a,0xc9a46c,0xe3d7bb],dm:[0x2f7f78,0x3b9189]},granaryE:{m:[0xd9b97a,0xa9894f,0xb89a62,0xc9b48a],dm:[0xa9894f,0xb89a62]},penE:{m:[0x6a4628],w:[0x6a4628,0x8a6a40,0x7a5a38]},
 tentD:{m:[0x9a8460],w:[0x6a4628,0x7a5a38],c:[0xe8dcc0,0xc79a52,0xa4502f,0xd9c9a0]},palaceD:{m:[0x9a8460],w:[0x6a4628,0x4a3220],c:[0xb8472f,0xe8dcc0,0xc79a52]},towerD:{m:[0x8a6a40],w:[0x6a4628,0x7a5a38,0x4a3220],c:[0x2a8f86,0xe8dcc0]},wallD:{m:[0x8a6a40],w:[0x6a4628,0x7a5a38,0x8a6a40],c:[0xb8472f]},granaryD:{m:[0xb08a4a],w:[0x6a4628,0x8a6a40],c:[0xc9b48a,0xe8dcc0,0xe8c04a]},penD:{m:[0x6a4628],w:[0x6a4628,0x8a6a40,0x7a5a38]}};PAL.wallS={m:[0xd8cdb4,0xc9bd9f,0xb9ad94,0x9d9482]};PAL.towerS=PAL.wallS;PAL.palaceS={m:[0xd4c6a6,0xe0d3b2,0xc9bd9f,0xe3c16f],dm:[0xb8472f,0xa4502f]};PAL.gateE={m:[0xd8cdb4,0xb9ad94],w:[0x6a4628,0x4a3220,0x2a2018]};PAL.houseE={m:[0xd9b97a,0xc9a46c,0xb89a62],w:[0x6a4628,0x4a3220]};PAL.tentE={m:[0x6a5a48],w:[0x4a3220,0x241a12],c:[0x8a2a22,0x4a3a30,0xb8472f,0x2f2a26]};
function wfc(G,key,rnd,ix,iz){const Wt=WT[key]||WT.wallE,n=G*G,ic=(ix*.5+.5)*(G-1),jc=(iz*.5+.5)*(G-1),nSeed=key=="palaceE"||key=="palaceS"?3:key=="towerE"||key=="towerS"?2:key=="granaryE"?1:0;
 for(let at=0;at<12;at++){const dom=new Array(n),col=new Array(n).fill(-1),ord=[];let fail=false;
  const prop=bi=>{const stk=[bi];while(stk.length){const c=stk.pop(),cx=c%G,cz=c/G|0;for(let d=0;d<4;d++){const nx=cx+DIRS[d][0],nz=cz+DIRS[d][1];if(nx<0||nz<0||nx>=G||nz>=G)continue;const j=nx+nz*G;let al=0;for(let t=0;t<NT;t++)if(dom[c]>>t&1)al|=COMP[t][d];const nm=dom[j]&al;if(nm!=dom[j]){if(!nm)return false;dom[j]=nm;stk.push(j)}}}return true};
  for(let i=0;i<n;i++){const r=Math.hypot(i%G-(G-1)/2,(i/G|0)-(G-1)/2)/((G-1)/2*1.2);let m=0;for(let t=0;t<NT;t++){if(Wt[t]<=0)continue;const ex=t==11&&key.startsWith("wall");if(!ex&&r>.85&&LV[t]>1)continue;if(!ex&&r>.8&&LV[t]>2)continue;m|=1<<t}dom[i]=m||4}
  /* keystones: seed the standing remains (columns, arches, domes) near the core, then let WFC fill in around them */
  for(let k=0;k<nSeed&&!fail;k++){const cand=[];for(let i=0;i<n;i++)if(col[i]<0&&Math.hypot(i%G-(G-1)/2,(i/G|0)-(G-1)/2)<=(G-1)*.3)cand.push(i);if(!cand.length)break;
   const ci=cand[Math.floor(rnd()*cand.length)],opts=key=="granaryE"?[10,10,9]:[8,9,11,9],tt=opts[Math.floor(rnd()*opts.length)];if(!(dom[ci]>>tt&1))continue;col[ci]=tt;dom[ci]=1<<tt;ord.push(ci);if(!prop(ci))fail=true}
  for(let st=ord.length;st<n&&!fail;st++){let bi=-1,bk=1e9;
   for(let i=0;i<n;i++){if(col[i]>=0)continue;let c=0,m=dom[i];while(m){c+=m&1;m>>=1}const k=(c-1)*.5+Math.hypot(i%G-ic,(i/G|0)-jc)*.6+rnd()*.4;if(k<bk){bk=k;bi=i}}
   if(bi<0)break;let tot=0,last=0;for(let t=0;t<NT;t++)if(dom[bi]>>t&1){tot+=Wt[t]||.01;last=t}let r=rnd()*tot,pick=last;for(let t=0;t<NT;t++)if(dom[bi]>>t&1){r-=Wt[t]||.01;if(r<=0){pick=t;break}}
   col[bi]=pick;dom[bi]=1<<pick;ord.push(bi);if(!prop(bi))fail=true}
  if(!fail&&col.every(c=>c>=0))return{tiles:col,order:ord}}
 return{tiles:Array(n).fill(2),order:[...Array(n).keys()].sort((a,b)=>Math.hypot(a%G-ic,(a/G|0)-jc)-Math.hypot(b%G-ic,(b/G|0)-jc))}}
const RCH=new Map();
function ruinData(b,st){st=st||"D";const key=b.t+st+(b.stone?"S":"")+b.lv+":"+(b.rs||0)+":"+b.x+","+b.y;let r=RCH.get(key);if(r)return r;
 const G=b.t=="palace"?8:6,fp=b.t=="tent"?[.9,.65,.9,1.25][b.lv]:({palace:1.1,tower:.95,wall:.9,granary:.85,pen:.9}[b.t]||.9),cs=fp/G,k0=b.t+(b.stone?"S":st),P=PAL[k0]||PAL[b.t+"E"]||PAL.wallE,rnd=rng((b.rs||(b.x*977+b.y*131))+b.t.length*7+1),
  ix=b.ix!==undefined?b.ix:Math.cos(hash(b.x,b.y)*6.28),iz=b.iz!==undefined?b.iz:Math.sin(hash(b.x,b.y)*6.28),w=wfc(G,k0,rnd,ix,iz),rank=[];w.order.forEach((c,i)=>rank[c]=i/(G*G));
 let bl=[];
 for(let i=0;i<G*G;i++){const t=w.tiles[i],cx=((i%G+.5)/G-.5)*fp,cz=(((i/G|0)+.5)/G-.5)*fp,burn=.55-.35*Math.hypot(i%G-(G-1)/2,(i/G|0)-(G-1)/2)/(G/2),o=[];
  const pk=a=>a[Math.floor(rnd()*a.length)],pc=()=>{const c=pk(P.m);return rnd()<burn?shade(c,.5):c},wc=()=>{const c=pk(P.w||[0x241a12]);return rnd()<burn+.25?shade(c,.5):c},cc=()=>{const c=pk(P.c||P.m);return rnd()<burn?shade(c,.45):c},dc=()=>pk(P.dm||P.m),
   rb=(x,y,z,sx,sy,sz,c,ry)=>o.push({x,y:y+sy/2,z,sx,sy,sz,rx:(rnd()-.5)*.5,ry:ry===undefined?rnd()*3.14:ry,rz:(rnd()-.5)*.5,c}),
   pile=(k,hm)=>{for(let j=0;j<k;j++){const s=.04+rnd()*.07,up=j>k/2?.05+rnd()*hm*.5:0;rb(cx+(rnd()-.5)*cs*.9,up,cz+(rnd()-.5)*cs*.9,s*1.3,s,s*1.1,pc())}};
  if(t==1){for(let j=0;j<1+(rnd()*2|0);j++){const s=.025+rnd()*.02;rb(cx+(rnd()-.5)*cs,0,cz+(rnd()-.5)*cs,s,s,s,pc())}}
  else if(t==2)pile(3,.08);else if(t==3)pile(6,.2);
  else if(t==4){rb(cx,0,cz,cs*1.9,.14+rnd()*.16,.09,pc(),(rnd()-.5)*.2);pile(2,.05)}
  else if(t==5){rb(cx,0,cz,.09,.14+rnd()*.16,cs*1.9,pc(),(rnd()-.5)*.2);pile(2,.05)}
  else if(t==6||t==7){o.push({x:cx,y:.05,z:cz,sx:t==6?cs*1.8:.04,sy:.035,sz:t==6?.04:cs*1.8,rx:0,ry:(rnd()-.5)*.3,rz:(rnd()-.5)*.2,c:wc()});pile(1,.04)}
  else if(t==8){rb(cx,0,cz,.14,.1,.14,pc());const sy=.24+rnd()*.25;o.push({x:cx,y:.1+sy/2,z:cz,sx:.085,sy,sz:.085,rx:(rnd()-.5)*.25,ry:rnd()*3,rz:(rnd()-.5)*.25,c:pc()})}
  else if(t==9){const hp=.26+rnd()*.14;rb(cx-.1,0,cz,.09,hp,.1,pc(),0);rb(cx+.1,0,cz,.09,hp*.8,.1,pc(),0);o.push({x:cx+.03,y:hp+.035,z:cz,sx:.26,sy:.07,sz:.1,rx:0,ry:(rnd()-.5)*.2,rz:(rnd()-.5)*.5,c:pc()})}
  else if(t==10){for(let j=0;j<3;j++)o.push({x:cx+(j-1)*.07,y:.05+(1-Math.abs(j-1))*.06,z:cz,sx:.1,sy:.025,sz:.12,rx:0,ry:rnd()*.4,rz:(j-1)*.6,c:dc()});pile(1,.04)}
  else if(t==11){const al=rnd()<.5,hh=.42+rnd()*.24;rb(cx,0,cz,al?.24:.07,hh,al?.07:.24,pc(),0);rb(cx+(rnd()-.5)*.05,hh,cz,al?.13:.06,.1+rnd()*.06,al?.06:.13,pc(),0);pile(2,.06)}
  else if(t==12){const hh=.2+rnd()*.25;o.push({x:cx,y:hh/2,z:cz,sx:.03,sy:hh,sz:.03,rx:(rnd()-.5)*.5,ry:rnd()*3,rz:(rnd()-.5)*.5,c:wc()});o.push({x:cx+.05,y:.02,z:cz+.04,sx:.03,sy:.03,sz:.2,rx:0,ry:rnd()*3,rz:0,c:wc()})}
  else if(t==13){for(let j=0;j<2;j++)o.push({x:cx+(rnd()-.5)*.04,y:.01+j*.014,z:cz+(rnd()-.5)*.04,sx:cs*.9,sy:.012,sz:cs*.7,rx:0,ry:rnd()*3.14,rz:0,c:cc()})}
  o.forEach(k=>{k.d=rank[i];bl.push(k)})}
 if(bl.length>118){bl.sort((a,b)=>b.sx*b.sy*b.sz-a.sx*a.sy*a.sz);bl=bl.slice(0,118)}
 r={blocks:bl,tiles:w.tiles,G};RCH.set(key,r);return r}
const ruinMat=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95}),mv3=new THREE.Vector3(),mnm=new THREE.Matrix3(),mcc=new THREE.Color();
function mergeBlocks(bl){const pos=[],nor=[],col=[],idx=[],bp=gB.attributes.position,bn=gB.attributes.normal,bi=gB.index;let off=0;
 bl.forEach(k=>{dum.position.set(k.x,k.y,k.z);dum.rotation.set(k.rx,k.ry,k.rz);dum.scale.set(k.sx,k.sy,k.sz);dum.updateMatrix();mnm.getNormalMatrix(dum.matrix);mcc.setHex(k.c);
  for(let i=0;i<bp.count;i++){mv3.fromBufferAttribute(bp,i).applyMatrix4(dum.matrix);pos.push(mv3.x,mv3.y,mv3.z);mv3.fromBufferAttribute(bn,i).applyMatrix3(mnm).normalize();nor.push(mv3.x,mv3.y,mv3.z);col.push(mcc.r,mcc.g,mcc.b)}
  for(let i=0;i<bi.count;i++)idx.push(bi.getX(i)+off);off+=bp.count});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);return g}
function ruin(g,b,own){const m=new THREE.Mesh(mergeBlocks(ruinData(b,own=="E"?"E":"D").blocks),ruinMat);m.castShadow=m.receiveShadow=true;g.add(m);scorch(g,b)}
const CBP=[];for(let i=0;i<380;i++){const m=new THREE.Mesh(gB,M(0xc9a46c));m.visible=false;m.castShadow=true;SC.add(m);CBP.push(m)}
function startBlocks(b,g,dur){const rd=ruinData(b,G.mode=="attack"?"E":"D"),hb=b.t=="tower"?b.lv*TL+.3:b.t=="palace"?.9:.55,out=[];
 for(const k of rd.blocks){const m=CBP.find(x=>!x.userData.u);if(!m)break;m.userData.u=1;m.material=M(k.c);m.scale.set(k.sx,k.sy,k.sz);m.visible=false;
  const y0=k.y+.12+Math.random()*hb;out.push({m,b:k,dl:k.d*dur*.62+Math.random()*.08,ft:Math.sqrt(2*Math.max(.05,y0-k.y)/9)+.08,y0,lx:rr()*.35,lz:rr()*.35,r0:rr()*3,r1:rr()*3,r2:rr()*3,ld:0})}
 return out}
function campMdl(g,b,K,st,hs,own){const WD=0x6a4628,WL=0x8a6a40,t=b.t,fc=own=="E"?0xb8472f:0x2a8f86,bc=fc;g.userData.fp=Math.random()*6;g.userData.lans=[];
 const lamp=(x,z)=>{B(g,.02,.5,.02,WD,x,0,z);B(g,.16,.02,.02,WD,x+.07,.5,z);const lm=new THREE.Mesh(gB,LAMP);lm.scale.set(.07,.1,.07);lm.position.set(x+.14,.4,z);g.add(lm);
  const ls=new THREE.Sprite(new THREE.SpriteMaterial({map:sprTex,color:0xffc060,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.75}));ls.position.set(x+.14,.42,z);ls.scale.setScalar(.35);ls.userData.p=Math.random()*6;g.add(ls);g.userData.lans.push(ls)},
  banner=(x,z)=>{B(g,.025,1.05,.025,WD,x,0,z);const bf=new THREE.Group();bf.position.set(x,1.0,z);g.add(bf);B(bf,.36,.22,.02,bc,.18,-.22,0);B(bf,.36,.05,.025,0xe8c04a,.18,-.12,0);B(bf,.1,.1,.02,0xf5e9c8,.08,-.18,0);g.userData.fl=bf};
 if(t=="tent"||t=="palace"){const big=t=="palace",lv=big?0:b.lv,k=big?1.25:[0,.72,1,1.3][lv],pal=own=="E"?[0x8a2a22,0x4a3a30,0xb8472f,0x2f2a26]:[0xe8dcc0,0xc79a52,0xa4502f,0xd9c9a0],cc=big?0xb8472f:pal[Math.floor(hs*4)%4],gg=new THREE.Group();g.add(gg);gg.rotation.z=st>1?.12:0;
  if(lv==3){gg.rotation.y=hs<.5?0:PI/2;for(const sg of[-1,1])B(gg,1.08,.025,.66,cc,0,.25-.0125,sg*.2,0,sg*.896,0);B(gg,1.12,.04,.04,WD,0,.49,0);
   for(const e of[-1,1]){B(gg,.03,.34,.5,shade(cc,.85),e*.54,0,0);B(gg,.03,.5,.03,WD,e*.56,0,0)}B(gg,.03,.3,.26,0x241a12,.545,0,0);for(const sx of[-1,1])for(const sz of[-1,1])B(gg,.03,.1,.03,WD,sx*.46,0,sz*.38);
   B(gg,.025,.4,.025,WD,.56,.49,0);B(gg,.02,.14,.26,own=="E"?0xb8472f:0xe8c04a,.56,.75,.13);B(gg,.4,.015,.3,0xa4502f,.8,0,0);banner(.86,-.36);lamp(.66,.3)}
  else if(lv==1){Q(gg,gS,.36,.3,.36,cc,0,.04,0);B(gg,.1,.14,.03,0x241a12,0,0,.33);B(gg,.02,.12,.02,WD,0,.3,0);for(let i=0;i<3;i++){const a=i*2.1+.5;B(g,.025,.025,.1,WD,Math.cos(a)*.42,0,Math.sin(a)*.42,-a)}}
  else{const rd=hs<.5;Q(gg,rd?gCone:gP,.5*k*(rd?1:1.15),.58*k,.5*k*(rd?1:1.15),cc,0,rd?.51*k:.44*k,0,rd?0:PI/4);Q(gg,gC,.5*k,.2*k,.5*k,shade(cc,.9),0,.11*k,0);Q(gg,gC,.52*k,.035,.52*k,big?0xe8c04a:0xa4502f,0,.04,0);
   B(gg,.2*k,.26*k,.03,0x241a12,0,0,.5*k*.95);for(let i=0;i<4;i++){const a=i*PI/2+.4;B(g,.03,.03,.14,WD,Math.cos(a)*.56*k,0,Math.sin(a)*.56*k,-a)}
   if(big){B(g,.025,.5,.025,WD,0,.8,0);{const bf=new THREE.Group();bf.position.set(0,1.3,0);g.add(bf);B(bf,.28,.16,.02,0xe8c04a,.15,-.16,0);g.userData.fl=bf}B(g,.5,.015,.3,0xa4502f,0,0,.8);lamp(-.55,.82);lamp(.45,.82)}}
  dmgFx(g,.5,.8,st,b.x*3+b.y);return}
 if(t=="tower"){const n=b.lv;if(Number.isFinite(b.staffed)&&n>=3){B(g,.91,.16,.91,0xa99b80,0,0,0);for(const [a,c] of D4)B(g,a?.09:.84,.22,c?.09:.84,0xd3c3a5,a*.41,.16,c*.41)}for(let l=0;l<n;l++){const y0=l*TL,w=.78-.05*l;for(const sx of[-1,1])for(const sz of[-1,1])B(g,.07,TL+.03,.07,WD,sx*w/2,y0,sz*w/2);
   for(const y of[.18,.5])D4.forEach(([a,c])=>B(g,a?.04:w,.04,c?.04:w,WL,a*w/2,y0+TL*y,c*w/2));for(const x of[-1,1])for(const sg of[-1,1])B(g,.03,TL*1.15,.03,WL,x*w/2,y0,0,0,sg*.75,0)}
  const w=.78-.05*(n-1),y=n*TL;B(g,w+.14,.06,w+.14,WL,0,y,0);D4.forEach(([a,c])=>{for(const hh of[.1,.2])B(g,a?.03:w+.14,.035,c?.03:w+.14,WL,a*(w+.14)/2,y+.06+hh,c*(w+.14)/2)});
  for(const sx of[-1,1])for(const sz of[-1,1]){B(g,.04,.26,.04,WD,sx*(w+.1)/2,y+.06,sz*(w+.1)/2);B(g,.03,.4,.03,WD,sx*w*.4,y+.06,sz*w*.4)}
  Q(g,gP,w*.95,.5,w*.95,fc,0,y+.06+.4+.19,0,PI/4);B(g,.04,n*TL+.1,.04,WD,w/2+.04,0,-.1);B(g,.04,n*TL+.1,.04,WD,w/2+.04,0,.1);for(let k=0;k<n*3;k++)B(g,.04,.03,.2,WD,w/2+.04,.2+k*.23,0);
  B(g,.025,.4,.025,WD,0,y+.9,0);{const bf=new THREE.Group();bf.position.set(0,y+1.25,0);g.add(bf);B(bf,.26,.15,.02,0xb8472f,.14,-.15,0);g.userData.fl=bf}dmgFx(g,n*TL,.8,st,b.x*7+b.y);return}
 if(t==="wall"&&b.sentry&&Number.isFinite(b.staffed)){
  const level=Math.max(1,b.lv),hh=(st>1?.65:1)*(.45+.13*level),wid=.36+.1*level;
  if(level>=3){B(g,wid+.12,.12,wid+.12,0x8f846e,0,0,0);for(const [a,c] of D4)B(g,a?.08:wid,.20,c?.08:wid,0xc4b390,a*wid/2,.12,c*wid/2)}
  else B(g,wid+.12,.03,wid+.12,0xb8a070,0,0,0);
  for(const sx of [-1,1])for(const sz of [-1,1])B(g,.05,hh,.05,WD,sx*wid*.45,.10,sz*wid*.45);
  if(level>=2){B(g,wid+.10,.04,wid+.10,0xa9894f,0,hh+.10,0);
    for(const [a,c] of D4)if(a!==0||c!==1)B(g,a?.045:wid,.21,c?.045:wid,WL,a*wid/2,.1,c*wid/2)}
  B(g,.027,hh+.28,.027,WD,0,0,0);B(g,.20,.12,.025,b.staffed>0?fc:0x9b8d75,.11,hh+.11,0);
  dmgFx(g,hh,wid,st,b.x*7+b.y);return;
 }
 if(t=="wall"){const hh=st>1?.4:.55;B(g,.3,.06,.3,0xb8a070,0,0,0);Q(g,gC,.07,hh,.07,WD,0,hh/2,0);Q(g,gCone,.08,.14,.08,0x5a3a20,0,hh+.07,0);B(g,.12,.07,.02,0xb8472f,.09,hh-.15,0);
  D4.forEach(([a,c])=>{if(K(b.x+a,b.y+c)){for(const y of[.14,.3])B(g,a?.78:.03,.035,c?.78:.03,WL,a*.39,y,c*.39);for(const k of[.2,.4,.6]){B(g,.04,hh*.8,.04,WD,a*k,0,c*k);Q(g,gCone,.05,.1,.05,0x5a3a20,a*k,hh*.8+.05,c*k)}}});dmgFx(g,hh,.3,st,b.x*7+b.y);return}
 if(t=="granary"){for(const sx of[-1,1])for(const sz of[-1,1])B(g,.06,.2,.06,WD,sx*.24,0,sz*.24);B(g,.66,.04,.66,WL,0,.2,0);Q(g,gC,.3,.36,.3,0xb08a4a,0,.44,0);Q(g,gCone,.42,.3,.42,0xa9894f,0,.77,0);B(g,.1,.2,.02,0x241a12,0,.24,.3);
  const f=b.lootMax?b.loot/b.lootMax:0;B(g,.34,.02+.13*f,.2,0xe8c04a,0,0,.52);B(g,.14,.12,.12,0xc9b48a,.3,0,.5,.4);if(f<.5)B(g,.12,.1,.1,0xe8dcc0,-.3,0,.5,.2);dmgFx(g,.6,.7,st,b.x*5+b.y)}}
function stoneMdl(g,b,K,st,hs){const t=b.t,LS=0xd8cdb4,LD=0xb9ad94,LL=0xe8dec6,WD=0x6a4628,DK=0x2a2018,bl=[];
 const bb=(x,y0,z,sx,sy,sz,c,ry=0,rx=0,rz=0)=>bl.push({x,y:y0+sy/2,z,sx,sy,sz,rx,ry,rz,c}),mk=()=>{const m=new THREE.Mesh(mergeBlocks(bl),ruinMat);m.castShadow=m.receiveShadow=true;g.add(m)},
  flag=y=>{B(g,.025,.5,.025,WD,0,y,0);const bf=new THREE.Group();bf.position.set(0,y+.5,0);g.add(bf);B(bf,.3,.17,.02,0xb8472f,.15,-.17,0);g.userData.fl=bf;g.userData.fp=hs*6};
 if(t=="wall"){const hh=st>1?.8:1.05,th=.62;bb(0,0,0,.84,.12,.84,LD);bb(0,.12,0,th,hh,th,LS);bb(0,.12+hh,0,th+.06,.07,th+.06,LL);
  for(const y of[.35,.62,.89])if(y<hh)bb(0,.12+y,0,th+.014,.02,th+.014,0x9d9482);
  for(const sx of[-1,1])for(const sz of[-1,1])bb(sx*.22,.19+hh,sz*.22,.15,.17,.15,LS);
  D4.forEach(([a,c])=>{if(K(b.x+a,b.y+c)){bb(a*.39,.12,c*.39,a?.78:th,hh,c?.78:th,LS);bb(a*.39,.12+hh,c*.39,a?.78:th+.06,.07,c?.78:th+.06,LL);
   for(const k of[.12,.38,.64])for(const sd of[-1,1])if(!(st>1&&k==.38))bb(a?a*k:sd*.22,.19+hh,c?c*k:sd*.22,.15,.17,.15,LS)}});
  if(b.ladder>0){const ld=b.ld||[1,0],fx=Math.abs(ld[0])>=Math.abs(ld[1])?Math.sign(ld[0]):0,fz=fx?0:Math.sign(ld[1]),L=hh+.5;
   if(b.bridge)bb(fx*.78,.12+hh,fz*.78,fx?1.1:.56,.07,fz?1.1:.56,WD);
   else{for(const sd of[-1,1])bb(fx?fx*.56:sd*.14,.02,fz?fz*.56:sd*.14,.04,L,.04,WD,0,fz?-fz*.3:0,fx?fx*.3:0);
    for(let i=0;i<5;i++)bb(fx?fx*(.56-.05*i*.3):0,.18+i*.22,fz?fz*(.56-.05*i*.3):0,fx?.05:.3,.04,fz?.05:.3,WD)}}
  mk();dmgFx(g,hh,.62,st,b.x*7+b.y);return}
 if(t=="tower"){const n=b.lv||3,w0=.92;bb(0,0,0,1.04,.16,1.04,LD);
  for(let l=0;l<n;l++){const y0=.16+l*TL,w=w0-.03*l;bb(0,y0,0,w,TL,w,LS);bb(0,y0+TL-.04,0,w+.06,.06,w+.06,LL);D4.forEach(([a,c])=>bb(a*(w/2+.005),y0+TL*.35,c*(w/2+.005),a?.03:.06,.26,c?.03:.06,DK))}
  const y=.16+n*TL,w=w0-.03*(n-1),pw=(w+.22)/2-.08;bb(0,y,0,w+.22,.1,w+.22,LL);
  D4.forEach(([a,c])=>{for(const sd of[-.32,0,.32])if(!(st>1&&sd==0))bb(a?a*pw:sd,y+.1,c?c*pw:sd,.14,.2,.14,LS)});
  for(const sx of[-1,1])for(const sz of[-1,1])bb(sx*pw,y+.1,sz*pw,.18,.3,.18,LL);
  mk();flag(y+.1);dmgFx(g,n*TL,.9,st,b.x*7+b.y);return}
 if(t=="gate"){const hh=1.05;bb(0,0,0,.9,.12,.9,LD);bb(-.35,.12,0,.3,hh,.62,LS);bb(.35,.12,0,.3,hh,.62,LS);bb(0,.12+.74,0,.6,.31,.62,LS);bb(0,.12+hh,0,1,.07,.7,LL);
  bb(-.2,.12+.55,0,.1,.2,.62,LS,0,0,.7);bb(.2,.12+.55,0,.1,.2,.62,LS,0,0,-.7);
  for(const x of[-.4,-.13,.13,.4])for(const sz of[-1,1])bb(x,.19+hh,sz*.22,.14,.17,.15,LS);
  if(b.oil){bb(0,.19+hh,.2,.3,.12,.24,0x2a2a30);bb(0,.31+hh,.2,.24,.02,.18,0xff8a2a)}
  if(st<3){const open=st>=2;for(const sg of[-1,1]){bb(sg*.15,.12,.06,.28,.7,.07,WD,open?sg*.5:0);bb(sg*.15,.12+.2,.1,.28,.04,.03,0x3a3a42);bb(sg*.15,.12+.45,.1,.28,.04,.03,0x3a3a42)}}
  mk();dmgFx(g,hh,.7,st,b.x*5+b.y);return}
 if(t=="palace"){bb(0,0,0,1.14,.5,1.14,LS);bb(0,.5,0,.94,.5,.94,LL);bb(0,1,0,.72,.3,.72,0xe3c16f);bb(0,1.3,0,.82,.06,.82,LL);
  for(const sx of[-1,1])for(const sz of[-1,1]){bb(sx*.5,.5,sz*.5,.2,.95,.2,LD);bb(sx*.5,1.45,sz*.5,.26,.06,.26,LL);bb(sx*.5,1.51,sz*.5,.14,.16,.14,0xb8472f)}
  D4.forEach(([a,c])=>{for(const sd of[-.3,0,.3])bb(a?a*.36:sd,1.36,c?c*.36:sd,.12,.16,.12,LS)});
  bb(0,0,.57,.26,.34,.03,DK);mk();flag(1.36);dmgFx(g,1.2,1.1,st,b.x*3+b.y);return}
 if(t=="house"){const two=hs<.3,hh=.34,cs=[0xd9b97a,0xcfae6e,0xe0c68a][Math.floor(hs*3)%3];bb(0,0,0,.72,hh,.72,cs);if(two)bb(0,hh,0,.5,.26,.5,cs);const y=hh+(two?.26:0);bb(0,y,0,.78,.05,.78,0xc9a46c);
  for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]])bb(sx*.32,y+.05,sz*.32,.1,.08,.1,0xc9a46c);bb(0,0,.37,.14,.22,.03,DK);bb(.2,.2,.37,.1,.08,.03,DK);if(hs>.6)bb(-.15,.22,.5,.4,.03,.2,0xb8472f,0,.25,0);
  mk();dmgFx(g,.4,.7,st,b.x*5+b.y);return}}
function mdl(b,K,own){const g=new THREE.Group(),h=H(W(b.x),W(b.y));g.position.set(W(b.x),h,W(b.y));const hs=hash(b.x,b.y);{const fd=CUR&&inG(b.x,b.y)?CUR.FD[b.x][b.y]:0;if(fd>.03&&b.t!="spikes"&&b.t!="firebreak")B(g,.95,fd+.03,.95,0x9d8c75,0,-fd-.03,0)}
 if(b.campCentre){
  if(b.assemblyStage==='raised'){
    // Linen courtyard and the sanctuary's low goatskin tent.
    for(const [a,c] of D4)B(g,a?.035:1.8,.45,c?.035:1.15,0xe7d9b8,a*.9,.02,c*.575);
    B(g,.8,.05,.7,0x645047,-.3,.6,0);for(const sx of[-.63,.04])for(const sz of[-.3,.3])B(g,.04,.6,.04,WOOD,sx,0,sz);
  }else{
    B(g,.9,.035,.64,0x47382b,-.18,.42,0,0,0,.1);
    for(const sx of[-.56,.2])for(const sz of[-.27,.27])B(g,.035,.43,.035,WOOD,sx,0,sz);
    for(const x of[.2,.45])for(const z of[-.33,.33])B(g,.22,.02,.18,0x926e46,x,0,z);
  }return g;
 }
 if(b.exposedStock){
  if(b.dead||!b.loot)return g;
  const fraction=Math.max(0,Math.min(1,b.loot/Math.max(1,b.lootMax))),count=Math.max(1,Math.ceil(4*fraction));
  for(let i=0;i<count;i++){
    const x=(i%2-.5)*.38,z=((i/2|0)-.5)*.38;
    if(b.t==='granary')Q(g,gS,.13,.16,.19,0xc4a36e,x,.13,z);
    else {B(g,.21,.15,.14,0xe9e4d5,x,.08,z);B(g,.08,.08,.08,0x665144,x+.12,.12,z);B(g,.04,.08,.04,0x665144,x-.06,0,z);B(g,.04,.08,.04,0x665144,x+.06,0,z);}
  }return g;
 }
 if(b.dead){ruin(g,b,own);return g}if(b.t=="tent"||((own=="D"||opts?.rec||opts?.outpost)&&["palace","tower","wall","granary"].includes(b.t))){campMdl(g,b,K,dstage(b),hs,own);return g}if(b.stone||b.t=="gate"||b.t=="house"){stoneMdl(g,b,K,dstage(b),hs);return g}const st=dstage(b),fc=own=="D"?0x2a8f86:0xb8472f;
 const flag=(y)=>{B(g,.025,.5,.025,WOOD,0,y,0);B(g,.28,.16,.02,fc,.15,y+.32,0);B(g,.1,.1,.025,0xf5e9c8,.1,y+.35,0)};
 if(b.t=="wall"){const hh=st>1?.58:.78;B(g,.64,.1,.64,0x8a7a65,0,0,0);B(g,.44,hh,.44,0xc9a46c,0,.1,0);B(g,.52,.06,.52,0xb8996a,0,.1+hh,0);
  D4.forEach(([a,c],d)=>{if(K(b.x+a,b.y+c)){B(g,a?.78:.28,hh*.8,c?.78:.28,0xbfa066,a*.39,.1,c*.39);for(const k of[.3,.6])B(g,.12,.1,.12,0xc9a46c,a*k,.1+hh*.8,c*k)}});
  dmgFx(g,hh,.44,st,b.x*7+b.y)}
 else if(b.t=="tower"){const n=b.lv,rd=hs<.4,fp=.8+.2*hash(b.x+61,b.y+7),tv=Math.floor(hash(b.x+13,b.y+29)*3),wc=[0xc9a46c,0xb8b0a0,0xe3d7bb][tv],wb=[0x9d8c75,0x8f8878,0xa89a80][tv];
  for(let l=0;l<n;l++){const y0=l*TL,w=(.92-.05*l)*fp;rd?Q(g,gC,w/2,TL,w/2,l?wc:wb,0,y0+TL/2,0):B(g,w,TL,w,l?wc:wb,0,y0,0);
   if(!l)rd?Q(g,gC,w/2+.04,.12,w/2+.04,0x8a7a65,0,.06,0):B(g,w+.08,.12,w+.08,0x8a7a65,0,0,0);
   D4.forEach(([a,c])=>B(g,a?.04:.07,.3,c?.04:.07,0x2a2018,a*(w/2+.01),y0+TL*.4,c*(w/2+.01)))}
  const y=n*TL,tw=(.92-.05*(n-1))*fp+.1;rd?Q(g,gC,tw*.58,.08,tw*.58,0xb8996a,0,y+.04,0):B(g,tw+.08,.08,tw+.08,0xb8996a,0,y,0);
  if(rd)for(let i=0;i<8;i++){const an=i*PI/4;B(g,.14,.2,.14,wc,Math.cos(an)*tw*.5,y+.08,Math.sin(an)*tw*.5,-an)}else{D4.forEach(([a,c])=>B(g,a?.08:tw,.16,c?.08:tw,wc,a*tw/2,y+.08,c*tw/2));for(const sx of[-1,1])for(const sz of[-1,1])B(g,.18,.26,.18,wc,sx*tw/2,y+.08,sz*tw/2)}
  for(const sg of[-1,1])B(g,.05,n*TL+.2,.05,WOOD,.46*fp+.04,0,sg*.12);for(let k=0;k<n*3;k++)B(g,.04,.04,.28,WOOD,.46*fp+.04,.2+k*.23,0);
  for(const sx of[-1,1])for(const sz of[-1,1])B(g,.05,.5,.05,WOOD,sx*tw*.42,y+.1,sz*tw*.42);
  if(rd)Q(g,gCone,tw*.62,.7,tw*.62,0xa9894f,0,y+.95,0);else if(tv==1)Q(g,gP,tw+.3,.8,tw+.3,0xa9894f,0,y+.9,0,PI/4);else B(g,tw+.14,.07,tw+.14,0xa9894f,0,y+.55,0);
  const fy=y+(rd?1.15:.62);B(g,.025,.45,.025,WOOD,0,fy,0);B(g,.28,.16,.02,fc,.15,fy+.28,0);dmgFx(g,n*TL,.92*fp,st,b.x*7+b.y)}
 else if(b.t=="granary"){Q(g,gC,.36,.42,.36,0xd9b97a,0,.21,0);Q(g,gC,.38,.05,.38,0xb89a62,0,.12,0);Q(g,gCone,.46,.34,.46,0xa9894f,0,.6,0);B(g,.14,.2,.04,0x241a12,0,0,.35);{const f=b.lootMax?b.loot/b.lootMax:0;B(g,.34,.02+.13*f,.2,0xe8c04a,0,0,.5);if(f<.4)B(g,.12,.1,.1,0xc9b48a,.3,0,.45,.5)}dmgFx(g,.5,.7,st,b.x*5+b.y)}
 else if(b.t=="pen"){B(g,.92,.02,.92,0xb9a070,0,0,0);for(const[a,c]of D4){B(g,a?.04:.9,.05,c?.04:.9,WOOD,a*.44,.12,c*.44);B(g,a?.04:.9,.05,c?.04:.9,WOOD,a*.44,.24,c*.44);for(const o of[-.44,0,.44])B(g,.07,.32,.07,0x8a6a40,a?a*.44:o,0,c?c*.44:o)}
  [[-.18,-.15,.4],[.15,-.2,2.6],[-.12,.18,1.2],[.2,.15,4.1]].slice(0,Math.ceil(b.loot/25)).forEach(([x,z,ry],i)=>{B(g,.2,.12,.12,i%3?0xf1ecdc:0x7a6a58,x,.08,z,ry);B(g,.14,.08,.08,0x3a2e26,x,0,z,ry);B(g,.07,.08,.07,0x3a2e26,x+Math.cos(ry)*.12,.12,z-Math.sin(ry)*.12,ry)})}
 else if(b.t=="firebreak"){B(g,.92,.025,.92,0x8f7a55,0,0,0);for(let i=0;i<5;i++)B(g,.84,.012,.03,0x7a6644,0,.025,-.36+i*.18);for(const[x,z]of[[-.35,-.3],[.3,.32],[-.1,.35]])B(g,.1,.07,.08,0x9d8c75,x,0,z,hash(x*9,z*9)*3)}
 else if(b.t=="spikes"){for(let i=0;i<8;i++){const a=hash(b.x+i,b.y)*PI*2,d=.12+hash(b.x,b.y+i)*.3,o=Q(g,gCone,.035,.34,.035,WOOD,Math.cos(a)*d,.17,Math.sin(a)*d);o.rotation.z=(hash(i,b.x)-.5)*.5;o.rotation.x=(hash(b.y,i)-.5)*.5}B(g,.9,.03,.9,0x8a6a40,0,0,0)}
 else if(b.t=="palace"){B(g,1.04,.32,1.04,0xc9a46c,0,0,0);B(g,.86,.34,.86,0xe3c16f,0,.32,0);B(g,.6,.3,.6,0xd9b25a,0,.66,0);Q(g,gS,.32,.3,.32,0x2f7f78,0,.96,0);
  for(const sx of[-1,1])for(const sz of[-1,1]){Q(g,gC,.07,.55,.07,0xe3d7bb,sx*.5,.55,sz*.5);Q(g,gCone,.09,.16,.09,0xb8472f,sx*.5,.9,sz*.5)}B(g,.3,.2,.04,0x241a12,0,0,.52);flag(1.2);dmgFx(g,.9,1,st,b.x*3+b.y)}
 return g}
function fieldModel(b, neighbors, side) {
  const group = mdl(b, neighbors, side);
  if (b.dead || b.campCentre || b.exposedStock || b.hp < b.max * .75 || !window.MannaModels || Number.isFinite(b.staffed)) return group;
  const city = side === 'E' && !opts?.outpost && !opts?.rec;
  const tents = ['shelter', 'family', 'tribal'];
  const key = b.t === 'tent' ? tents[Math.min(2, Math.max(0, b.lv - 1))]
    : b.t === 'palace' ? city ? 'house' : 'tribal'
    : b.t === 'house' ? 'house'
    : b.t === 'gate' ? city ? 'fortifiedGate' : 'gate'
    : b.t === 'tower' && !b.sentry ? city ? 'fortressTower' : 'tower'
    : b.t === 'wall' && city ? 'cityWall' : null;
  if (!key) return group;
  const width = b.t === 'gate' ? 1.1 : b.t === 'palace' ? 1.35 : .94;
  const height = b.t === 'tower' ? b.lv * TL + .46 : b.t === 'palace' ? 1.2 : b.t === 'gate' ? 1.08 : .85;
  const vertical = b.t === 'wall' && (neighbors(b.x,b.y-1) || neighbors(b.x,b.y+1))
    && !neighbors(b.x-1,b.y) && !neighbors(b.x+1,b.y);
  const gateAlongZ = b.t === 'gate' && neighbors(b.x,b.y-1) && neighbors(b.x,b.y+1);
  window.MannaModels.mount(group, key, {
    width, height, depth: b.t === 'wall' ? .46 : b.t === 'gate' ? .72 : width,
    yaw: vertical || gateAlongZ ? PI / 2 : 0,
  }, group.children.filter(child => child.position.y >= 0));
  return group;
}
const ents=new Map(),qents=new Map(),gm=new THREE.Group();SC.add(gm);
let KK=()=>0;const EM=[];
const addEm=(b,born,g)=>EM.push({b,x:g.position.x,z:g.position.z,born,a1:0,a2:0,a3:0}),rmEm=b=>{for(let i=EM.length-1;i>=0;i--)if(EM[i].b===b)EM.splice(i,1)};
function syncB(now){const L=G.sim?G.sim.bl:G.mine,gr=[],own=G.mode=="attack"?"A":"D";L.forEach(b=>{if(!b.dead&&(b.t=="wall"||b.t=="tower"||b.t=="palace"||b.t=="gate"))gr[b.x+b.y*N]=1});
 const K=(x,y)=>x<0||y<0||x>=N||y>=N?0:gr[x+y*N]||0,lv=new Set(L);KK=K;ents.forEach((e,b)=>{if(!lv.has(b)){TG.remove(e.g);ents.delete(b);rmEm(b)}});
 L.forEach(b=>{const st=b.dead?9:dstage(b),key=[b.t,b.lv,st,b.t=="wall"?D4.map(([a,c])=>K(b.x+a,b.y+c)).join(""):"",own,Math.ceil((b.loot||0)/25),b.ladder>0?1:0,b.bridge?1:0,b.stone?1:0].join();let e=ents.get(b);if(e&&e.col)return;
  if(!e||e.k!=key){if(e&&b.dead&&!e.dead&&G.sim){startCollapse(b,e,now,key);return}
   if(e){TG.remove(e.g);rmEm(b)}const g=fieldModel(b,K,own=="A"?"E":"D");TG.add(g);ents.set(b,{g,k:key,dead:b.dead});if(b.dead)addEm(b,-999,g)}})}
function startCollapse(b,e,now,key){const big=b.t=="tower"||b.t=="palace",g=e.g;e.k=key;e.dead=1;e.col={t0:now,dur:big?2.2:1.5,blk:startBlocks(b,g,big?2.2:1.5),px:g.position.x,py:g.position.y,pz:g.position.z,ax:Math.random()*2-1,az:Math.random()*2-1,x:g.position.x,big};
 debris(b,big?10:5);smokeBurst(g.position.x,g.position.z,big?36:18);shake=Math.max(shake,big?.55:.2);snd("crumble",big?1:.6);
 if(big){slowT=1.3;focusOn(g.position.x,g.position.z,3)}else if(b.t=="wall"&&!G.sim.br){G.sim.br=1;focusOn(g.position.x,g.position.z,2.4);say(t("🧱 Wall breached!"))}}
/* instanced soldiers */
const MAXS=2800,dum=new THREE.Object3D(),cl=new THREE.Color();dum.rotation.order='YXZ';
// Three r128 allocates instanceColor lazily from the current count.
// Allocate at full capacity before hiding the unused instances.
const mkI=(geo,sh)=>{const m=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,flatShading:true}),MAXS);m.castShadow=!!sh;m.frustumCulled=false;m.setColorAt(0,cl.setHex(0xffffff));m.count=0;SC.add(m);return m};
const iBody=mkI(gB,1),iHead=mkI(gS,0),iSh=mkI(gB,1),iTip=mkI(gCone,0),iShd=mkI(gC,0),IM=[iBody,iHead,iSh,iTip,iShd];let ni=0;
const shade=(c,f)=>(Math.min(255,(c>>16&255)*f)<<16)|(Math.min(255,(c>>8&255)*f)<<8)|Math.min(255,(c&255)*f)|0;
let previewCapture=null;
function put(m,x,y,z,sx,sy,sz,rx,ry,rz,c){
  if(previewCapture){
    if(Math.max(sx,sy,sz)<.001)return;
    const part=new THREE.Mesh(m.geometry,new THREE.MeshStandardMaterial({color:c,roughness:.85,flatShading:true}));
    part.position.set(x,y,z);part.rotation.order='YXZ';part.rotation.set(rx,ry,rz);part.scale.set(sx,sy,sz);previewCapture.add(part);return;
  }
  dum.position.set(x,y,z);dum.rotation.set(rx,ry,rz);dum.scale.set(sx,sy,sz);dum.updateMatrix();m.setMatrixAt(ni,dum.matrix);m.setColorAt(ni,cl.setHex(c))
}
const isAllied = side => side === (G.mode === "attack" ? "A" : "D");
function sold(x,y,z,fa,type,side,sw,th,lie){if(ni>=MAXS)return;const own=isAllied(side),tc=shade(own?0x2a8f86:0x8a2a22,.88+.2*((ni*37)%11)/11),hc=own?0xf3ead0:0x1d1a17,c=Math.cos(fa),sn=Math.sin(fa),Z=.0001;
 if(lie){put(iBody,x,y+.04,z,.1,.17,.07,0,fa,PI/2,tc);put(iHead,x-c*.12,y+.05,z+sn*.12,.055,.055,.055,0,fa,0,hc);put(iSh,x+c*.1+sn*.06,y+.02,z-sn*.1+c*.06,.016,type=="archer"?.3:.5,.016,0,fa,PI/2,type=="sword"?0xe5e7eb:0x6a4628);put(iTip,x,y,z,Z,Z,Z,0,0,0,0);put(iShd,x,y,z,Z,Z,Z,0,0,0,0);ni++;return}
 put(iBody,x,y+.1,z,.1,.17,.07,0,fa,0,tc);put(iHead,x,y+.23,z,.055,.055,.055,0,fa,0,hc);
 const O=[.08,.1,.03+th],part=(m,px,py,pz,sx,sy,sz,tilt,col,swing)=>{swing=swing===undefined?sw:swing;const cs=Math.cos(swing),sS=Math.sin(swing),lx=O[0]+px,ly=O[1]+py*cs-pz*sS,lz=O[2]+py*sS+pz*cs;put(m,x+lx*c+lz*sn,y+ly,z-lx*sn+lz*c,sx,sy,sz,swing+tilt,fa,0,col)};
 if(type=="spear"){part(iSh,0,.22,0,.016,.6,.016,0,0x6a4628);part(iTip,0,.56,0,.035,.09,.035,0,0xd8d8dc);part(iShd,-.17,.04,.04,.07,.014,.07,PI/2,tc,0)}
 else if(type=="sword"){part(iSh,0,.14,.03,.016,.24,.03,0,0xe5e7eb);part(iTip,0,.02,.03,.04,.05,.04,0,0xc9a227);part(iShd,-.17,.04,.04,.07,.014,.07,PI/2,0xc9a227,0)}
 else if(type=="archer"){part(iSh,0,.12,.05,.014,.3,.014,.15,0x6a4628);part(iTip,-.1,.14,-.1,.04,.14,.04,0,0x6b4a2b);put(iShd,x,y,z,Z,Z,Z,0,0,0,0)}
 else if(type=="water"){put(iSh,x,y,z,Z,Z,Z,0,0,0,0);put(iTip,x,y,z,Z,Z,Z,0,0,0,0);part(iShd,.02,.1,.06,.07,.1,.07,0,0x4a90b8,0)}
 else if(type=="ladder"){part(iSh,.0,.34,0,.05,.95,.025,.25,0x8a6a40);put(iTip,x,y,z,Z,Z,Z,0,0,0,0);put(iShd,x,y,z,Z,Z,Z,0,0,0,0)}
 else{put(iSh,x,y,z,Z,Z,Z,0,0,0,0);put(iTip,x,y,z,Z,Z,Z,0,0,0,0);put(iShd,x,y,z,Z,Z,Z,0,0,0,0)}
 ni++}
function mkSquad(q){const g=new THREE.Group(),tc=isAllied(q.side)?0x2a8f86:0x8a2a22,ph=Math.random()*6,perm=[...Array(36).keys()];for(let i=35;i>0;i--){const j=Math.random()*(i+1)|0;[perm[i],perm[j]]=[perm[j],perm[i]]}
 B(g,.025,.75,.025,WOOD,0,0,-.5);const fl=new THREE.Group();fl.position.set(0,.75,-.5);g.add(fl);B(fl,.28,.16,.02,tc,.14,-.16,0);B(fl,.28,.04,.025,{spear:0xffffff,sword:0xe8c33a,archer:0x6bbf59,water:0x4a90b8,ram:0x8a8a92,ladder:0xc79a52,siege:0x6a4628}[q.t],.14,-.06,0);
 const sk=new THREE.Group();sk.position.y=.32;[[-.2,0],[.1,.1],[0,-.15],[.22,-.1]].forEach(([x,z],i)=>B(sk,.17,.13,.13,i%2?0xc9b48a:0xe8dcc0,x,0,z,i));g.add(sk);
 const bar=new THREE.Group();bar.position.y=q.t=="siege"?2.9:1.05;B(bar,.5,.06,.02,0x000000,0,0,0);const fg=B(bar,.48,.04,.03,isAllied(q.side)?0x4ade80:0xef4444,0,.01,0);g.add(bar);
 const tch=new THREE.Sprite(new THREE.SpriteMaterial({map:sprTex,color:0xff8a2a,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.9}));tch.position.set(.32,.55,.3);tch.visible=false;g.add(tch);
 let ram=null,lg=null;if(q.t=="ram"){ram=new THREE.Group();g.add(ram);lg=new THREE.Group();ram.add(lg);B(lg,.15,.15,1.2,0x5a3a20,0,.22,0);B(lg,.22,.22,.14,0x4a4a52,0,.19,.66);
  for(const sx of[-1,1]){B(ram,.05,.4,.05,WOOD,sx*.3,0,.4);B(ram,.05,.4,.05,WOOD,sx*.3,0,-.4);B(ram,.04,.2,.2,0x4a3220,sx*.34,0,.5);B(ram,.04,.2,.2,0x4a3220,sx*.34,0,-.5)}B(ram,.72,.04,1.1,0xa4502f,0,.46,0);B(ram,.04,.1,1.1,0x6a4628,0,.5,0)}
 let stw=null,br=null;if(q.t=="siege"){stw=new THREE.Group();g.add(stw);const HD=[0xc79a52,0xa4502f];B(stw,1.04,.12,1.3,0x5a3a20,0,.2,0);
  for(const sx of[-1,1])for(const sz of[-.42,.42])B(stw,.07,.3,.3,0x2a2018,sx*.54,0,sz);
  for(const sx of[-1,1])for(const sz of[-1,1])B(stw,.07,2.4,.07,WOOD,sx*.44,.32,sz*.5);
  for(let l=0;l<3;l++){const y0=.34+l*.72;for(const sx of[-1,1])B(stw,.04,.66,1.04,HD[l%2],sx*.47,y0,0);B(stw,.9,.66,.04,HD[(l+1)%2],0,y0,-.52);if(l<2)B(stw,.9,.05,1.04,0x6a4628,0,y0+.67,0)}
  B(stw,1.12,.07,1.34,0x6a4628,0,2.5,0);for(let i=-2;i<=2;i++){B(stw,.14,.16,.14,0x8a6a40,i*.24,2.57,-.62);B(stw,.14,.16,.14,0x8a6a40,i*.24,2.57,.62)}B(stw,.025,.5,.025,WOOD,0,2.57,-.3);B(stw,.26,.15,.02,0xb8472f,.13,2.9,-.3);
  br=new THREE.Group();br.position.set(0,2.5,.66);stw.add(br);B(br,.66,.05,1.3,0x8a6a40,0,0,0);br.rotation.x=-1.5}
 return{g,fl,bar,fg,sk,tch,ram,lg,stw,br,ph,perm,fa:q.fa,lastM:Math.min(36,Math.ceil(nn(q)*.9)),pos:[]}}
const fallen=(s,p,q)=>{if(!p)return;s.fl.push({x:p[0],z:p[1],y:p[2],fa:Math.random()*6.3,t:q.t,side:q.side});if(s.fl.length>650)s.fl.shift()};
function syncQ(t){const s=G.sim,L=s?s.sq:[],lv=new Set(L);if(s&&!s.fl)s.fl=[];ni=0;
 if(WSIM!==s){WRK.forEach(w=>{WG.remove(w.g);rmEm(w.wk)});WRK.length=0;DYING.forEach(d=>{gm.remove(d.g);rmEm(d.wk)});DYING.length=0;WSIM=s}
 qents.forEach((e,q)=>{if(!lv.has(q)){qents.delete(q);
  if(s&&q.hp<=0&&!q.gone&&(q.t=="siege"||q.t=="ram")){const wx=Wc(q.x),wz=Wc(q.y),big=q.t=="siege",wk={wreck:1};e.bar.visible=false;DYING.push({g:e.g,t0:gt,q,fa:e.fa,tilt:Math.random()<.5?-1:1,wk,dur:big?1.4:.9});
   EM.push({b:wk,x:wx,z:wz,born:gt,a1:0,a2:0,a3:0});debrisAt(wx,wz,big?2.2:.6,big,big?16:8);smokeBurst(wx,wz,big?30:14);snd("crumble",big?.9:.6);shake=Math.max(shake,big?.4:.2);say(t('{name} is destroyed and burns!',{name:t(T[q.t].n)}))}
  else gm.remove(e.g);
  if(s&&q.hp<=0&&!q.gone)for(let i=0;i<e.lastM;i++)fallen(s,e.pos[i],q)}});
 L.forEach(q=>{let e=qents.get(q);if(!e){e=mkSquad(q);gm.add(e.g);qents.set(q,e)}const wx=Wc(q.x),wz=Wc(q.y);e.g.position.set(wx,H(wx,wz),wz);
  let d=q.fa-e.fa;d=Math.atan2(Math.sin(d),Math.cos(d));e.fa+=d*.12;const c=Math.cos(e.fa),sn=Math.sin(e.fa),m=q.t=="siege"?0:q.t=="ram"?Math.min(14,Math.ceil(nn(q)*.35)):Math.min(36,Math.ceil(nn(q)*.9)),sp=1+(1-q.hp/q.max)*.9,mg=q.mvg;
  for(let i=m;i<e.lastM;i++)fallen(s,e.pos[i],q);e.lastM=m;
  for(let i=0;i<m;i++){const sl=e.perm[i],ph=e.ph+i*1.7,col=sl%6,row=sl/6|0;let lx=(col-2.5)*.13*(mg?.7:1.1)*sp+Math.sin(t*.7+ph)*.02*sp,lz=(row-2.5)*.12*(mg?1.5:1)*sp+Math.cos(t*.6+ph)*.02*sp;if(q.t=="ram"){lx=(i%2?1:-1)*.4;lz=((i>>1)-3)*.17}else if(q.busy&&row<2)lz+=.07*Math.sin(t*5+ph);
   const px=wx+lx*c+lz*sn,pz=wz-lx*sn+lz*c,py=H(px,pz)+(mg?Math.abs(Math.sin(t*9+ph))*.04:0);e.pos[i]=[px,pz,py];
   sold(px,py,pz,e.fa,q.t,q.side,q.busy?(q.t=="archer"?-.4+Math.sin(t*3+ph)*.2:Math.sin(t*10+ph)*.9):0,q.busy&&q.t=="spear"?Math.max(0,Math.sin(t*10+ph))*.12:0,0)}
  if(e.br){e.stw.rotation.y=e.fa;e.br.rotation.x+=((q.docked?.75:-1.5)-e.br.rotation.x)*.08}if(e.ram){e.ram.rotation.y=e.fa;e.lg.position.z=q.busy?Math.sin(t*6)*.2:0}e.sk.visible=q.carry>0;e.tch.visible=q.role=="arson"||q.burn>0;if(e.tch.visible)e.tch.scale.setScalar(.5+.12*Math.sin(t*14+e.ph));e.fl.rotation.y=Math.sin(t*3+e.ph)*.35;const f=Math.max(.02,q.hp/q.max);e.fg.scale.x=.48*f;e.fg.position.x=-.24+.24*f;e.bar.rotation.y=PI/2-yaw});
 if(s)s.fl.forEach(f=>sold(f.x,f.y,f.z,f.fa,f.t,f.side,0,0,1));IM.forEach(m=>{m.count=ni;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true})}
/* particles, debris, emitters */
const fogS=new THREE.FogExp2(0xe6c88e,.011);let stA=0;
const WIND=[.7,.3],cS=new THREE.Color(0x2b2420),cOld=new THREE.Color(0x5a5048),cE=new THREE.Color(0x9a9082),cF=new THREE.Color(0xff8a2a),cF2=new THREE.Color(0xffd070),cD=new THREE.Color(0xc9b087),cD2=new THREE.Color(0x8a7a65),cW=new THREE.Color(0x6fb6e8),cW2=new THREE.Color(0xd8f0ff),cSt=new THREE.Color(0xeeeeee);
function mkPool(n,add,nf){const a=[];for(let i=0;i<n;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:sprTex,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,fog:!nf,opacity:0}));s.visible=false;SC.add(s);a.push({s,l:0,m:1})}return{a,i:0}}
const SMK=mkPool(320),EMB=mkPool(220,1),TRL=mkPool(170,0,true);
function sp(P,x,y,z,vx,vy,vz,l,s0,s1,op,c0,c1){const p=P.a[P.i=(P.i+1)%P.a.length];Object.assign(p,{x,y,z,vx,vy,vz,l,m:l,s0,s1,op,c0,c1});p.s.visible=true}
function updP(P,dt){P.a.forEach(p=>{if(p.l<=0)return;p.l-=dt;if(p.l<=0){p.s.visible=false;return}const u=1-p.l/p.m;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx+=(WIND[0]*.5-p.vx)*dt*.6;p.vz+=(WIND[1]*.5-p.vz)*dt*.6;p.s.position.set(p.x,p.y,p.z);p.s.scale.setScalar(p.s0+(p.s1-p.s0)*u);const m=p.s.material;m.color.copy(p.c0).lerp(p.c1,u);m.opacity=p.op*Math.min(1,u*8)*(1-u)})}
const rr=()=>Math.random()-.5;
function smokeBurst(x,z,n){const y=H(x,z);for(let i=0;i<n;i++){const dark=i%3==0;sp(SMK,x+rr()*.8,y+.3,z+rr()*.8,rr()*2.4,.5+Math.random()*1.8,rr()*2.4,2.2+Math.random()*2.4,.5,1.8+Math.random()*1.2,dark?.6:.55,dark?cS:cD,dark?cE:cD2)}}
const DB=[];for(let i=0;i<120;i++){const m=new THREE.Mesh(gB,M(0xc9a46c));m.visible=false;m.castShadow=true;SC.add(m);DB.push({m,l:0})}let dbi=0;
const WG=new THREE.Group();SC.add(WG);const WRK=[],DYING=[];let WSIM=null;
function debrisAt(wx,wz,ht,big,n){const h=H(wx,wz),cs=[0x6a4628,0x3a2a1c,0x8a6a40,0x4a3220,0xa4502f];
 for(let i=0;i<n;i++){const d=DB[dbi=(dbi+1)%DB.length],a=Math.random()*PI*2,v=1.2+Math.random()*(big?3:2),k=.05+Math.random()*.12;d.m.material=M(cs[i%5]);d.m.scale.set(k*1.6,k*.8,k*1.2);Object.assign(d,{x:wx,y:h+.2+Math.random()*ht,z:wz,vx:Math.cos(a)*v,vy:2+Math.random()*3,vz:Math.sin(a)*v,rx:rr()*10,ry:rr()*10,l:4,g:h});d.m.visible=true}}
function wreckBlocks(t,r){const bl=[],bk=(x,y,z,sx,sy,sz,rx,ry,rz,c)=>bl.push({x,y:y+sy/2,z,sx,sy,sz,rx,ry,rz,c}),ch=[0x241a12,0x2f2218,0x3a2a1c,0x4a3220],hide=[0x6a2f22,0x4a2a20,0x8a5a2f],pk=a=>a[Math.floor(r()*a.length)];
 if(t=="siege"){bk(0,0,0,1,.1,1.25,0,.1,0,ch[0]);
  for(const sx of[-1,1])for(const sz of[-1,1])bk(sx*.44,.08,sz*.5,.07,.35+r()*.9,.07,(r()-.5)*.5,r()*3,(r()-.5)*.5,pk(ch));
  for(let i=0;i<5;i++)bk((r()-.5)*1.2,.05,(r()-.5)*1.4,.6,.04+r()*.04,.5+r()*.4,(r()-.5)*.6,r()*3,(r()-.5)*.6,pk(hide));
  for(const sx of[-1,1])for(const sz of[-1,1])bk(sx*.7+(r()-.5)*.3,0,sz*.45+(r()-.5)*.3,.3,.07,.3,(r()-.5)*.8,r()*3,(r()-.5),0x241a12);
  bk(.2,.08,.6,.66,.05,1.3,.1,.4,.25,0x5a3a20);
  for(let i=0;i<9;i++)bk((r()-.5)*1.6,.03,(r()-.5)*1.8,.06,.06,.4+r()*.5,0,r()*3,0,pk(ch));
  for(let i=0;i<8;i++){const q=.05+r()*.1;bk((r()-.5)*1.4,0,(r()-.5)*1.6,q*1.3,q,q,r()*.5,r()*3,r()*.5,0x5a4326)}}
 else{bk(0,.05,0,.15,.15,1.2,0,.2,0,0x3a2a1c);bk(0,.05,.5,.22,.22,.14,0,.1,0,0x4a4a52);
  for(let i=0;i<4;i++)bk((r()-.5)*.8,.05,(r()-.5)*1.1,.04,.4+r()*.3,.04,(r()-.5)*.7,r()*3,(r()-.5)*.7,pk(ch));
  for(let i=0;i<3;i++)bk((r()-.5)*.8,.04,(r()-.5)*1.1,.6,.04,.5,(r()-.5)*.5,r()*3,(r()-.5)*.5,pk(hide));
  for(const sx of[-1,1])bk(sx*.4,0,r()-.5,.2,.05,.2,0,r()*3,r()-.5,0x241a12)}
 return bl}
function makeWreck(d){const q=d.q,wx=Wc(q.x),wz=Wc(q.y),g=new THREE.Group();g.position.set(wx,H(wx,wz),wz);g.rotation.y=d.fa;
 const m=new THREE.Mesh(mergeBlocks(wreckBlocks(q.t,rng(Math.floor(q.x*97+q.y*31)+q.t.length))),ruinMat);m.castShadow=m.receiveShadow=true;g.add(m);scorch(g,{t:"tent",lv:q.t=="siege"?3:2,x:Math.floor(q.x),y:Math.floor(q.y)});WG.add(g);WRK.push({wk:d.wk,g})}
function debris(b,n){const wx=W(b.x),wz=W(b.y),h=H(wx,wz),big=b.t=="tower"||b.t=="palace",ht=b.t=="tower"?b.lv*TL:b.t=="palace"?.9:.5,cs=[0xc9a46c,0x9d8c75,0x8a7a65,0xb8996a,0x6a4628];
 for(let i=0;i<n;i++){const d=DB[dbi=(dbi+1)%DB.length],a=Math.random()*PI*2,v=1.2+Math.random()*(big?3.2:2.2),k=.05+Math.random()*.12;d.m.material=M(cs[i%5]);d.m.scale.set(k*1.4,k,k*1.1);Object.assign(d,{x:wx,y:h+.1+Math.random()*ht,z:wz,vx:Math.cos(a)*v,vy:2+Math.random()*3.2,vz:Math.sin(a)*v,rx:rr()*10,ry:rr()*10,l:4,g:h});d.m.visible=true}}
function animFx(dt,now){for(let i=DYING.length-1;i>=0;i--){const d=DYING[i],u=(now-d.t0)/d.dur;if(u>=1){gm.remove(d.g);DYING.splice(i,1);makeWreck(d);continue}d.g.scale.y=Math.max(.08,1-.92*u*u);d.g.rotation.z=d.tilt*.45*u*u}
 ents.forEach((e,b)=>{if(!e.col)return;const c=e.col,u=(now-c.t0)/c.dur;
  if(u>=1){c.blk.forEach(k=>{k.m.visible=false;k.m.userData.u=0});TG.remove(e.g);const g=mdl(b,KK,G.mode=="attack"?"E":"D");TG.add(g);ents.set(b,{g,k:e.k,dead:1});addEm(b,now,g);smokeBurst(g.position.x,g.position.z,c.big?14:7);return}
  const sm=u<.1?0:u>.85?1:(u-.1)/.75,v=sm*sm*(3-2*sm),gg=e.g;gg.scale.y=Math.max(.05,1-.95*v);if(c.big)gg.rotation.set(c.az*.5*v,0,c.ax*.5*v);gg.position.x=c.x+Math.sin(now*70)*.012*(1-u);
  c.blk.forEach(k=>{const tt=now-c.t0-k.dl;if(tt<0){k.m.visible=false;return}const p=Math.min(1,tt/k.ft),q=1-p*p,b0=k.b;k.m.visible=true;
   k.m.position.set(c.px+b0.x+k.lx*q,c.py+b0.y+(k.y0-b0.y)*q,c.pz+b0.z+k.lz*q);k.m.rotation.set(b0.rx+k.r0*q,b0.ry+k.r1*q,b0.rz+k.r2*q);
   if(p>=1&&!k.ld){k.ld=1;if(Math.random()<.3)sp(SMK,c.px+b0.x,c.py+.15,c.pz+b0.z,rr()*.5,.3+Math.random()*.4,rr()*.5,1.4,.25,.9,.4,cD,cD2);if(Math.random()<.2)snd("rubble")}})});
 EM.forEach(e=>{const age=now-e.born,fr=age<30,y=H(e.x,e.z);e.a1+=(fr?24*Math.max(.25,1-age/40):3.2)*dt;
  while(e.a1>=1){e.a1--;sp(SMK,e.x+rr()*.4,y+.25,e.z+rr()*.4,rr()*.2+WIND[0]*.3,.8+Math.random()*.6,rr()*.2+WIND[1]*.3,3.6+Math.random()*2,.22,fr?1.7:1.1,fr?.6:.3,fr?cS:cOld,cE)}
  if(fr){e.a2+=9*dt;e.a3+=11*dt;while(e.a2>=1){e.a2--;sp(EMB,e.x+rr()*.6,y+.2,e.z+rr()*.6,rr()*.8,.8+Math.random()*1.4,rr()*.8,.5+Math.random()*.9,.12,.03,1,cF2,cF)}
   while(e.a3>=1){e.a3--;sp(EMB,e.x+rr()*.5,y+.15,e.z+rr()*.5,rr()*.2,.5+Math.random()*.4,rr()*.2,.45,.5,.12,.75,cF,cF2)}}});
 const sm0=G.sim;if(sm0&&sm0.mode=="defend"&&sm0.warn!=null)sm0.bl.forEach(b=>{if(b.t!="tower"||b.hp<=0)return;b.bf=(b.bf||0)+12*dt;const x=W(b.x),z=W(b.y),y=H(x,z)+b.lv*TL+.95;while(b.bf>=1){b.bf--;sp(EMB,x+rr()*.1,y,z+rr()*.1,rr()*.2,.5+Math.random()*.5,rr()*.2,.4,.32,.06,.85,cF,cF2);if(Math.random()<.4)sp(SMK,x,y+.2,z,WIND[0]*.4,.9,WIND[1]*.4,2.4,.15,.9,.35,cOld,cE)}});
 if(sm0)sm0.bl.forEach(b=>{if(b.fire>0&&b.hp>0){b.ff=(b.ff||0)+(b.t=="tent"?26:16)*dt;const x=W(b.x),z=W(b.y),y=H(x,z)+.25;while(b.ff>=1){b.ff--;sp(EMB,x+rr()*.5,y+Math.random()*.4,z+rr()*.5,rr()*.2,.6+Math.random()*.6,rr()*.2,.5,.4,.1,.8,cF,cF2);if(Math.random()<.4)sp(SMK,x,y+.4,z,WIND[0]*.4,.9,WIND[1]*.4,2.2,.2,.9,.4,cS,cE)}}});
 ents.forEach(e=>{const u=e.g.userData;if(u.fl)u.fl.rotation.y=Math.atan2(-WINDV[1],WINDV[0])+Math.sin(now*3+(u.fp||0))*.3*WS;if(u.lans)u.lans.forEach(l=>l.scale.setScalar(.32+.06*Math.sin(now*9+l.userData.p)+.03*Math.sin(now*23+l.userData.p)))});
 if(sm0)sm0.sq.forEach(q=>{if((q.role=="arson"||q.burn>0)&&q.hp>0&&Math.random()<.6){const x=Wc(q.x),z=Wc(q.y);sp(EMB,x+rr()*.5,H(x,z)+.55,z+rr()*.5,rr()*.3,.5+Math.random()*.5,rr()*.3,.5,.18,.04,.9,cF,cF2)}});
 if(sm0)sm0.sq.forEach(q=>{if(q.wat&&q.hp>0){const x=Wc(q.x),z=Wc(q.y),tx=Wc(q.wtx),tz=Wc(q.wty),y=H(x,z)+.4;for(let i=0;i<2;i++)sp(SMK,x,y,z,(tx-x)*1.8+rr()*.3,1.4+Math.random()*.6,(tz-z)*1.8+rr()*.3,.6,.1,.2,.75,cW,cW2);if(Math.random()<.5)sp(SMK,tx,H(tx,tz)+.3,tz,rr()*.2,.7,rr()*.2,1.3,.2,.9,.5,cSt,cD)}});
 if(sm0)sm0.bl.forEach(b=>{if(b.oil&&b.hp>0&&b.pour>0){const x=W(b.x),z=W(b.y),fx=b.fo[0],fz=b.fo[1];b.of2=(b.of2||0)+34*dt;while(b.of2>=1){b.of2--;const out=Math.random()*2.8,lat=rr()*2.2,px=x+fx*out+fz*lat,pz=z+fz*out-fx*lat;
   sp(SMK,x+fx*.25+fz*rr()*.4,H(x,z)+1.3,z+fz*.25-fx*rr()*.4,(px-x)*.5,-1.2,(pz-z)*.5,.7,.07,.11,.9,cS,cS);if(Math.random()<.35)sp(EMB,px,H(px,pz)+.12,pz,rr()*.2,.6,rr()*.2,.6,.4,.1,.85,cF,cF2)}}});
 const stm=sm0&&sm0.storm&&(!sm0.over||replay)&&!G.noHaze;applyTod();SC.fog=stm?fogS:null;sun.intensity+=((stm?todSun*.75:todSun)-sun.intensity)*.05;if(stm){stA+=32*dt;while(stA>=1){stA--;sp(SMK,tgt.x+rr()*44-10,.6+Math.random()*5,tgt.z+rr()*34,10+Math.random()*4,0,3+Math.random()*2,2.2,.5,1.1,.16,cD,cD2)}}
 if(sm0)sm0.sq.forEach(q=>{if(q.hp>0&&q.mvg&&(q.t=="siege"||q.t=="ram")){const sg=q.t=="siege";q.tr=(q.tr||0)+(sg?30:18)*dt;const x=Wc(q.x),z=Wc(q.y),fx=Math.sin(q.fa),fz=Math.cos(q.fa),y=H(x,z),hz=sm0.storm&&!sm0.over&&!G.noHaze;
  while(q.tr>=1){q.tr--;const b=.7+Math.random()*.9;sp(TRL,x-fx*b+rr()*.6,y+.12,z-fz*b+rr()*.6,rr()*.3+WIND[0]*.3,.3+Math.random()*.3,rr()*.3+WIND[1]*.3,2.8,.3,sg?1.5:1.1,hz?.75:.5,cD,cD2);
   if(sg&&Math.random()<.5)sp(TRL,x-fx*.2+rr()*.5,y+1.4+Math.random()*1.4,z-fz*.2+rr()*.5,WIND[0]*.5,.5,WIND[1]*.5,2.2,.4,1.6,hz?.6:.35,cD,cE)}}});
 updP(SMK,dt);updP(EMB,dt);updP(TRL,dt);DB.forEach(d=>{if(d.l<=0)return;d.l-=dt;if(d.l<=0){d.m.visible=false;return}if(d.y>d.g+.03){d.vy-=9*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.m.rotation.x+=d.rx*dt;d.m.rotation.y+=d.ry*dt}else d.y=d.g+.03;d.m.position.set(d.x,d.y,d.z);if(d.l<1)d.m.scale.multiplyScalar(.96)})}
/* audio (synthesised) */
let AC=null,mute=false,NB=null,battleMixBus=null;const lastS={};
function syncAudioMix(){if(battleMixBus){const volume=mute?0:(window.MannaAudio?.effectsGain()??1);battleMixBus.gain.value=volume;}}
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();battleMixBus=AC.createGain();battleMixBus.connect(AC.destination);syncAudioMix()}catch(e){}}return AC}
snd=(k,v=1)=>{if(mute||!AC||(window.MannaAudio&&window.MannaAudio.effectsGain()<=0))return;const c=AC,now=c.currentTime;if(now-(lastS[k]||0)<({arrow:.12,clash:.16,crumble:.25,horn:1,rubble:.06}[k]||.1))return;lastS[k]=now;
 const g=c.createGain();g.connect(battleMixBus||c.destination);
 if(k=="horn"){[0,.5].forEach((o,i)=>{const os=c.createOscillator(),f=c.createBiquadFilter();os.type="sawtooth";os.frequency.value=i?233:175;f.type="lowpass";f.frequency.value=700;os.connect(f);f.connect(g);g.gain.setValueAtTime(0,now+o);g.gain.linearRampToValueAtTime(.16,now+o+.08);g.gain.exponentialRampToValueAtTime(.001,now+o+.8);os.start(now+o);os.stop(now+o+.85)});return}
 if(!NB){NB=c.createBuffer(1,c.sampleRate*1.5,c.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const o={arrow:["highpass",3500,.09,.05],clash:["bandpass",1400,.14,.08],crumble:["lowpass",420,1.2,.4],rubble:["lowpass",900,.12,.1]}[k];if(!o)return;
 const s=c.createBufferSource(),f=c.createBiquadFilter();s.buffer=NB;f.type=o[0];f.frequency.value=o[1];s.connect(f);f.connect(g);g.gain.setValueAtTime(o[3]*v,now);g.gain.exponentialRampToValueAtTime(.001,now+o[2]);s.start(now);s.stop(now+o[2])};
ev=(k,o)=>{if(k=="warn"){snd("horn");focusOn(Wc(o.x),Wc(o.y),2.8)}};
const arrM=[];for(let i=0;i<90;i++){const m=new THREE.Mesh(gB,M(0xf5e6b8));m.scale.set(.02,.02,.24);m.visible=false;SC.add(m);arrM.push(m)}
const dsp=[];for(let i=0;i<220;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:sprTex,transparent:true,depthWrite:false}));s.visible=false;SC.add(s);dsp.push(s)}
/* ---------- UI ---------- */
const unitPreviews = new Map();

function unitPreview(type){
  if (unitPreviews.has(type)) return unitPreviews.get(type);
  const scene = new THREE.Scene();
  // Clear to genuine alpha rather than painting a brown rectangle.
  scene.background = null;
  scene.add(new THREE.HemisphereLight(0xfff4dd,0xd0b38d,1.5));
  const light = new THREE.DirectionalLight(0xffe9c6,1.35);
  light.position.set(3,5,2);scene.add(light);
  const fill=new THREE.DirectionalLight(0xe5f1ff,.65);fill.position.set(-3,2,-3);scene.add(fill);
  const model = new THREE.Group();scene.add(model);
  const ownedMaterials=[];
  if (type === 'ram' || type === 'siege'){
    const equipment = mkSquad({t:type,side:G.mode==='attack'?'A':'D',hp:1,fa:0});
    model.add(equipment.ram || equipment.stw);
    equipment.tch.material.dispose();
  } else {
    // Generate the individual model's own geometry/material colours directly
    // instead of reading the live instanced mesh's reserved GPU slot.
    const previous=ni;ni=0;previewCapture=model;
    try {sold(0,0,0,-.35,type,G.mode==='attack'?'A':'D',0,0,false);}
    finally {previewCapture=null;ni=previous;}
    model.traverse(o=>{if(o.isMesh)ownedMaterials.push(o.material);});
  }
  if(type==='ladder'){
    // The army's icon adds the visible rails and rungs absent at tiny
    // battlefield scale; only the preview, not the simulated unit, changes.
    const ladder=new THREE.Group();model.add(ladder);ladder.position.set(.20,.03,.025);ladder.rotation.z=-.18;
    for(const x of [-.075,.075])B(ladder,.035,.58,.035,0xa87537,x,0,0);
    for(let n=0;n<7;n++)B(ladder,.16,.025,.032,0xd7ad6b,0,.05+n*.075,0);
  }
  const bounds = new THREE.Box3().setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.01,30);
  camera.position.copy(center).add(new THREE.Vector3(2,1.12,3));
  camera.lookAt(center);camera.updateMatrixWorld(true);
  let maxX=0,maxY=0;
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    const v=new THREE.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse);
    maxX=Math.max(maxX,Math.abs(v.x));maxY=Math.max(maxY,Math.abs(v.y));
  }
  const canvas = document.createElement('canvas');canvas.width=224;canvas.height=140;
  const aspect=canvas.width/canvas.height,extent=Math.max(.05,maxY,maxX/aspect)*1.13;
  camera.left=-extent*aspect;camera.right=extent*aspect;camera.top=extent;camera.bottom=-extent;camera.updateProjectionMatrix();
  const target = new THREE.WebGLRenderTarget(canvas.width,canvas.height,{format:THREE.RGBAFormat});
  const pixels=new Uint8Array(canvas.width*canvas.height*4),prior=R.getRenderTarget(),clear=R.getClearColor(new THREE.Color()).clone(),alpha=R.getClearAlpha();
  try{
    R.setRenderTarget(target);R.setClearColor(0x000000,0);R.clear(true,true,true);R.render(scene,camera);
    R.readRenderTargetPixels(target,0,0,canvas.width,canvas.height,pixels);
  }finally{
    R.setRenderTarget(prior);R.setClearColor(clear,alpha);target.dispose();ownedMaterials.forEach(m=>m.dispose());
  }
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(canvas.width,canvas.height),stride=canvas.width*4;
  for(let row=0;row<canvas.height;row++){
    const start=(canvas.height-1-row)*stride;
    image.data.set(pixels.subarray(start,start+stride),row*stride);
  }
  ctx.putImageData(image,0,0);unitPreviews.set(type,canvas);return canvas;
}

function warningRange(b,s){
  if(Number.isFinite(b.staffed)&&b.staffed<=0)return 0;
  const r=Number.isFinite(b.range)?b.range:(b.sentry?5:WRat(b.lv,b.x,b.y));
  return r*(s.storm?.6:1);
}
function protectiveRange(b){
  const r=Number.isFinite(b.range)?b.range:(b.sentry?5:FR(b.lv));
  return b.sentry?Math.min(r,2.1+.45*b.lv):Math.min(r,FR(b.lv));
}
function postPower(b){
  if(Number.isFinite(b.staffed)){
    if(b.staffed<=0)return 0;
    return Math.max(0,b.strength||0)*(2.3+1.8*Math.min(b.staffed,b.capacity||100)/100)*Math.max(0,b.hp/Math.max(1,b.max));
  }
  return b.sentry?0:45+10*(b.stone?2:b.lv);
}
function raidFieldStats(s){
  const live=s.bl.filter(b=>!b.dead&&b.hp>0);
  const assets=live.reduce((sum,b)=>sum+(b.loot||0),0),total=Math.max(0,s.total||0);
  const secured=total?Math.min(100,Math.max(0,Math.round(assets/total*100))):100;
  const posts=live.filter(b=>b.t==='tower'||b.sentry), staffed=posts.filter(b=>b.staffed>0);
  const companies=Math.floor(staffed.reduce((sum,b)=>sum+b.staffed,0)/100);
  return {secured,posts:posts.length,staffed:staffed.length,companies,wave:(s.wt||0)-(s.waves?.length||0),waves:s.wt||0,warning:s.warn!=null,contact:!!s.contact,lead:s.warn==null?null:Math.max(0,Math.round((s.contact||s.t)-s.warn)),ruins:s.bl.filter(b=>b.dead&&!b.exposedStock&&!b.campCentre&&b.t!=='spikes'&&b.t!=='firebreak').length,damaged:live.filter(b=>b.hp<b.max*.99&&!b.exposedStock&&!b.campCentre&&b.t!=='spikes'&&b.t!=='firebreak').length};
}
function raidDashboardHTML(s){
  const d=raidFieldStats(s),exposed=typeof opts!=='undefined'&&opts?.raidApproach?.length,phase=!s.go?t('Prepare the watch'):d.contact?t('Raiders at the camp'):d.warning?t('Early warning — reserves mobilising'):t('Watching the approaches');
  const alarm=typeof opts!=='undefined'&&opts?.alarm;
  const source=(alarm&&Number.isFinite(alarm.distance)?'<small>'+t('Camp alarm: raiders spotted {n} metres away.',{n:Math.round(alarm.distance*10)})+'</small>':'')+(typeof opts!=='undefined'&&opts?.remotePosts>0?'<small>'+t('{n} watch posts outside this surveyed field',{n:opts.remotePosts})+'</small>':'');
  return '<section class="sg-raid-dash"><b>'+phase+'</b>'+source+'<span>'+t(exposed?'Exposed grain and flocks secured: {p}%':'Grain and flocks secured: {p}%',{p:d.secured})+'</span><div class="sg-raid-meter" role="progressbar" aria-label="'+t('Grain and flocks secured')+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+d.secured+'"><i style="width:'+d.secured+'%"></i></div><div class="sg-raid-grid">'+
    '<div><small>'+t('Raid waves')+'</small><b>'+d.wave+'/'+d.waves+'</b></div><div><small>'+t('Staffed posts')+'</small><b>'+d.staffed+'/'+d.posts+'</b></div><div><small>'+t('Stationed clans')+'</small><b>'+d.companies+'</b></div><div><small>'+t('Reserve points')+'</small><b>'+Math.floor(s.res||0)+'</b></div><div><small>'+t('Ruins / damaged')+'</small><b>'+d.ruins+' / '+d.damaged+'</b></div><div><small>'+t('Warning lead')+'</small><b>'+(d.lead==null?'—':t('{n}s',{n:d.lead}))+'</b></div></div><div class="sg-raid-legend"><span class="warning">'+t('Gold: warning range')+'</span><span class="protect">'+t('Teal: active protection')+'</span></div></section>';
}

function renderBattleOrders(panel,s){
  const defending = s.mode === 'defend';
  const unitTypes = defending ? ['sword','spear','archer','water'] : ['sword','spear','archer','ram','ladder','siege'];
  const deployed = s.sq.filter(q => isAllied(q.side) && q.hp > 0).length;
  const objective = t(opts.outpost || opts.rec ? 'chief’s tent' : 'keep');
  const available = deploymentAvailability(s,unitTypes);
  if(G.tool && available[G.tool])G.tool=null;
  const selected = T[G.tool];
  const blocked = unitTypes.every(type=>available[type]);
  const orders = G.sel && G.sel.hp > 0
    ? `<div class="row"><button data-s2="hold">${t('Hold')}</button><button data-s2="charge">${t('Charge')}</button>
      ${G.sel.t === 'archer' ? `<button data-s2="fire">${t('Squad fire arrows: {x}',{x:t(G.sel.fire ? 'on' : 'off')})}</button>` : ''}
      ${defending ? `<button data-s2="back">${t('Fall back')}</button>` : ''}</div>`
    : '';
  const focus = panel.contains(document.activeElement) ? document.activeElement.dataset.t || document.activeElement.dataset.a : '';
  const scroll = panel.querySelector(".sg-orders-body")?.scrollTop || 0;
  panel.innerHTML = `<header class="sg-orders-header"><div class="sg-kicker">${defending ? t('Camp defense') : t('War council')} · ${s.go ? t('Battle') : t('Deployment')}</div>
    <h3>${t(opts.title || NAMES[G.city])}</h3><small>${opts.subtitle ? t(opts.subtitle) : ''}</small></header>
    <div class="sg-orders-body"><p class="sg-instruction">${defending ? (s.go
      ? t('Hold the grain stores and flock pens. Send reserves when the watch spots raiders.')
      : blocked ? t('No squads available to deploy. Sound the horn to watch the raid.') : t('Choose a squad, then click a gold tile near the camp or a defense. Sound the horn when ready.'))
      : s.go ? t('Destroy the {x}. Select a squad to issue orders.', { x: objective }) :
      t('Choose a unit, then place it on a marked gold tile. Green confirms placement; red means unavailable. Deploy at least one squad, then sound the trumpet to attack the {x}.', { x: objective })}</p>
    <b id="sgReserve">${t('Army points {n} · {d} squads on field', { n: Math.floor(s.res), d: deployed })}</b>
    ${defending?'<div id="sgRaidDash">'+raidDashboardHTML(s)+'</div>':''}
    <div class="sg-roster" role="group" aria-label="${t('Troops to deploy')}">${unitTypes.map(type =>
      `<button class="sg-unit ${G.tool === type ? 'on' : ''}" type="button" data-t="${type}" aria-pressed="${G.tool === type}" ${available[type]?'disabled':''} title="${t(T[type].i)}">
      <img width="224" height="140" alt="" aria-hidden="true" src="assets/graphics/ui/siege-units/${defending?'defend':'attack'}-${type}.png"><b>${t(T[type].n)}</b><span>${T[type].c} ${t("points")}</span><span class="sg-unit-reason"${available[type]?'':' hidden'}>${available[type]}</span></button>`).join('')}</div>
    <small id="sgUnitHint">${selected ? t(selected.i) : blocked ? t('No squads available to deploy.') : t('Select a gold entry tile after choosing a unit.')}</small>
    ${orders}
    </div>
    <div class="sg-actions${!s.go?' sg-deploy-actions':''}">${!s.go
      ? `<button class="go sg-horn" type="button" data-a="launch" ${defending||deployed ? '' : 'disabled'}><svg viewBox="0 0 32 32" aria-hidden="true" fill="none"><path d="M5 20c5 1 10-1 14-6 2.5-3 3.7-6 3.8-9l5.7 2.4c-1 6-3.9 10.9-8.3 14.2C15.6 25 9 25.5 4 23z" fill="currentColor" opacity=".85"/><path d="m22.6 5 5.9 2.4M4 19.5l-1 4.3M24.5 16.1l4.4.5M26 12l3.1-1.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M7 21.5c6.2-.2 10.9-3 14.1-7.2" stroke="#ffe7a3" stroke-width="1.2" stroke-linecap="round"/></svg><span>${t('Sound the horn')}</span></button><button data-a="retreat">${t('Return to camp')}</button>`
      : `<button class="sg-live-control" data-a="pause">${s.paused ? t('Resume') : t('Pause')}</button><button class="sg-live-control" data-a="speed">${t('Speed ×{n}', { n: G.spd })}</button>${s.mode === 'attack' ? `<button data-a="retreat">${t('Retreat')}</button>` : ''}`}</div>`;
  panel.querySelector(".sg-orders-body").scrollTop = scroll;
  if (focus) panel.querySelector(`[data-t="${focus}"],[data-a="${focus}"]`)?.focus({preventScroll:true});
}

function battleOutcomeHTML(report,res){
  // Standalone fixtures have no campaign stores; never invent a supply award.
  const unavailable=!!report?.unavailable;if(unavailable)report=null;
  const fmt=n=>Math.max(0,Math.round(Number(n)||0)).toLocaleString(document.documentElement.lang||'en');
  const row=(label,amount,sign='')=>'<div class="sg-outcome-row"><dt>'+t(label)+'</dt><dd>'+(amount?sign:'')+fmt(amount)+'</dd></div>';
  const group=(title,values,loss=false,note='')=>'<section class="sg-outcome-group'+(loss?' sg-outcome-loss':'')+'"><h4>'+t(title)+'</h4><dl>'+
    row('Manna',values.manna,loss?'−':'+')+row('Silver',values.silver,loss?'−':'+')+row('Flocks',values.flocks,loss?'−':'+')+'</dl>'+
    (note?'<small class="sg-outcome-note">'+note+'</small>':'')+'</section>';
  let html='<div class="sg-outcome-report">';
  if(res.mode==='defend'){
    const saved=Math.min(100,Math.max(0,Number(res.savedPct)||0));
    const summary=res.tactical||{};
    html+='<section class="sg-outcome-group"><h4>'+t('Raid report')+'</h4><p>'+t(res.exposure!=null?'Exposed grain and flocks secured: {p}%':'Grain and flocks secured: {p}%',{p:saved})+'</p><div class="sg-raid-meter" role="progressbar" aria-label="'+t('Grain and flocks secured')+'" aria-valuenow="'+saved+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+saved+'%"></i></div><dl>'+
      row('Raid duration (seconds)',res.seconds)+(summary.hadContact?row('Warning lead (seconds)',summary.warningLead):'<small class="sg-outcome-note">'+t(summary.hadWarning?'Raiders were intercepted before reaching the camp.':'No early warning was recorded.')+'</small>')+row('Raid waves faced',summary.waves)+row('Raider squads escaped',summary.escaped)+row('Raider squads stopped',summary.stopped)+
      row('Structures destroyed',res.structuresLost)+row('Tents destroyed',summary.tentsDestroyed)+row('Flock pens destroyed',summary.pensDestroyed)+row('Grain stores destroyed',summary.storesDestroyed)+row('Tents still burning',summary.tentsBurning)+row('Structures damaged',summary.damaged)+row('Defense posts destroyed',summary.postsDestroyed)+row('Defense posts damaged',summary.postsDamaged)+'</dl></section>';
  }else if(res.mode==='attack'){
    html+='<section class="sg-outcome-group"><h4>'+t('Battle report')+'</h4><dl>'+row('Raid duration (seconds)',res.seconds)+row('Structures destroyed',res.structuresLost)+row('Enemy squads routed',res.enemySquadsLost)+'</dl></section>';
  }
  if(report){
    if(report.kind==='named'){
      const split=report.silverSplit;
      html+=group('Raid supplies gained',report.gained,false,split?t('{camp} silver to camp · {tribes} silver to tribes',{camp:fmt(split.camp),tribes:fmt(split.tribes)}):'');
    }else if(report.kind==='recovery')html+=group('Supplies recovered',report.recovered);
    else{
      html+=group('Supplies lost',report.lost,true);
      if(report.priorLoss&&Object.values(report.priorLoss).some(n=>n>0))html+=group('Already lost at the alarm (included above)',report.priorLoss,true);
      if(report.kind==='perimeter')html+=group('Supplies recovered',report.recovered);
      if(report.recoverable)html+=group('Recoverable from the raider camp',report.recoverable,false,t('Burned or scattered stores cannot be reclaimed.'));
    }
  }
  const fallen=report?.soulsLost??((res.playerSquadsLost||0)*(res.menPerSquad||0));
  html+='<section class="sg-outcome-group sg-outcome-loss"><h4>'+t('Losses of Israel')+'</h4><dl>'+row('Souls lost',fallen,'−')+'</dl></section>';
  if(report)html+='<small class="sg-outcome-note">'+t('These results are applied when you return to camp.')+'</small>';
  else if(unavailable)html+='<small class="sg-outcome-note">'+t('Campaign results will be settled when you return to camp.')+'</small>';
  return html+'</div>';
}
function ui(){
 const p=$("pn"),s=G.sim,tb=(k,l)=>`<button data-t="${k}" class="${G.tool==k?"on":""}">${l}</button>`;
 if (s && !s.over){renderBattleOrders(p,s);return}
 if (s?.over){
   const won = !!(s.result && s.result.win);
   const verdict = s.mode === 'defend'
     ? (won ? t('The defense held.') : t('The defense failed.'))
     : (won ? t('The attack succeeded.') : t('The attack failed.'));
   p.innerHTML=`<header class="sg-orders-header"><h3>${won ? t('Victory') : t('Defeat')}</h3></header>
     <div class="sg-orders-body"><div class="${won ? 'sg-victory' : 'sg-defeat'}" role="alert"><p class="sg-verdict"></p><p class="sg-blurb"></p></div>${battleOutcomeHTML(s.result?.campaignReport,s.result||{})}</div>
     <small>${t('Watch the field — the battle stays open until you return to camp.')}</small>
     <div class="sg-actions">${battleFrames.length>1?'<button type="button" data-a="replay">'+t('Replay battle')+'</button>':''}<button class="go" data-a="done">${t('Return to camp')}</button></div>`;
   p.querySelector('.sg-verdict').textContent = noEmo(verdict);
   p.querySelector('.sg-blurb').textContent = noEmo(s.txt || (won ? t('The field is yours.') : t('Your forces were defeated.')));
   return;
 }
 let h="";
 if(G.mode=="defend"&&!s){const sp=spent();h+=`<h3>${t('Day {n} — build your camp', { n: G.day })}</h3><div>${t('Budget {a} / {b}', { a: '$'+sp, b: '$'+G.BUD })}</div><div class="bar"><i style="width:${Math.min(100,100*sp/G.BUD)}%"></i></div><div class="row">`+["wall","tower","granary","pen","tent","firebreak"].map(k=>tb(k,t(DN[k])+(k=="tower"||k=="tent"?"":" $"+S[k].cost))).join("")+tb("erase",t("Erase"))+`</div>`+
  (G.tool=="tower"?`<div class="row">${[1,2,3,4].map(l=>`<button data-l="${l}" class="${G.tl==l?"on":""}">${t('Height {n} · ${c} · warns {w} tiles', { n: l, c: '$'+TCOST[l], w: WR(l) })}</button>`).join("")}</div>`:"")+(G.tool=="tent"?`<div class="row">${[1,2,3].map(l=>`<button data-ts="${l}" class="${G.ts==l?"on":""}">${t('{size} ${c} · +{r}/s', { size: t(TENTN[l]), c: TENTC[l], r: TENTR[l] })}</button>`).join("")}</div>`:"")+`<small>${S[G.tool]?t(S[G.tool].i):t("Click a building or ruin to clear it.")}</small>

  <small>${t('<b>Goal:</b> your camp is just tents, sentry posts, watch towers, grain stores and flock pens. Stop raiders stealing flocks and grain. The wind arrow (top right) shows today’s wind: fire spreads downwind, so leave a gap between tents and fill it with a firebreak, and bring water carriers. tents come in three sizes and house your troops (bigger tents = faster muster and a bigger reserve). With the tower tool: gold ring = early-warning radius, red ring = arrow range. Troops only muster once a tower spots raiders, so earlier warning means more troops at contact, and more keep arriving the longer the fight lasts.')}</small>`}
 p.innerHTML=`<div class="sg-orders-body">${h}</div>`;}
$("pn").onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;const d=b.dataset,s=G.sim;
 if(d.a==="replay"){startBattleReplay();return}
 if(replay)return;
 if(d.t){if(s&&deploymentAvailability(s,[d.t])[d.t])return;G.tool=d.t;G.sel=null}
 if(d.s2&&G.sel){const q=G.sel;if(q.side=="D"){q.st=d.s2;if(d.s2=="back"){q.hx=CX+.5+(Math.random()-.5)*3;q.hy=CY+1.5+Math.random()*2}if(d.s2=="hold"){q.hx=q.x;q.hy=q.y}}else if(d.s2=="fire")q.fire=!q.fire;else{q.adv=d.s2=="charge";q.ot=null}}if(d.l)G.tl=+d.l;if(d.ts)G.ts=+d.ts;
 if(d.a=="raid")runHostRaid();
   if(d.a=="done"){finish(s.result);return}if(d.a=="retreat"){if(!s.go){finish(null);return}if(!s.over)endBattle("retreat");return}
   if(d.a==="launch"&&s.mode==="defend"){s.go=true;say(t("The horn sounds. Hold the camp."));}
   if(d.a=="launch"&&s.mode==="attack"&&s.sq.some(q=>q.side==="A"&&q.hp>0)){s.go=true;s.sq.forEach(q=>{if(q.side==="A"){q.adv=true;q.ot=null}})}if(d.a=="fireall"){const on=!s.fireAll;s.fireAll=on;s.sq.forEach(q=>{if(isAllied(q.side)&&q.t=="archer")q.fire=on})}if(d.a=="adv"){s.go=true;s.sq.forEach(q=>{if(q.side=="A"){q.adv=true;q.ot=null}})}if(d.a=="pause"){s.paused=!s.paused;if(!s.paused)s.contactPaused=false}if(d.a=="speed")G.spd=G.spd%3+1;ui()};
$("rl").onclick=()=>yawT-=PI/4;$("rr").onclick=()=>yawT+=PI/4;$("zi").onclick=()=>{zoom=Math.min(5,zoom*1.2);proj()};$("zo").onclick=()=>{zoom=Math.max(.45,zoom/1.2);proj()};
addEventListener("keydown",e=>{if(!running||e.target.closest?.("button,input,select"))return;if(e.key=="q")yawT-=PI/4;if(e.key=="e")yawT+=PI/4;if(e.key==" "&&G.sim&&G.sim.go&&!G.sim.over){G.sim.paused=!G.sim.paused;if(!G.sim.paused)G.sim.contactPaused=false;ui();e.preventDefault()}});
R.domElement.addEventListener("wheel",e=>{zoom=Math.max(.45,Math.min(5,zoom*(e.deltaY<0?1.1:.9)));proj();e.preventDefault()},{passive:false});
const ray=new THREE.Raycaster(),pl=new THREE.Plane(new THREE.Vector3(0,1,0),0),v3=new THREE.Vector3();
function ground(e){const st=document.getElementById("sgStage"),rc=st?st.getBoundingClientRect():{},w=rc.width||innerWidth,h=rc.height||innerHeight;ray.setFromCamera(new THREE.Vector2((e.clientX-(rc.left||0))/w*2-1,-((e.clientY-(rc.top||0))/h)*2+1),CAM);const hp=terrainHit(ray.ray);return hp?[hp.x+N/2,hp.z+N/2]:null}
let dn=null,pz0=0;const ptr=new Map(),pd=()=>{const a=[...ptr.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)},clearPtr=()=>{ptr.clear();dn=null;pz0=0};
R.domElement.addEventListener("pointerdown",e=>{ac();if(AC&&AC.state=="suspended")AC.resume();
 if(e.pointerType=="mouse"){ptr.clear();dn={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,mv:0,b:e.button,tp:0};return}
 const now=performance.now();ptr.forEach((v,k)=>{if(now-v.t>4000)ptr.delete(k)});ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,t:now});
 if(ptr.size==1)dn={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,mv:0,b:0,tp:1};else{if(dn)dn.mv=1;pz0=pd()}});
addEventListener("pointermove",e=>{if(!running)return;G.hov=e.target===R.domElement?ground(e):null;if(e.pointerType!="mouse"&&ptr.has(e.pointerId))ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,t:performance.now()});
 if(ptr.size>=2){const d=pd();if(pz0>0){zoom=Math.max(.45,Math.min(5,zoom*d/pz0));proj()}pz0=d;return}
 if(!dn)return;if(Math.hypot(e.clientX-dn.x,e.clientY-dn.y)>(dn.tp?14:6))dn.mv=1;
 if(dn.mv){if(replay)replay.follow=false;userMoved=6;const sc=2*CAM.top/document.getElementById("sgStage").clientHeight,dx=e.clientX-dn.lx,dy=e.clientY-dn.ly,rx=Math.sin(yaw),rz=-Math.cos(yaw),fx=-Math.cos(yaw),fz=-Math.sin(yaw);tgt.x+=-dx*rx*sc+dy*fx*sc*1.22;tgt.z+=-dx*rz*sc+dy*fz*sc*1.22}dn.lx=e.clientX;dn.ly=e.clientY});
const pu=e=>{const mouse=e.pointerType=="mouse",was=ptr.size;if(!mouse)ptr.delete(e.pointerId);
 if(dn&&!dn.mv&&dn.b!=1&&(mouse||was==1)&&e.type=="pointerup"&&e.target===R.domElement){const g=ground(e);if(g)act(g,dn.b==2)}
 if(mouse||!ptr.size)dn=null;pz0=0};
addEventListener("pointerup",pu);addEventListener("pointercancel",pu);addEventListener("blur",clearPtr);document.addEventListener("visibilitychange",clearPtr);
function syncViewToggles(){
  $("mt").setAttribute("aria-pressed", String(!mute));
}
$("sgRecenter").onclick=()=>{if(replay){replay.follow=false;}tgt.x=tgt.z=0;zoom=1;yawT=PI/4;focus=null;userMoved=4;proj()};
$("mt").onclick=()=>{mute=!mute;ac();syncAudioMix();syncViewToggles()};
$("pt").onclick=()=>{const hidden=$("siegeOverlay").classList.toggle("panel-closed");$("pt").textContent=hidden?t("Show orders"):t("Hide orders");proj()};
R.domElement.addEventListener("pointerleave",()=>{G.hov=null;});
R.domElement.addEventListener("contextmenu",e=>e.preventDefault());
let toastT=0;function toast(m){const t=$("toast");t.textContent=m;t.style.display="block";toastT=2.8;positionDeploymentNotices()}
function whyBuild(x,y){if(!CUR)return"";if(CUR.gtype[x][y]==2)return"You can’t build on water.";if(CUR.occ[x][y])return"A tree or rock is in the way.";if(CUR.FD[x][y]>=.55)return"The ground is too steep here.";return"Can’t build there."}
function act([fx,fy],erase){if(replay)return;const x=Math.floor(fx),y=Math.floor(fy),s=G.sim;if(x<0||y<0||x>=N||y>=N)return;
 if(!s){let o=G.mine.find(b=>b.x==x&&b.y==y);if(o&&o.dead){G.mine.splice(G.mine.indexOf(o),1);o=null;toast(t("Ruins cleared."));if(erase||G.tool=="erase"){ui();return}}
  if(erase||G.tool=="erase"){if(o&&o.t!="palace")G.mine.splice(G.mine.indexOf(o),1);else if(o)toast(t("The chief’s tent can’t be removed."));else toast(t("Nothing to erase here."))}
  else if((G.tool=="tower"||G.tool=="tent")&&o&&o.t==G.tool){const lv=G.tool=="tower"?G.tl:G.ts,C0=G.tool=="tower"?TCOST:TENTC;
   if(o.lv>=lv)toast(t("Pick a bigger size to upgrade this {x}.",{x:(G.tool=="tower"?t("tower"):t("tent"))}));else if(spent()-C0[o.lv]+C0[lv]>G.BUD)toast(t("Not enough budget to upgrade ({n} short).",{n:"$"+(spent()-C0[o.lv]+C0[lv]-G.BUD)}));else{o.lv=lv;o.hp=o.max=mhp(o.t,lv)}}
  else if(o)toast(t("That tile is occupied. Use Erase to clear it."));
  else if(!S[G.tool])toast(t("Pick something to build from the panel."));
  else if(!okBuild(x,y))toast(t(whyBuild(x,y)));
  else{const lv=G.tool=="tower"?G.tl:G.tool=="tent"?G.ts:1,c=G.tool=="tower"?TCOST[lv]:G.tool=="tent"?TENTC[lv]:S[G.tool].cost;if(spent()+c>G.BUD)toast(t("Not enough budget: ${a} needed, ${b} left.",{a:"$"+c,b:"$"+Math.max(0,G.BUD-spent())}));else G.mine.push(mkb(G.tool,x,y,lv))}
  ui();return}
 if(s.over)return;const side=G.mode=="defend"?"D":"A";let n=null,m=T[G.tool]?.4:.9;s.sq.forEach(q=>{const k=Math.hypot(q.x-fx,q.y-fy);if(q.side==side&&k<m){m=k;n=q}});
 if(n&&!erase){G.sel=n;G.tool=null;ui();return}if(erase){G.sel=null;ui();return}
 if(G.sel&&G.sel.hp>0&&!T[G.tool]){const q=G.sel;q.hx=x+.5;q.hy=y+.5;if(side=="D")q.st="guard";if(side=="A"){q.adv=false;q.ot=[x,y];q.of=fld(s,x,y)}ui();return}
 const c=T[G.tool];if(!c){toast(t("Pick a troop type from the panel to deploy, or click a squad to give it orders."));return}
 const issue=deploymentBudgetIssue(s,c);
 if(issue){toast(issue);return}
 if(!okTile(x,y)){toast(G.mode=="attack"?t("Deploy on a clear gold entry tile."):t("Deploy on a clear gold tile near the camp or a defense."));return}
 const q=mkq(side,G.tool,x+.5,y+.5,G.mps);if(side=="A"){q.adv=false}if(q.t=="archer"&&s.fireAll)q.fire=true;s.sq.push(q);s.hostSent=(s.hostSent||0)+G.mps;s.res-=c.c;toastT=0;$("toast").style.display="none";ui()}
const okTile=(x,y)=>{
  const s=G.sim;
  if(!s||s.over||!inG(x,y)||!cellOK(x,y)||!reachOK(x,y)||CUR?.occ[x][y]) return false;
  if(s.bl.some(b=>!b.dead&&b.x===x&&b.y===y) ||
    s.sq.some(q=>q.hp>0&&Math.floor(q.x)===x&&Math.floor(q.y)===y)) return false;
  if(s.mode==="attack") return attackEntry(x,y) && s.pf[x+y*N]<1e9;
  return Math.hypot(x-CX,y-CY)<=6 || s.bl.some(b=>b.hp>0&&(b.sentry||b.t==="tower")&&Math.hypot(x-b.x,y-b.y)<=4);
};
function deploymentBudgetIssue(s,c){
  if(!s||!c)return t('Select a troop type from the orders.');
  if(Number.isFinite(opts?.muster?.total)){
    if((s.hostSent||0)+G.mps>opts.muster.total)return t("All committed fighting men have been deployed.");
  }
  if(s.res<c.c)return s.mode==="defend"?t("Not enough defenders mustered yet ({n} ready). The reserve in camp grows while the watch holds.",{n:Math.floor(s.res)}):t("Not enough army budget ({n} points left).",{n:Math.floor(s.res)});
  return '';
}
function deploymentAvailability(s,types){
  const issues=Object.fromEntries(types.map(type=>{
    const unit=T[type],issue=deploymentBudgetIssue(s,unit);
    if(!issue)return [type,''];
    if(Number.isFinite(opts?.muster?.total)&&(s.hostSent||0)+G.mps>opts.muster.total)return [type,t(opts.muster.total===0?'No clans assigned.':'All assigned clans deployed.')];
    if(unit&&s.res<unit.c)return [type,t('Need {n} more points.',{n:Math.ceil(unit.c-s.res)})];
    return [type,issue];
  }));
  if(types.some(type=>!issues[type])){
    let clear=false;
    for(let x=0;x<N&&!clear;x++)for(let y=0;y<N;y++)if(okTile(x,y)){clear=true;break}
    if(!clear)for(const type of types)if(!issues[type])issues[type]=t('No clear deployment tiles.');
  }
  return issues;
}
function syncDeploymentAvailability(s){
  if(!s||s.over||replay)return;
  const cards=[...$('pn').querySelectorAll('.sg-unit[data-t]')];
  if(!cards.length)return;
  const issues=deploymentAvailability(s,cards.map(card=>card.dataset.t));
  if(G.tool&&issues[G.tool])G.tool=null;
  const hint=$('sgUnitHint');
  const message=T[G.tool]?t(T[G.tool].i):cards.every(card=>issues[card.dataset.t])?t('No squads available to deploy.'):t('Select a gold entry tile after choosing a unit.');
  if(hint&&hint.textContent!==message)hint.textContent=message;
  for(const card of cards){
    const issue=issues[card.dataset.t],selected=G.tool===card.dataset.t;
    if(card.disabled!==!!issue)card.disabled=!!issue;
    card.classList.toggle('on',selected);
    if(card.getAttribute('aria-pressed')!==String(selected))card.setAttribute('aria-pressed',String(selected));
    const reason=card.querySelector('.sg-unit-reason');
    if(reason.textContent!==issue)reason.textContent=issue;
    reason.hidden=!issue;
  }
}
function conformDeploymentMesh(mesh,x,y,lift){
  const key=[fieldRevision,x,y,lift].join(':');if(mesh.userData.surfaceKey===key)return;
  mesh.userData.surfaceKey=key;mesh.position.set(W(x),0,W(y));
  const pos=mesh.geometry.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,H(mesh.position.x+pos.getX(i),mesh.position.z+pos.getZ(i))+lift);
  pos.needsUpdate=true;mesh.geometry.computeBoundingSphere();
}
function positionDeploymentNotices(){
  const guide=$('sgDeployGuide'),banner=$('bn'),toastEl=$('toast');
  if(guide.hidden){banner.style.top='';toastEl.style.top='';return;}
  let top=Math.ceil(guide.getBoundingClientRect().bottom)+7;
  if(banner.style.display==='block'){banner.style.top=top+'px';top+=banner.offsetHeight+6;}
  if(toastEl.style.display==='block')toastEl.style.top=top+'px';
}
function updateDeploymentGuide(s,h){
  const guide=$('sgDeployGuide');
  // The stage instruction remains visible even when the orders are hidden.
  const active=!!(s&&!s.over&&s.mode==='attack'&&(!s.go||T[G.tool]));
  guide.hidden=!active;if(!active)return;
  const unit=T[G.tool],issue=deploymentBudgetIssue(s,unit);
  const title=t('Troop placement area');
  let status=issue||t('Place {unit} on the marked gold tiles.',{unit:t(unit.n)}),validity=issue?'invalid':'neutral';
  if(h&&unit&&!issue){
    const x=Math.floor(h[0]),y=Math.floor(h[1]),valid=okTile(x,y);
    status=valid?t('Place {unit} here.',{unit:t(unit.n)}):t('Choose a marked gold tile.');
    validity=valid?'valid':'invalid';
  }
  if($('sgDeployTitle').textContent!==title)$('sgDeployTitle').textContent=title;
  if($('sgDeployStatus').textContent!==status)$('sgDeployStatus').textContent=status;
  if(guide.dataset.validity!==validity)guide.dataset.validity=validity;
}
/* ---------- loop ---------- */
function updateBattleHud(sim){
  const status = $("sgStat"), feed = $("sgLog"), reserve = $("sgReserve");
  const dash=$("sgRaidDash");if(dash&&sim?.mode==='defend'){const html=raidDashboardHTML(sim);if(dash.dataset.html!==html){dash.dataset.html=html;dash.innerHTML=html}}
  let summary = "";
  if(replay)summary=t("Battle replay")+" · "+replayClock(replay.time);
  else if (sim?.over) summary = t(sim.result?.win ? "Battle won" : "Battle lost");
  else if (sim){
    const friendly = sim.sq.filter(q => q.hp > 0 && isAllied(q.side)).length;
    const enemy = sim.sq.filter(q => q.hp > 0 && !isAllied(q.side)).length;
    if (reserve){
      const text = t('Army points {n} · {d} squads on field', { n: Math.floor(sim.res), d: friendly });
      if (reserve.textContent !== text) reserve.textContent = text;
    }
    if (!sim.go) summary = t(sim.mode === "defend" ? "Deploy the watch" : "Deploy your army");
    else {
      summary = `${t(sim.paused ? "Paused" : "Battle")} ${Math.max(0, Math.ceil(BATTLE_LIMIT - sim.t))}${t("s left · Your squads {a} · {b} {c}", { a: friendly, b: t(sim.mode === "defend" ? "Raiders" : "Enemy defenders"), c: enemy })}`;
      if (sim.mode === "defend"){
        const saved = Math.round(100 * sim.bl.reduce((total,b) => total + (b.loot || 0),0) / Math.max(1,sim.total));
        summary += t(' · Wave {a}/{b} · Stores {p}%',{a:sim.wt-sim.waves.length,b:sim.wt,p:saved}) + (sim.storm ? t(" · Sandstorm") : "");
      }
    }
  }
  if (status.textContent !== summary) status.textContent = summary;
  status.hidden = !summary;
  const recent = sim ? sim.log.slice(0,5) : [];
  const key = recent.join("\n");
  if (feed.dataset.events === key) return;
  feed.dataset.events = key;
  feed.replaceChildren(...recent.map(text => {
    const item = document.createElement("li");
    item.textContent = text;
    return item;
  }));
}
const clk=new THREE.Clock();let acc=0;
// The warning/protection rings follow the actual sampled terrain rather
// than disappear through a ridge or float from the watchtower platform.
function conformRangeRing(mesh,x,z,r){
  const geometry=mesh.geometry, key=[fieldRevision,x,z,r].join(':');
  if(geometry.userData.rangeKey===key)return;
  geometry.userData.rangeKey=key;
  const pos=geometry.attributes.position,base=H(x,z);
  for(let i=0;i<pos.count;i++)pos.setY(i,H(x+pos.getX(i)*r,z+pos.getZ(i)*r)-base);
  pos.needsUpdate=true;geometry.computeBoundingSphere();
}
function clearReplayVisuals(){
 qents.forEach(e=>gm.remove(e.g));qents.clear();
 ents.forEach(e=>e.g.parent?.remove(e.g));ents.clear();
 DYING.forEach(d=>gm.remove(d.g));DYING.length=0;
 WRK.forEach(w=>WG.remove(w.g));WRK.length=0;WSIM=null;EM.length=0;
 CBP.forEach(m=>{m.visible=false;m.userData.u=0});
 for(const pool of [SMK,EMB,TRL])for(const item of pool.a){item.l=0;item.s.visible=false;}
 DB.forEach(item=>{item.l=0;item.m.visible=false});
 shake=0;slow=1;slowT=0;
}
const replayClock=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
function syncReplayControls(){
 if(!replay)return;const duration=battleFrames[battleFrames.length-1].t;
 $('sgReplaySeek').max=String(duration);$('sgReplaySeek').value=String(replay.time);
 $('sgReplayTime').textContent=replayClock(replay.time)+' / '+replayClock(duration);
 $('sgReplayPlay').textContent=t(replay.playing?'Pause':'Resume');
 $('sgReplayPlay').setAttribute('aria-label',t(replay.playing?'Pause replay':'Resume replay'));
}
function replayFocusPoint(s){
 const friendly=s.sq.filter(q=>q.hp>0&&isAllied(q.side)),enemy=s.sq.filter(q=>q.hp>0&&!isAllied(q.side));
 let pair=null,dist=Infinity;
 for(const a of friendly)for(const b of enemy){const d=Math.hypot(a.x-b.x,a.y-b.y);if(d<dist){dist=d;pair=[a,b]}}
 if(pair){const [a,b]=pair;return {x:Wc(a.x+(b.x-a.x)*.5),z:Wc(a.y+(b.y-a.y)*.5)}}
 const q=(friendly.length?friendly:enemy).find(q=>q.busy)||(friendly.length?friendly:enemy)[0];
 return q?{x:Wc(q.x),z:Wc(q.y)}:{x:0,z:0};
}
function focusBattleReplay(){
 if(!replay)return;replay.follow=true;zoom=3.2;focus=null;userMoved=0;
 const p=replayFocusPoint(G.sim);tgt.x=p.x;tgt.z=p.z;proj();
}
function applyReplayFrame(time,reset=false){
 if(!replay)return;
 if(reset){clearReplayVisuals();replay.buildings.clear();replay.squads.clear();G.sim.fl=[];replay.index=0;}
 const frames=battleFrames;
 while(replay.index+1<frames.length&&frames[replay.index+1].t<=time)replay.index++;
 while(replay.index>0&&frames[replay.index].t>time)replay.index--;
 const a=frames[replay.index],b=frames[Math.min(frames.length-1,replay.index+1)];
 const frac=b.t>a.t?Math.max(0,Math.min(1,(time-a.t)/(b.t-a.t))):0;
 const copy=(entries,map,nextEntries,interpolate)=>{
  const next=new Map(nextEntries.map(row=>[row.id,row])),present=new Set(entries.map(row=>row.id));
  for(const [id,obj] of map)if(!present.has(id)){obj.hp=0;map.delete(id);}
  return entries.map(row=>{let obj=map.get(row.id);if(!obj){obj={};map.set(row.id,obj)}Object.assign(obj,row);
   if(interpolate){const n=next.get(row.id);if(n)for(const key of ['x','y','hp'])obj[key]=row[key]+(n[key]-row[key])*frac;}
   return obj;});
 };
 const scene=G.sim;
 scene.bl=copy(a.bl,replay.buildings,b.bl,false);scene.sq=copy(a.sq,replay.squads,b.sq,true);
 scene.arr=a.arr.map(replayFields);scene.dust=a.dust.map(replayFields);scene.log=a.log.slice();scene.t=time;scene.storm=a.storm;scene.warn=a.warn;scene.res=a.res;
 WA=a.wind[0];WS=a.wind[1];WINDV[0]=Math.cos(WA);WINDV[1]=Math.sin(WA);
}
function startBattleReplay(){
 if(replay||!G.sim?.over||battleFrames.length<2)return;
 const original=G.sim;
 replay={original,time:battleFrames[0].t,index:0,playing:true,follow:true,buildings:new Map(),squads:new Map(),camera:{x:tgt.x,z:tgt.z,zoom,yaw,yawT},wind:[WA,WS]};
 clearReplayVisuals();G.sel=null;G.hov=null;clearPtr();
 // The sim is a rendering-only object with over=true: the engine never
 // steps it, and return-to-camp always consumes original.result.
 G.sim={mode:original.mode,over:true,go:false,paused:false,result:original.result,bl:[],sq:[],arr:[],dust:[],fl:[],log:[],res:0,waves:[],alert:0,total:original.total};
 const overlay=$('siegeOverlay');overlay.classList.remove('outcome-open');overlay.classList.add('replay-open','panel-closed');$('sgReplay').hidden=false;
 applyReplayFrame(replay.time);focusBattleReplay();syncReplayControls();$('sgReplayPlay').focus({preventScroll:true});
}
function advanceBattleReplay(dt){
 if(!replay)return;
 if(replay.playing){
  const duration=battleFrames[battleFrames.length-1].t;
  replay.time=Math.min(duration,replay.time+dt);applyReplayFrame(replay.time);
  if(replay.time>=duration)replay.playing=false;
 }
 if(replay.follow){const p=replayFocusPoint(G.sim),k=Math.min(1,dt*5);tgt.x+=(p.x-tgt.x)*k;tgt.z+=(p.z-tgt.z)*k;}
 syncReplayControls();
}
function seekBattleReplay(time){
 if(!replay)return;
 replay.playing=false;replay.time=Math.max(battleFrames[0].t,Math.min(battleFrames[battleFrames.length-1].t,time));applyReplayFrame(replay.time,true);syncReplayControls();
 if(replay.follow){const p=replayFocusPoint(G.sim);tgt.x=p.x;tgt.z=p.z;}
}
function returnToBattleResults(){
 if(!replay)return;const {original,camera,wind}=replay;
 clearReplayVisuals();G.sim=original;replay=null;WA=wind[0];WS=wind[1];WINDV[0]=Math.cos(WA);WINDV[1]=Math.sin(WA);
 tgt.x=camera.x;tgt.z=camera.z;zoom=camera.zoom;yaw=camera.yaw;yawT=camera.yawT;focus=null;
 $('sgReplay').hidden=true;const overlay=$('siegeOverlay');overlay.classList.remove('replay-open','panel-closed');overlay.classList.add('outcome-open');
 ui();proj();updateBattleHud(original);$('pn').querySelector('[data-a="replay"]')?.focus({preventScroll:true});
}
$('sgReplayPlay').onclick=()=>{if(!replay)return;if(replay.time>=battleFrames[battleFrames.length-1].t)seekBattleReplay(battleFrames[0].t);replay.playing=!replay.playing;syncReplayControls()};
$('sgReplayRestart').onclick=()=>{if(replay){seekBattleReplay(battleFrames[0].t);replay.playing=true;syncReplayControls()}};
$('sgReplayFocus').onclick=focusBattleReplay;
$('sgReplayReturn').onclick=returnToBattleResults;
$('sgReplaySeek').addEventListener('input',e=>seekBattleReplay(Number(e.target.value)));
function loop(){if(!running){raf=0;return}WIND[0]=WINDV[0]*.76*WS;WIND[1]=WINDV[1]*.76*WS;{const wx=WINDV[0],wz=WINDV[1],rx=Math.sin(yaw),rz=-Math.cos(yaw),fx=-Math.cos(yaw),fz=-Math.sin(yaw);$("wda").style.transform="rotate("+(Math.atan2(wx*rx+wz*rz,wx*fx+wz*fz)*180/PI).toFixed(0)+"deg)";const tx=t("Wind: {x}",{x:(WS<.8?t("light"):WS<1.3?t("moderate"):t("strong"))+(G.sim&&G.sim.storm&&!G.sim.over?" · "+t("sandstorm (warning range cut 40%)"):"")});if($("wdt").textContent!==tx){$("wdt").textContent=tx;$("wd").title=tx;$("wd").setAttribute("aria-label",tx)}}
const rdt=Math.min(clk.getDelta(),.05),elapsed=clk.elapsedTime;if(replay)advanceBattleReplay(rdt);const s=G.sim;if(slowT>0){slowT-=rdt;slow+=(.3-slow)*.2}else slow+=(1-slow)*.15;const dt=rdt*slow;gt+=dt;userMoved=Math.max(0,userMoved-rdt);toastT-=rdt;if(toastT<=0&&$("toast").style.display!="none")$("toast").style.display="none";acc+=dt*G.spd;while(acc>=.025){step(.025);acc-=.025}
 cam();syncB(gt);syncQ(elapsed);animFx(dt,gt);
 if(s&&!s.over)syncDeploymentAvailability(s);
 // range preview: only while placing towers
 rngF.concat(rngL).forEach(m=>m.visible=false);const h=G.hov;hovM.visible=false;
 if(h&&!(s&&s.over)){const x=Math.floor(h[0]),y=Math.floor(h[1]);if(x>=0&&y>=0&&x<N&&y<N){hovM.visible=true;hovM.position.set(W(x),THc(x,y)+.06,W(y));const good=s?(T[G.tool]&&okTile(x,y)):(!S[G.tool]||okBuild(x,y));hovM.material.color.setHex(good?0xffffff:0xdc2626);
  if(s)hovM.visible=false;
  if(!s&&G.tool=="tower")[[0,WRat(G.tl,x,y),0xffc23a],[1,FR(G.tl),0xe0583a]].forEach(([i,r,c])=>{rngF[i].visible=rngL[i].visible=true;rngF[i].position.set(W(x),THc(x,y)+.08,W(y));rngL[i].position.set(W(x),THc(x,y)+.08,W(y));rngF[i].scale.set(r,1,r);rngL[i].scale.set(r,1,r);rngF[i].material.color.setHex(c);rngL[i].material.color.setHex(c)});}}
 {const tl=(!s&&G.tool=="tower")?G.mine:(s&&G.showW?s.bl:[]);tl.filter(b=>(b.t==="tower"||b.sentry)&&!b.dead&&b.hp>0).slice(0,16).forEach((b,i)=>{
   const rings=[[warningRange(b,s||{}),0xffc23a,.032,.55],[postPower(b)>0?protectiveRange(b):0,0x79d5c0,.045,.63]];
   rings.forEach(([r,c,alpha,line],j)=>{const f=rngF[i*2+j+2],l=rngL[i*2+j+2];f.visible=l.visible=r>0;f.position.set(W(b.x),H(W(b.x),W(b.y))+.08+j*.014,W(b.y));l.position.copy(f.position);f.scale.set(r,1,r);l.scale.set(r,1,r);if(r>0){conformRangeRing(f,W(b.x),W(b.y),r);conformRangeRing(l,W(b.x),W(b.y),r);}f.material.opacity=alpha;l.material.opacity=line;f.material.color.setHex(c);l.material.color.setHex(c)})
 })}

 zone.visible=!!(s&&!s.over&&T[G.tool]&&(s.mode==="attack"||!s.go||s.paused||G.hov));
 deployHover.visible=false;
 if(zone.visible){
   const issue=deploymentBudgetIssue(s,T[G.tool]);
   zm.opacity=issue?.36:s.go?.72:.92;
   zone.children.forEach(tile=>{const {x,y}=tile.userData;tile.visible=(s.mode==="attack"||!s.go||s.paused||(h&&Math.floor(h[0])===x&&Math.floor(h[1])===y))&&okTile(x,y)});
   if(h){
     const x=Math.floor(h[0]),y=Math.floor(h[1]);
     if(inG(x,y)){
       const good=!issue&&okTile(x,y);
       conformDeploymentMesh(deployHover,x,y,.145);
       deployHover.material.map=good?deploymentValid:deploymentInvalid;
       deployHover.visible=true;
       deployHover.material.opacity=.95;
       R.domElement.style.cursor=good?'pointer':'not-allowed';
     }
   }
 }
 if(!deployHover.visible)R.domElement.style.cursor='';
 updateDeploymentGuide(s,h);
 selM.visible=!!(G.sel&&G.sel.hp>0&&qents.has(G.sel));if(selM.visible)selM.position.set(Wc(G.sel.x),H(Wc(G.sel.x),Wc(G.sel.y))+.07,Wc(G.sel.y));
 arrM.forEach((m,i)=>{const a=s&&s.arr[i];if(!a){m.visible=false;return}m.material=M(a.f?0xff8a2a:0xf5e6b8);const f=k=>{const u=Math.min(1,Math.max(0,k));return[Wc(a.a[0]+(a.b[0]-a.a[0])*u),a.a[2]+(a.b[2]-a.a[2])*u+Math.sin(PI*u)*1.1,Wc(a.a[1]+(a.b[1]-a.a[1])*u)]},k=1-a.l/a.m,p=f(k),q=f(k+.06);m.visible=true;m.position.set(p[0],p[1],p[2]);m.lookAt(q[0],q[1],q[2]);if(a.f&&Math.random()<.5)sp(EMB,p[0],p[1],p[2],0,.1,0,.3,.12,.03,.9,cF,cF2)});
 dsp.forEach((sp,i)=>{const d=s&&s.dust[i];if(!d){sp.visible=false;return}const u=1-d.l/d.m;sp.visible=true;sp.position.set(Wc(d.x),H(Wc(d.x),Wc(d.y))+d.z,Wc(d.y));sp.scale.setScalar(.35+u*.7);sp.material.color.setHex(d.c);sp.material.opacity=.6*(1-u)});
 const rv=$("rv");if(rv&&s){rv.textContent=s.warn==null?t("Defenders {n} — the camp reserve. Deploy them where the watch needs them.",{n:Math.floor(s.res)}):t("Defenders {n} / {cap} (+{rate}/s)",{n:Math.floor(s.res),cap:(s.cap||CAP),rate:(s.rate||RATE)});$("rvb").style.width=(100*s.res/(s.cap||CAP))+"%"}
 const bn=$("bn");if(s&&s.paused){bn.style.display="block";bn.textContent=t(s.contactPaused?"Raiders have reached the camp — deploy or order troops, then Resume":"Paused — deploy or order troops, then Resume");bn.style.background="#3a2a1c"}else if(s&&s.alert>0){bn.style.display="block";bn.textContent=t("WARNING — RAIDERS SPOTTED! Troops are mustering");bn.style.background="#b8472f"}else bn.style.display="none";
 positionDeploymentNotices();
 updateBattleHud(s);

 R.render(SC,CAM);raf=requestAnimationFrame(loop)}
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* ---------- tilemap terrain (ported from the Desert Outpost v8 tile system): tile levels, smoothed hills, mesas with rounded cliffs, dunes, oasis, fine heightfield ---------- */
let S6=6,NS6=N*S6,NV=NS6+1;
const LVH=.8,TERRS={},ROCKC=new THREE.Color(0xc4a470),ci=a=>Math.max(0,Math.min(N-1,a)),cosi=u=>u*u*(3-2*u),Phi=t=>1/(1+Math.exp(-1.702*t));
let HG=null;
const DSTAMPS=[["@"],["@@"],["@@@"],["@@","@@"],["@@@","@@@"],["@@@","@@@","@@@"],["@@@","-@@","--@"],["@@-","-@@","--@"],["@--","@@@"],["-@-","@@@","-@-"],["@@-","-@@"],["@-@","@@@"],["@@@","@--","@--"],["@@","@-","@@"],["@@@","@-@"]];
function stampCells(pat,rot,flip){let cs=[];pat.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(row[c]==='@')cs.push([c,r])});for(let i=0;i<rot;i++)cs=cs.map(([c,r])=>[-r,c]);if(flip)cs=cs.map(([c,r])=>[-c,r]);const mx=Math.min(...cs.map(a=>a[0])),mz=Math.min(...cs.map(a=>a[1]));return cs.map(([c,r])=>[c-mx,r-mz])}
function hgAt(x,z){const u=Math.max(0,Math.min(NS6,(x+N/2)*S6)),v=Math.max(0,Math.min(NS6,(z+N/2)*S6)),i=Math.min(NS6-1,Math.floor(u)),j=Math.min(NS6-1,Math.floor(v)),fu=u-i,fv=v-j;
 return(HG[j*NV+i]*(1-fu)+HG[j*NV+i+1]*fu)*(1-fv)+(HG[(j+1)*NV+i]*(1-fu)+HG[(j+1)*NV+i+1]*fu)*fv}
function H(x,z){if(!HG)return 0;const e=Math.max(Math.abs(x),Math.abs(z))-N/2;if(e<=0)return hgAt(x,z);const k=sm(.3,9,e),o=1.5*(.5+.5*Math.sin(x*.27+1)*Math.cos(z*.31))+.35*Math.sin(x*.6+z*.55);return hgAt(x,z)*(1-k)+o*k}
function terrainHit(r){const o=r.origin,d=r.direction,step=.2;let t=0;
 for(let i=0;i<Math.max(800,N*12);i++){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;
  if(Math.abs(x)<N/2+2&&Math.abs(z)<N/2+2&&y<=H(x,z)){let a=Math.max(0,t-step),b=t;for(let k=0;k<10;k++){const m=(a+b)/2;if(o.y+d.y*m<=H(o.x+d.x*m,o.z+d.z*m))b=m;else a=m}return new THREE.Vector3(o.x+d.x*b,o.y+d.y*b,o.z+d.z*b)}
  t+=step}return null}
const THc=(x,y)=>CUR?CUR.TH[x][y]+CUR.FD[x][y]:0;
function treeBlocks(ty,v){const r=rng(ty*13+v*7+1),bl=[],bk=(x,y,z,sx,sy,sz,rx,ry,rz,c)=>bl.push({x,y,z,sx,sy,sz,rx,ry,rz,c}),gr=[0x4f7d3a,0x5c8a41,0x6a9a4a,0x7a9f4a],tr=[0x8a6a40,0x7a5a38,0x6a4a2c];
 if(ty<=1){const n=ty==0?6:3,lean=(r()-.5)*.3;let cx=0;for(let i=0;i<n;i++){cx+=lean*.3;bk(cx,.16+i*.3,0,.15-.012*i,.32,.15-.012*i,0,0,lean*.35,tr[i%3])}
  const top=.16+n*.3,fr=ty==0?9:7;for(let i=0;i<fr;i++){const a=i*PI*2/fr+r()*.3;bk(cx+Math.cos(a)*.3,top+.02,Math.sin(a)*.3,.75,.025,.13,0,-a,-.5-r()*.2,gr[i%4])}bk(cx,top-.05,0,.12,.12,.12,0,0,0,0x5a4326)}
 else if(ty==2){let cx=0;for(let i=0;i<3;i++){cx+=.05*(r()-.5);bk(cx,.2+i*.34,0,.16-.02*i,.36,.16-.02*i,0,0,.15,tr[i%3])}for(let i=0;i<3;i++)bk(cx+(r()-.5)*.3,1.05+i*.1,(r()-.5)*.3,1.15-.2*i,.12,.95-.15*i,0,r()*3,0,gr[(i+1)%4])}
 else if(ty==3){for(let i=0;i<4;i++)bk(0,.18+i*.3,0,.13,.32,.13,0,0,(r()-.5)*.08,0x6e5a44);for(let i=0;i<6;i++){const a=r()*PI*2,y=.5+r()*.8;bk(Math.cos(a)*.25,y,Math.sin(a)*.25,.5,.04,.05,0,-a,.5+r()*.5,0x6e5a44)}}
 else{for(let i=0;i<7;i++){bk((r()-.5)*.5,.3+r()*.5,(r()-.5)*.5,.35+r()*.2,.3+r()*.15,.35+r()*.2,r()*.5,r()*3,r()*.5,gr[Math.floor(r()*4)])}bk(0,.2,0,.08,.4,.08,0,0,0,0x6a4a2c)}
 return bl}
function rockBlocks(v){const r=rng(v*5+3),cs=[0xb5a58a,0x9d8c75,0x8a7a65],bl=[];for(let i=0;i<2+(v%2);i++){const s=.14+r()*.22;bl.push({x:(r()-.5)*.35,y:s*.4,z:(r()-.5)*.35,sx:s*1.4,sy:s*.9,sz:s*1.1,rx:r()*.5,ry:r()*3,rz:r()*.5,c:cs[Math.floor(r()*3)]})}return bl}
function bushBlocks(v){const r=rng(v*11+7),cs=[[0x7a8f4a,0x8f9a52],[0x9a8a58,0xa8955f],[0x6e8a44,0x5f7a3c]][v%3],bl=[];for(let i=0;i<5;i++)bl.push({x:(r()-.5)*.3,y:.07+r()*.08,z:(r()-.5)*.3,sx:.14+r()*.1,sy:.12+r()*.08,sz:.14+r()*.1,rx:r()*.4,ry:r()*3,rz:r()*.4,c:cs[i%2]});return bl}
function genTerrain(seed,key){
 const r=rng(seed*7+3),mid=N/2,hh=(x,z)=>(((x*73856093)^(z*19349663)^(seed*83492791))>>>0)%1000/1000,dc=(x,z)=>Math.hypot(x-mid,z-mid),tell=key=="city3",tc=(x,z)=>Math.max(Math.abs(x-mid),Math.abs(z-mid));
 const gtype=[],ter=[],hl=[],mesa=[],dune=[],palm=[],rock=[],bush=[],occ=[],TH=[],FD=[],TCo=[],TH0=[],tf=[];
 for(let x=0;x<N;x++){for(const a of[gtype,ter,hl,mesa,dune,palm,rock,bush,occ,TH,FD,TCo,TH0,tf])a[x]=[];for(let z=0;z<N;z++){gtype[x][z]=0;dune[x][z]=-1;palm[x][z]=false;rock[x][z]=false;bush[x][z]=false;occ[x][z]=false}}
 let ox,oz,pr,ring,flat;
 const surveyed=G.sample?.surveyed===true;
 if(G.sample){
  // The campaign passed the real world grid around the battle site: the same
  // land the camp stands on (defend) or the foe's ground on the master map.
  const S=G.sample;
  for(let x=0;x<N;x++)for(let z=0;z<N;z++){const g=S.gtype[x][z]|0,L=S.ter[x][z]|0;gtype[x][z]=g;hl[x][z]=Math.min(2,L);mesa[x][z]=L>=3;ter[x][z]=L}
  let cnt=0,sx=0,sz=0;for(let x=0;x<N;x++)for(let z=0;z<N;z++)if(gtype[x][z]===2){cnt++;sx+=x;sz+=z}
  if(cnt){ox=Math.max(4,Math.min(N-5,Math.round(sx/cnt)));oz=Math.max(4,Math.min(N-5,Math.round(sz/cnt)));pr=Math.max(1.2,Math.min(3.4,Math.sqrt(cnt/PI)))}
  else{ox=mid;oz=mid;pr=0}
  ring=new Set();
  if(surveyed)pr=0;
  for(let x=0;x<N;x++)for(let z=0;z<N;z++)if(!surveyed&&pr>0&&gtype[x][z]===0&&Math.hypot(x-ox,z-oz)<pr+1.8){gtype[x][z]=1;ring.add(x+","+z)}
  const FLR=surveyed?0:G.sample.flat||0;
  if(FLR>0)for(let x=0;x<N;x++)for(let z=0;z<N;z++)if(Math.max(Math.abs(x-mid),Math.abs(z-mid))<=FLR){gtype[x][z]=0;hl[x][z]=0;mesa[x][z]=false;ter[x][z]=0}
  flat=(x,z)=>(FLR>0&&Math.max(Math.abs(x-mid),Math.abs(z-mid))<=FLR+1)||(pr>0&&Math.hypot(x-ox,z-oz)<pr+1.2);
 } else {
 const ang=r()*PI*2,od=12+r()*1.2;ox=Math.max(4,Math.min(N-5,Math.round(mid+Math.cos(ang)*od)));oz=Math.max(4,Math.min(N-5,Math.round(mid+Math.sin(ang)*od)));pr=1.5+r()*.5;ring=new Set();
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){const d=Math.hypot(x-ox,z-oz);if(d<pr)gtype[x][z]=2;else if(d<pr+1.8){gtype[x][z]=1;ring.add(x+","+z)}}
 for(let i=0;i<2;i++){const px=3+Math.floor(r()*(N-6)),pz=3+Math.floor(r()*(N-6)),rr=1.1+r()*.9;if(dc(px,pz)<11.5||Math.hypot(px-ox,pz-oz)<6)continue;for(let x=0;x<N;x++)for(let z=0;z<N;z++)if(Math.hypot(x-px,z-pz)<rr&&!gtype[x][z])gtype[x][z]=1}
 // tile levels: gentle hills plus three mesas. The camp zone (radius 10.5) and the oasis are forced flat.
 const tp=[r()*9,r()*9,r()*9,r()*9],mes=[];for(let i=0;i<3;i++){const a=r()*PI*2,d=10.8+r()*.8;mes.push([mid+Math.cos(a)*d,mid+Math.sin(a)*d,1.6+r()*.8,r()*6])}
 flat=(x,z)=>(tell?tc(x,z)>8:dc(x,z)<10.5)||Math.hypot(x-ox,z-oz)<pr+3.5;
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){const f=.5+.25*Math.sin(x*.21+tp[0])*Math.cos(z*.17+tp[1])+.2*Math.sin((x+z)*.13+tp[2])+.1*Math.sin(x*.4+tp[3])*Math.sin(z*.35+tp[0]);let L=f>.8?2:f>.62?1:0,ms=false;
  for(const[mx,mz,mr,ph]of mes){const d=Math.hypot(x-mx,z-mz),an=Math.atan2(z-mz,x-mx);if(d<mr*(.85+.2*Math.sin(an*3+ph)))ms=true}
  if(tell&&tc(x,z)<=8){L=tc(x,z)<=7?1:0;ms=false}else if(flat(x,z)||gtype[x][z]===2){L=0;ms=false}hl[x][z]=L;mesa[x][z]=ms;ter[x][z]=ms?Math.min(3,L+2):L}
 }
 // decor: trees (palms ring the oasis), rocks, bushes. Only outside the flat camp zone, so they never collide with a camp or city layout.
 if(surveyed){
  for(const d of G.sample.decor||[]){if(!inG(d.x,d.y)||gtype[d.x][d.y]===2||["market","fire","crate"].includes(d.kind))continue;const a=d.kind==="palm"||d.kind==="tree"?palm:d.kind==="rock"?rock:bush;a[d.x][d.y]=true;}
 }else for(let x=0;x<N;x++)for(let z=0;z<N;z++){if(dc(x,z)<10.5||ter[x][z]>=2)continue;const g=gtype[x][z],h=hh(x,z);
  if(g!==2&&((h<.05&&g===0)||(ring.has(x+","+z)&&hh(x+71,z+13)<.4)))palm[x][z]=true;
  else if(g===0&&h>=.12&&h<.2)rock[x][z]=true;else if(g!==2&&h>=.3&&h<.4)bush[x][z]=true}
 // dune groups from stamps on free flat sand, then a second pass that piles sand against cliff bases
 const dunes=[];
 for(let n=0;!surveyed&&n<260&&dunes.length<24;n++){const pat=DSTAMPS[Math.floor(Math.pow(r(),1.1)*DSTAMPS.length)],cs=stampCells(pat,Math.floor(r()*4),r()<.5),x0=1+Math.floor(r()*(N-5)),z0=1+Math.floor(r()*(N-5));
  if(cs.some(([c,rr])=>{const x=x0+c,z=z0+rr;return x>=N-1||z>=N-1||gtype[x][z]!==0||palm[x][z]||rock[x][z]||bush[x][z]||dune[x][z]>=0||dc(x,z)<10.5||flat(x,z)||ter[x][z]!==ter[x0+cs[0][0]][z0+cs[0][1]]}))continue;
  const id=dunes.length;cs.forEach(([c,rr])=>dune[x0+c][z0+rr]=id);dunes.push(cs.map(([c,rr])=>[x0+c,z0+rr]))}
 if(!surveyed)for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++){if(gtype[x][z]!==0||palm[x][z]||rock[x][z]||bush[x][z]||dune[x][z]>=0||flat(x,z)||dc(x,z)<10.5||r()>.45)continue;
  if(![[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>ter[x+a][z+b]-ter[x][z]>=2))continue;const id=dunes.length;dune[x][z]=id;dunes.push([[x,z]])}
 for(let x=0;x<N;x++)for(let z=0;z<N;z++)occ[x][z]=palm[x][z]||rock[x][z];
 const SOFTa=new Uint8Array(N*N);for(let x=0;x<N;x++)for(let z=0;z<N;z++)SOFTa[x+z*N]=dune[x][z]>=0?1:0;
 // smooth the hill field (no cliffs in it) so hills and valleys flow; flat zones stay flat
 for(let x=0;x<N;x++)for(let z=0;z<N;z++)tf[x][z]=hl[x][z];
 for(let it=0;it<4;it++){const nf=tf.map(a=>a.slice());for(let x=0;x<N;x++)for(let z=0;z<N;z++){if(flat(x,z))continue;let s=tf[x][z]*2,w=2;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){if(!i&&!j)continue;const a=x+i,b=z+j;if(a>=0&&b>=0&&a<N&&b<N){s+=tf[a][b];w++}}nf[x][z]=s/w}for(let x=0;x<N;x++)for(let z=0;z<N;z++)tf[x][z]=nf[x][z]}
 const tones=[0xe6c590,0xdfbb84,0xe9ca98],greens=[0x8fbf5f,0x84b455],blues=[0x4a9ab8,0x5aa6c2],PACKc=0xc9a572;
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){const g=gtype[x][z],h2=hh(x+3,z+9);TCo[x][z]=new THREE.Color(g===2?blues[h2<.5?0:1]:g===1?greens[h2<.5?0:1]:(tell?tc(x,z)<=7:dc(x,z)<3.8)?PACKc:tones[Math.floor(h2*3)]);
  let bump=0;if(dune[x][z]>=0){let n=0;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){if((i||j)&&x+i>=0&&z+j>=0&&x+i<N&&z+j<N&&dune[x+i][z+j]===dune[x][z])n++}bump=.14+.05*n;TCo[x][z].lerp(new THREE.Color(0xf0d9a8),.3)}
  const sampled = G.sample?.heights?.[x]?.[z];
  const height = surveyed&&Number.isFinite(sampled)?sampled:Number.isFinite(sampled) && !flat(x,z)
    ? Math.max(0,sampled) + .12*tf[x][z] : tf[x][z]*LVH;
  const ripple = !surveyed&&!flat(x,z) ? .12*(1+Math.sin(x*.58+z*.38)) : 0;
  TH0[x][z]=g===2?-.06:height+bump+ripple;if((tf[x][z]>.01||mesa[x][z])&&g!==2)TCo[x][z].lerp(ROCKC,.14*tf[x][z]+(mesa[x][z]?.2:0))}
 // heightfield, 6 samples a tile: hills interpolate smoothly between tile heights; mesas use a blurred mask passed through a steep smoothstep (rounded cliffs)
 const HGn=new Float32Array(NV*NV),SIG=.42,JUMP=2*LVH;
 const tileV=(arr,x,z)=>{const u=x+N/2-.5,v=z+N/2-.5,i=Math.floor(u),j=Math.floor(v),fu=cosi(u-i),fv=cosi(v-j);return(arr[ci(i)][ci(j)]*(1-fu)+arr[ci(i+1)][ci(j)]*fu)*(1-fv)+(arr[ci(i)][ci(j+1)]*(1-fu)+arr[ci(i+1)][ci(j+1)]*fu)*fv};
 const mesaMask=(x,z)=>{const a=Math.floor(x+N/2),b=Math.floor(z+N/2);let m=0;for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){if(!mesa[ci(i)][ci(j)])continue;const x0=i-N/2,z0=j-N/2;m+=(Phi((x0+1-x)/SIG)-Phi((x0-x)/SIG))*(Phi((z0+1-z)/SIG)-Phi((z0-z)/SIG))}return m};
 for(let iz=0;iz<NV;iz++)for(let ix=0;ix<NV;ix++){const x=ix/S6-N/2,z=iz/S6-N/2;HGn[iz*NV+ix]=tileV(TH0,x,z)+(surveyed?0:JUMP*sm(.36,.64,mesaMask(x,z)))}
 const inner=Math.floor(S6/6),outer=S6-inner,midSample=S6/2;
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){TH[x][z]=HGn[(z*S6+midSample)*NV+x*S6+midSample];let mn=1e9;for(const[a,b]of[[inner,inner],[outer,inner],[outer,outer],[inner,outer],[midSample,inner],[outer,midSample],[midSample,outer],[inner,midSample]])mn=Math.min(mn,HGn[(z*S6+b)*NV+x*S6+a]);FD[x][z]=Math.max(0,TH[x][z]-mn)}
 HG=HGn;
 // ground mesh: fine 1/6 tile spacing over the playable grid, 1/2 tile spacing for the dunes beyond it, one seamless mesh
 const RKS=[0xd2b27a,0xc2975e,0xb88e58,0xa87a4c,0xc9a76e].map(hx),hS=1/S6,outC=hx(0xe2c48c),xs=[];
 const edge=Math.max(30,N/2+12);for(let v=-edge;v<-N/2-1e-6;v+=.5)xs.push(v);for(let i=0;i<=NS6;i++)xs.push(-N/2+i/S6);for(let v=N/2+.5;v<=edge+1e-6;v+=.5)xs.push(v);
 const NX=xs.length,pos=new Float32Array(NX*NX*3),cols=new Float32Array(NX*NX*3);
 for(let iz=0;iz<NX;iz++)for(let ix=0;ix<NX;ix++){const k=iz*NX+ix,x=xs[ix],z=xs[iz],h=H(x,z);pos[k*3]=x;pos[k*3+1]=h;pos[k*3+2]=z;let r2,g2,b2;
  if(Math.abs(x)<=N/2&&Math.abs(z)<=N/2){const u=x+N/2-.5,v=z+N/2-.5,i=Math.floor(u),j=Math.floor(v),fu=cosi(u-i),fv=cosi(v-j);r2=g2=b2=0;
   for(const[a,c,w]of[[i,j,(1-fu)*(1-fv)],[i+1,j,fu*(1-fv)],[i,j+1,(1-fu)*fv],[i+1,j+1,fu*fv]]){const q=TCo[ci(a)][ci(c)];r2+=q.r*w;g2+=q.g*w;b2+=q.b*w}}
  else{const f=.9+.14*Math.min(1,Math.max(0,h)/1.6);r2=outC[0]*f;g2=outC[1]*f;b2=outC[2]*f}
  const gx=(H(x+hS,z)-H(x-hS,z))/(2*hS),gz=(H(x,z+hS)-H(x,z-hS))/(2*hS),slope=1-1/Math.sqrt(1+gx*gx+gz*gz),rm=sm(.1,.4,slope),rc=RKS[Math.floor(hash(ix>>1,iz>>1)*4.99)],
   ao=(H(x+hS,z)+H(x-hS,z)+H(x,z+hS)+H(x,z-hS))/4-h,sh=1-Math.max(0,Math.min(.3,ao*16))+Math.max(0,Math.min(.07,-ao*10)),mr=Math.max(rm,.2*Math.max(0,Math.min(1,ao*12)));
  cols[k*3]=Math.min(1,(r2+(rc[0]-r2)*mr)*sh);cols[k*3+1]=Math.min(1,(g2+(rc[1]-g2)*mr)*sh);cols[k*3+2]=Math.min(1,(b2+(rc[2]-b2)*mr)*sh)}
 const idx=new Uint32Array((NX-1)*(NX-1)*6);let ii=0;for(let iz=0;iz<NX-1;iz++)for(let ix=0;ix<NX-1;ix++){const a=iz*NX+ix,b=a+1,c=a+NX,d=c+1;idx[ii++]=a;idx[ii++]=c;idx[ii++]=b;idx[ii++]=b;idx[ii++]=c;idx[ii++]=d}
 const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));gg.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));gg.setIndex(new THREE.Uint32BufferAttribute(idx,1));gg.computeVertexNormals();
 const gmat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:false});
 gmat.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.0)).xyz;vWN=normalize(mat3(modelMatrix)*normal);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;\nfloat h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}\nfloat cellD(vec2 p){vec2 i=floor(p),f=fract(p);float d1=8.0,d2=8.0;for(int y=-1;y<=1;y++){for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 o=vec2(h21(i+g),h21(i+g+vec2(37.0,17.0)));vec2 r=g+o-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;}else if(d<d2){d2=d;}}}return sqrt(d2)-sqrt(d1);}')
    .replace('#include <color_fragment>','#include <color_fragment>\nfloat slp=1.0-clamp(normalize(vWN).y,0.0,1.0);float flatW=1.0-smoothstep(0.10,0.38,slp);\nfloat rp=sin((vWP.x*0.85+vWP.z*0.53)*15.0+vn(vWP.xz*1.6)*5.5)*0.5+0.5;\nfloat rmask=1.0-smoothstep(0.58,0.70,vn(vWP.xz*0.13+vec2(7.3,2.1)));\nfloat gW=smoothstep(0.03,0.12,diffuseColor.g-diffuseColor.r);\nfloat rm2=max(rmask,gW);\nfloat rip=mix(1.0,mix(mix(0.925,0.80,gW),mix(1.035,1.10,gW),rp*rp),rm2)*mix(0.97,1.03,vn(vWP.xz*0.3));\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.10,1.06,0.82),rp*rp*gW*0.55*flatW);\nfloat grain=mix(0.985,0.955+0.09*h21(floor(vWP.xz*70.0)),0.35+0.65*rm2);\nfloat st=sin(vWP.y*30.0+vn(vec2((vWP.x+vWP.z)*2.5,vWP.y*5.0))*3.0)*0.5+0.5;\nfloat streak=vn(vec2((vWP.x+vWP.z)*6.0,vWP.y*1.5));\nfloat rock=mix(0.80,1.07,st)*mix(0.86,1.04,streak);\nfloat cm=smoothstep(0.60,0.70,vn(vWP.xz*0.07+vec2(31.0,17.0)))*(1.0-gW);\nfloat cr=smoothstep(0.0,0.07,cellD(vWP.xz*3.2));\nfloat crk=mix(1.0,mix(0.58,1.0,cr)*0.97,cm);\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,0.95,0.86),cm*flatW);\ndiffuseColor.rgb*=mix(rock,rip*grain*crk,flatW);')};
 const gm=new THREE.Mesh(gg,gmat);gm.receiveShadow=true;gm.castShadow=true;
 // faint tile grid that follows the ground
 const lp=[];for(let i=0;i<=N;i++){const a=i-N/2;for(let s=0;s<NS6;s++){const b0=-N/2+s/S6,b1=b0+hS;lp.push(a,H(a,b0)+.04,b0,a,H(a,b1)+.04,b1,b0,H(b0,a)+.04,a,b1,H(b1,a)+.04,a)}}
 const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));const grid=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x8a6a40,transparent:true,opacity:.14}));
 const grp=new THREE.Group();grp.add(gm,grid);
 if(pr>0){const pond=new THREE.Mesh(new THREE.CircleGeometry(pr*.98,36).rotateX(-PI/2),new THREE.MeshStandardMaterial({color:0x4aa0c0,roughness:.12,metalness:.05,transparent:true,opacity:.88,depthWrite:false}));pond.position.set(W(ox),-.03,W(oz));grp.add(pond)}
 // decor meshes (geometry shared per variant)
 const gc={},geo=(k,fn)=>gc[k]||(gc[k]=mergeBlocks(fn()));
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){let m=null;const h1=hh(x+1,z+2);
  if(palm[x][z]){const ty=Math.floor(hh(x+5,z+9)*5),v=Math.floor(h1*3);m=new THREE.Mesh(geo("t"+ty+"_"+v,()=>treeBlocks(ty,v)),ruinMat)}
  else if(rock[x][z]){const v=Math.floor(h1*4);m=new THREE.Mesh(geo("r"+v,()=>rockBlocks(v)),ruinMat)}
  else if(bush[x][z]){const v=Math.floor(h1*3);m=new THREE.Mesh(geo("b"+v,()=>bushBlocks(v)),ruinMat)}
  if(m){const px=W(x)+(hh(x,z+3)-.5)*.5,pz=W(z)+(hh(x+8,z)-.5)*.5;m.position.set(px,H(px,pz),pz);m.scale.setScalar(.8+.45*hh(x+4,z+4));m.rotation.y=hh(x,z+6)*6.28;m.castShadow=m.receiveShadow=true;grp.add(m)}}
 if(surveyed)for(const d of G.sample.decor||[]){
   if(!['market','fire','crate'].includes(d.kind)||!inG(d.x,d.y)||gtype[d.x][d.y]===2)continue;
   const prop=new THREE.Group();
   if(d.kind==='fire'){
     Q(prop,gCone,.2,.34,.2,0xd87b29,0,.17,0);for(let i=0;i<6;i++){const a=i*PI/3;Q(prop,gS,.08,.055,.08,0x907353,Math.cos(a)*.28,.05,Math.sin(a)*.28);}
   }else if(d.kind==='crate'){
     B(prop,.25,.22,.3,0x876747,0,0,0);B(prop,.26,.02,.32,0xa9894f,0,.20,0);
   }else{
     B(prop,1.0,.035,.65,0x806249,0,.6,0);
     for(const a of[-.43,.43])for(const c of[-.27,.27])B(prop,.04,.6,.04,WOOD,a,0,c);
     B(prop,.55,.22,.32,0x8a6a40,0,0,0);
   }
   prop.position.set(W(d.x),H(W(d.x),W(d.y)),W(d.y));grp.add(prop);
 }
 const reach=new Uint8Array(N*N),rq=[CX+CY*N];reach[CX+CY*N]=1;
 while(rq.length){const i=rq.pop(),x=i%N,y=i/N|0;for(let dx=-1;dx<2;dx++)for(let dy=-1;dy<2;dy++){const a=x+dx,b=y+dy;if(a<0||b<0||a>=N||b>=N||reach[a+b*N]||gtype[a][b]===2||Math.abs(ter[x][y]-ter[a][b])>=2)continue;reach[a+b*N]=1;rq.push(a+b*N)}}
 return{key,seed,ter,gtype,dune,occ,TH,FD,HG:HGn,SOFT:SOFTa,reach,group:grp,ox,oz,pr}}
function useTerrain(key){if(key.indexOf('field')===0)Object.keys(TERRS).forEach(k=>{if(k.indexOf('field')===0&&k!==key){const group = TERRS[k].group;
  const geometries = new Set(), materials = new Set();
  group.traverse(node => {
    if(node.geometry) geometries.add(node.geometry);
    if(node.material && node.material !== ruinMat) materials.add(node.material);
  });
  geometries.forEach(geometry => geometry.dispose());
  materials.forEach(material => material.dispose());
  SC.remove(group);
  delete TERRS[k]}});
 let t=TERRS[key];if(!t){const sd={camp:11,city0:31,city1:47,city2:63,city3:79}[key]||(/field\d+/.test(key)?(seed&1023)*7+5:5);t=TERRS[key]=genTerrain(sd,key);SC.add(t.group)}
 Object.values(TERRS).forEach(o=>o.group.visible=o===t);CUR=t;HG=t.HG;SOFT=t.SOFT;
 zone.children.forEach(tile=>conformDeploymentMesh(tile,tile.userData.x,tile.userData.y,.10))}


addEventListener("resize",()=>{if(running)proj()});
/* ======================= campaign adapter ============================== */
const CITY_NAMES = ['Greenvale', 'Ironwall', 'Dread Citadel', 'Stonehold'];
function clampLevel(l, max = 2) { return Math.max(0, Math.min(max, l | 0)); }
function mkbL(t, x, y, lv, loot) { const b = mkb(t, x, y, lv || 1); if (loot) { b.loot = loot; b.lootMax = loot; } return b; }
function palDead(s) { const p = s.bl.find(b => b.t === 'palace'); return !!p?.dead; }

/* Camp structures use world coordinates; the battlefield is 28x28 around the
   centre. Shift the layout so its centroid lands on the palace spot. */
function modeLayout(cfg) {
  const lay = cfg.layout || [];
  let cx = 0, cy = 0;
  lay.forEach(b => { cx += b.x + .5; cy += b.y + .5; });
  if (!lay.length) { cx = cy = C; } else { cx /= lay.length; cy /= lay.length; }
  const center=cfg.surveySite||cfg.site;const sx=C-Math.round(Number.isFinite(center?.x)?center.x:cx),sy=C-Math.round(Number.isFinite(center?.y)?center.y:cy),bl=[];
  lay.forEach(b => {
    let x=Math.round(b.x)+sx,y=Math.round(b.y)+sy;
    if(cfg.mirrorCamp){
      if(x<1||y<1||x>N-2||y>N-2)throw Error('Camp snapshot outside surveyed field');
    }else{x=Math.max(1,Math.min(N-2,x));y=Math.max(1,Math.min(N-2,y));}
    if(!cfg.mirrorCamp&&bl.some(o=>o.x===x&&o.y===y)){
      const ax=x,ay=y;let found=false;
      for(let r=1;r<N&&!found;r++)for(let dy=-r;dy<=r&&!found;dy++)for(let dx=-r;dx<=r;dx++){
        if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
        const nx=ax+dx,ny=ay+dy;
        if(nx<1||ny<1||nx>N-2||ny>N-2||bl.some(o=>o.x===nx&&o.y===ny))continue;
        x=nx;y=ny;found=true;break;
      }
      if(!found)return;
    }
    const nb = mkbL(b.t === 'sentry' ? 'wall' : b.t, x, y, b.lv || 1, b.lootMax || b.loot || 0);
    nb.sentry = b.t === "sentry";
    for(const key of ['range','strength','height','capacity','staffed']) if(Number.isFinite(b[key]))nb[key]=Math.max(0,b[key]);
    if(nb.sentry&&Number.isFinite(nb.strength))nb.hp=nb.max=150+Math.round(nb.strength*35);
    if(nb.t==='tower'&&Number.isFinite(nb.strength))nb.hp=nb.max=450+Math.round(nb.strength*28);
    if (Number.isInteger(b.defenseIndex)) nb.defenseIndex = b.defenseIndex;
    if (Number.isInteger(b.structureIndex)&&b.structureIndex>=0) nb.structureIndex=b.structureIndex;
    if(typeof b.campTentKey==='string')nb.campTentKey=b.campTentKey;
    for(const key of ['worldX','worldY'])if(Number.isFinite(b[key]))nb[key]=b[key];
    if(typeof b.worldKind==='string')nb.worldKind=b.worldKind;
    if(b.exposedStock)nb.exposedStock=true;
    if(b.campCentre){nb.campCentre=true;nb.assemblyStage=b.assemblyStage;}
    if(b.lootMax!=null)nb.lootMax=b.lootMax;
    if (b.integrity != null) nb.hp = Math.max(1, Math.min(nb.max, Math.round(nb.max * b.integrity)));
    if (b.loot != null) nb.loot = b.loot;
    bl.push(nb);
  });
  return bl;
}

function endBattle(reason) {
  if (ended || !G.sim) return;
  ended = true;

  const s = G.sim;
  const L = s.bl.filter(b => b.t !== 'spikes' && b.t !== 'firebreak' && !b.exposedStock && !b.campCentre);
  const destroyed = L.filter(b => b.dead).length;
  const lootLeft = s.bl.reduce((a, b) => a + (b.dead ? 0 : (b.loot || 0)), 0);
  const stolen = s.stolen || 0;
  const savedPct = s.total>0?Math.round(100 * lootLeft / s.total):100;
  const deadA = s.lostA || 0, deadD = s.lostD || 0;
  s.over = true;
  let win;
  if (s.mode === 'defend') win = reason !== 'retreat' && reason !== 'time' && savedPct >= 60;
  else win = s.rec ? reason !== "retreat" && (s.recAmt > 0 || palDead(s)) : palDead(s);
  const recd = Math.round((s.recAmt || 0) + (s.rec && palDead(s) ? lootLeft : 0));
  const recoveredPct = s.rec ? Math.round(100 * recd / Math.max(1, s.total || 1)) : 0;
  const result = {
    mode: s.mode, win, reason: reason || '',
    savedPct, stolen, stolenPct: Math.round(100 * (stolen / Math.max(1, s.total || 1))),
    recovered: s.rec ? recd : 0, recoveredPct,
    structuresLost: destroyed, structuresTotal: L.length,
    playerSquadsLost: s.mode === 'defend' ? deadD : deadA,
    enemySquadsLost: s.mode === 'defend' ? deadA : deadD,
    menPerSquad: (opts && opts.menPerSquad) || SQ, seconds: Math.round(s.t)
  };
  if (s.mode === 'defend') {
    const d=raidFieldStats(s),posts=s.bl.filter(b=>Number.isInteger(b.defenseIndex));
    result.tactical={tentsDestroyed:s.bl.filter(b=>b.t==='tent'&&b.dead).length,pensDestroyed:L.filter(b=>b.t==='pen'&&b.dead).length,storesDestroyed:L.filter(b=>b.t==='granary'&&b.dead).length,tentsBurning:s.bl.filter(b=>b.t==='tent'&&!b.dead&&b.fire>0).length,warningLead:d.lead??0,hadWarning:d.warning,hadContact:d.contact,waves:d.wave,escaped:s.escaped||0,stopped:Math.max(0,deadA-(s.escaped||0)),damaged:d.damaged,postsDestroyed:posts.filter(b=>b.dead).length,postsDamaged:posts.filter(b=>!b.dead&&b.hp<b.max*.99).length};
    const lossFraction=kind=>{const sites=s.bl.filter(b=>b.t===kind),initial=sites.reduce((n,b)=>n+(b.lootMax||0),0);
      return initial?Math.max(0,Math.min(1,1-sites.reduce((n,b)=>n+(b.dead?0:b.loot||0),0)/initial)):0;};
    result.storeLoss={grain:lossFraction('granary'),flocks:lossFraction('pen')};
    const escapeFraction=k=>Math.max(0,Math.min(1,(s.escapedLoot?.[k]||0)/Math.max(1,s.bl.filter(b=>b.t===k).reduce((n,b)=>n+(b.lootMax||0),0))));
    result.escapedStoreShare={grain:escapeFraction('granary'),flocks:escapeFraction('pen')};
    // Tactical stores represent the stock exposed to this raid, not every
    // animal in the nation. Larger raiding bands threaten a greater share.
    if(opts.raidApproach?.length)result.exposure=Math.min(1,.12+.09*opts.raidApproach.length);
    const identity=b=>({...(Number.isFinite(b.worldX)?{worldX:b.worldX}:{}),...(Number.isFinite(b.worldY)?{worldY:b.worldY}:{}),...(b.worldKind?{kind:b.worldKind}:{})});
    const integrity=b=>b.dead?0:Math.max(0,Math.min(1,b.hp/b.max));
    result.baseTentLosses=s.bl.filter(b=>b.dead&&b.campTentKey).map(b=>b.campTentKey);
    result.baseTentDamage=s.bl.filter(b=>b.campTentKey&&(b.dead||b.hp<b.max||b.fire>0)).map(b=>({campTentKey:b.campTentKey,...identity(b),integrity:integrity(b),destroyed:!!b.dead}));
    result.burningTentSites=s.bl.filter(b=>b.t==='tent'&&!b.dead&&b.fire>0).map(b=>({campTentKey:b.campTentKey,structureIndex:b.structureIndex,...identity(b),integrity:integrity(b)}));
    result.buildingLosses=s.bl.filter(b=>Number.isInteger(b.structureIndex)&&!Number.isInteger(b.defenseIndex)).map(b=>({index:b.structureIndex,...identity(b),integrity:integrity(b),destroyed:!!b.dead}));
    result.defenses = s.bl.filter(b => Number.isInteger(b.defenseIndex)).map(b => ({
      index:b.defenseIndex,...identity(b),integrity:integrity(b)
    }));
    result.blurb = t(result.exposure!=null?'{win}{p}% of exposed grain and flocks secured{warned} ({d} structures in ruins).':'{win}{p}% of grain and flocks secured{warned} ({d} structures in ruins).', {
      win: win ? t('Raid repelled — ') : t('The raid breaks through — '), p: savedPct,
      warned: (s.contact != null && s.warn != null) ? t(' · warned {n}s before contact', { n: Math.max(0, Math.round(s.contact - s.warn)) }) : '',
      d: destroyed });
  } else if (s.rec) {
    result.blurb = t('{head}{p}% of the stolen flocks and grain reclaimed ({a} of {b}).', {
      head: recoveredPct >= 100 ? t('Recovery complete! ') : !palDead(s) ? t('Recovery failed — the raiders held their camp. ') : recoveredPct >= 60 ? t('Recovery succeeded. ') : t('Partly recovered. '),
      p: recoveredPct, a: recd, b: (s.total || 1) });
  } else {
    result.blurb = win ? t('Victory! The attack succeeded. ') + (reason && !/^(time|retreat|assault-broken)$/.test(reason) ? reason + ' ' : '') + t('Fought {n}s.', { n: result.seconds }) :
      reason === 'assault-broken' ? t('The assault is broken — the camp falls back.')
      : reason === 'retreat' ? t('The assault is called off; the host withdraws.')
      : reason === 'time' ? t('The sun sets on the field. The assault fails.') : t(reason);
  }
  // The host computes a read-only campaign report from the same settlement
  // formulas. Actual spoils and casualties are still applied once on Return.
  if(typeof opts?.previewResult==='function'){
    try{result.campaignReport=opts.previewResult(result);}catch(error){console.warn('Campaign report unavailable',error);result.campaignReport={unavailable:true};}
  }
  s.txt = result.blurb;
  s.result = result;
  if(!replay)globalThis.MannaAudio?.cue?.(win?'victory':'defeat');
  captureBattleFrame(s,true);

  // Victory or defeat: keep the battle open on the outcome panel. The player
  // watches the field and closes it themselves ('Return to camp' or the
  // window close button), so the result is applied only then.
  const overlay = $("siegeOverlay");
  if (overlay.classList.contains("panel-closed")) $("pt").click();
  overlay.classList.add("outcome-open");
  proj();
  if(G.cine&&!userMoved){
    const damage=s.mode==='defend'&&(s.bl.find(b=>b.t==='tent'&&b.dead)||s.bl.find(b=>b.t==='tent'&&b.fire>0)||s.bl.find(b=>b.dead||b.hp<b.max*.75));
    focus=null;tgt.x=damage?W(damage.x):0;tgt.z=damage?W(damage.y):0;zoom=damage?2.1:1;proj();
  }
  $("pt").hidden = true;
  ui();
  $("pn").scrollTop = 0;
  $("pn").querySelector('[data-a="done"]').focus({preventScroll:true});
  updateBattleHud(s);
}

function finish(res) {
  if (!onEnd) return;
  if(replay){res=replay.original.result;returnToBattleResults();}
  const cb = onEnd; onEnd = null;
  running = false;
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  document.getElementById('siegeOverlay').classList.remove('open','outcome-open','replay-open','panel-closed');
  document.body.style.overflow = '';
  G.sim = null; opts = null;battleFrames=[];battleIds=new WeakMap();replay=null;
  cb(res);
}

function close() {
  if (G.sim?.mode === "defend" && !G.sim.over) return;
  finish(G.sim?.over ? G.sim.result : null);
}

/* Defend waves sized by campaign level, honouring host storm/reserve. */
function runHostRaid() {
  const bl = (G.mine || []).map(b => ({ ...b, hp: b.dead ? 0 : b.hp, cd: 0, loot: b.lootMax ?? b.loot ?? 0 }));
  const tw = bl.filter(b => b.t === 'tower' && !b.dead), ring = [];
  bl.forEach(b => { if (b.t !== 'tent' || b.dead) return;
    if (!tw.some(t => Math.hypot(t.x - b.x, t.y - b.y) < 9)) ring.push(b); });
  const lvl = clampLevel((opts && opts.level) || 0);
  // The engine consumes waves as {t:spawnTime, e:edge, p:edgePos, u:types}.
  const waves = [];
  // Raider waves use the engine's own roster; loot-grabbers are flagged by
  // role in the step loop (q.role). Weak spots: the ring closest to towers.
  const seqs = [['sword', 'spear', 'sword', 'archer', 'spear', 'archer'],
    ['sword', 'archer', 'spear', 'sword', 'sword', 'archer', 'spear', 'sword', 'archer'],
    ['sword', 'spear', 'archer', 'sword', 'sword', 'archer', 'spear', 'sword', 'archer', 'sword', 'spear', 'archer', 'sword', 'sword', 'spear', 'archer']];
  const sq = seqs[lvl].slice();
  const edges = [0, 1, 2, 3];
  for (let k = 0; k * 3 < sq.length; k++)
    waves.push({ t: 4 + k * 16, e: edges[k % 4], p: 6 + (k * 7) % 16, u: sq.slice(k * 3, k * 3 + 3) });
  const approach=Array.isArray(opts.raidApproach)?opts.raidApproach:[];
  const campX=typeof CX==="number"?CX:C,campY=typeof CY==="number"?CY:C;
  if(approach.length){
    waves.length=0;
    const types=['sword','spear','archer'];
    // Each raiding band becomes two tactical squads on the actual approach.
    for(let i=0;i<approach.length;i++){
      const a=approach[i], x=Math.max(-5,Math.min(N+5,campX+.5+a.x)),y=Math.max(-5,Math.min(N+5,campY+.5+a.y));
      waves.push({t:i===0?0:i*2,e:0,p:C,u:[types[i%3],types[(i+1)%3]],positions:[[x,y],[x+.4,y+.4]]});
    }
  }
  const reserve = opts.reserve ?? 120;
  /* Respect the exact committed reserve, including zero. Stationed squads
     are separate; even an undefended camp can resolve a raid. */
  newSim(bl, [], 'defend', Math.max(0, reserve));
  const s = G.sim;
  s.go = false;
  s.reinforcements = 0;
  G.showW = true;
  s.waves = waves; s.wt = waves.length; s.raidSquads=waves.reduce((n,w)=>n+w.u.length,0);if(opts.alarm){s.warn=0;s.alert=3;} s.weak = (ring[0] && ring[0].x < campX) ? 3 : 1;
  s.storm = opts && opts.storm != null ? !!opts.storm : (lvl >= 1 && Math.random() < .4);
  s.lostA = 0; s.lostD = 0; s.recAmt = 0;
  // The campaign has already budgeted these stationed clans in its
  // garrison. Place the additional squads beside the post (or at the
  // edge for remote posts), without spending or duplicating mobile reserve.
  for(const post of opts.postReinforcements||[]){
    const site=opts.surveySite||opts.site||{x:0,y:0};
    const px=Math.max(1,Math.min(N-2,C+Math.round(post.x)-Math.round(site.x)));
    const py=Math.max(1,Math.min(N-2,C+Math.round(post.y)-Math.round(site.y)));
    const candidates=[];
    for(let x=1;x<N-1;x++)for(let y=1;y<N-1;y++)
      if(reachOK(x,y)&&!s.g[x+y*N])candidates.push({x,y,d:Math.hypot(x-px,y-py)});
    candidates.sort((a,b)=>a.d-b.d||a.x-b.x||a.y-b.y);
    for(let k=0;k<post.clans;k++){
      const cell=candidates.find(p=>!s.sq.some(q=>Math.floor(q.x)===p.x&&Math.floor(q.y)===p.y));
      if(!cell)break;
      const q=mkq('D','spear',cell.x+.5,cell.y+.5,100);q.st='engage';q.postReinforcement=true;s.sq.push(q);
    }
  }
  if (s.storm) say(t('A sandstorm cuts warning range by 40%.'));
  G.tool = (opts && opts.squadType && T[opts.squadType]) ? opts.squadType : 'spear';
  say(t('Raiders are coming for your flocks and grain. Sentry posts and towers can spot them early.'));
  ui();
}

// Only roster types present in the tactical engine are eligible. The former
// horse placeholder was never implemented and broke higher-level outposts.
function outpostGuardRoster(level,outpost){
  return outpost||level>=1?['spear','sword','archer']:['spear','sword'];
}

function open(cfg, cb) {
  opts = cfg || {}; onEnd = cb || null; ended = false;replay=null;battleFrames=[];$('sgReplay').hidden=true;
  seed = (opts.seed || 11) | 0;
  fieldRevision++;
  G.mode = opts.mode === "attack" ? "attack" : "defend";
  const requested=Number(opts.fieldSize);
  N=G.mode==='defend'&&opts.mirrorCamp&&Number.isInteger(requested)&&requested>=BASE_FIELD_SIZE&&requested<=144&&requested%2===0?requested:BASE_FIELD_SIZE;
  C=N/2;
  const survey=opts.surveySite||opts.site||{x:0,y:0},camp=opts.site||survey;
  CX=G.mode==='defend'&&opts.mirrorCamp?C+Math.round(camp.x)-Math.round(survey.x):C;
  CY=G.mode==='defend'&&opts.mirrorCamp?C+Math.round(camp.y)-Math.round(survey.y):C;
  CX=Math.max(0,Math.min(N-1,CX));CY=Math.max(0,Math.min(N-1,CY));
  S6=N<=28?6:N<=42?4:2;NS6=N*S6;NV=NS6+1;
  const shadowRadius=Math.max(24,N*.67);
  Object.assign(sun.shadow.camera,{left:-shadowRadius,right:shadowRadius,top:shadowRadius,bottom:-shadowRadius,far:Math.max(90,N*2)});
  sun.shadow.camera.updateProjectionMatrix();
  rebuildDeploymentZone(opts);
  G.hov = null;
  clearPtr();
  G.sample = (cfg.terrain && Array.isArray(cfg.terrain.ter)) ? cfg.terrain : null;
  if (G.sample && cfg.mode === "attack") G.sample = {...G.sample, flat:cfg.cityZone ? 8 : 6};
  // wipe any previous battlefield so entities rebuild against the new sim
  qents.forEach(e => gm.remove(e.g)); qents.clear();
  DYING.length = 0; WRK.length = 0; WSIM = null;
  EM.length = 0; ents.forEach(e => { if (e.g && e.g.parent) e.g.parent.remove(e.g) }); ents.clear();
  G.mine = [];
  G.mps = opts.menPerSquad || SQ;
  G.day = opts.day || 1;
  G.lv = clampLevel(opts.level || 0);
  G.spd = 1; G.pause = G.mode==="defend"; G.sel = null; G.tool = null; G.showW = false; G.cine = G.mode==="defend";
  syncViewToggles();
  const ov = document.getElementById('siegeOverlay');
  ov.classList.remove('panel-closed','outcome-open','replay-open');
  ov.classList.add('open');
  ov.classList.toggle('attack-view',G.mode==='attack');
  $('pt').hidden = false;
  $('pt').textContent = t('Hide orders');
  document.body.style.overflow = 'hidden';
  yaw = yawT = PI / 4; zoom = 1; tgt.x = 0; tgt.z = 0; focus = null; userMoved = 0;
  if (cfg.mode === 'attack') {
    const lvl = clampLevel(cfg.level || 0, 3);
    if (cfg.rec || cfg.outpost) {
      G.city = lvl;
      useTerrain(G.sample ? fieldKey() : 'camp');
      const bl = modeLayout(cfg);
      const ring = r => {
        for (let a = 0; a < r * 8; a++) {
          const th = a / (r * 8) * PI * 2, x = Math.round(C + Math.cos(th) * r), y = Math.round(C + Math.sin(th) * r);
          if (x > 0 && y > 0 && x < N - 1 && y < N - 1 && !bl.some(o => o.x === x && o.y === y)) bl.push(mkbL('wall', x, y, 1));
        }
      };
      if (cfg.rec) {
        const amt = cfg.loot || 0, max = cfg.lootMax || amt, share = Math.round(amt / 3);
        [[-3, -2], [3, -2], [-4, 3]].forEach((d, i) => bl.push(mkbL(i % 2 ? 'pen' : 'granary', C + d[0], C + d[1], 1, i === 2 ? Math.round(max * .5) : share)));
        ring(5);
        bl.push(mkbL('palace', C, C - 2, 1));
      } else {
        // Compact raider encampment using the campaign siege's detailed props.
        const chief = mkbL('palace',C,C,1);
        chief.hp = chief.max = 950;
        bl.push(chief);
        for (const [dx,dy,level] of [[-3,-2,3],[3,-2,2],[-3,2,2],[3,2,3],[0,-4,1]]){
          bl.push(mkbL('tent',C+dx,C+dy,level));
        }
        bl.push(mkbL('granary',C-2,C,1,30),mkbL('pen',C+2,C,1,45));
        if (lvl >= 2) bl.push(mkbL('tower',C-5,C-4,1),mkbL('tower',C+5,C+4,1));
      }
      newSim(bl, [], 'attack', cfg.reserve ?? 600);
      const s = G.sim;
      s.go = false; s.rec = !!cfg.rec; s.recAmt = 0; s.lostA = 0; s.lostD = 0;
      const kinds=outpostGuardRoster(lvl,cfg.outpost);
      const gc = cfg.practice ? 1 : 2 + lvl * 2;
      const campRng = rng(seed);
      for (let g = 0; g < gc; g++) {
        const t = kinds[g % kinds.length];
        let gx = C, gy = C + 3;
        for (let k = 0; k < 40; k++) {
          gx = 1 + Math.floor(campRng() * (N - 2)); gy = 1 + Math.floor(campRng() * (N - 2));
          if (Math.hypot(gx - C, gy - C) < 9 && reachOK(gx, gy) && !bl.some(o => o.x === gx && o.y === gy)) break;
        }
        const q = mkq('D', t, gx + .5, gy + .5, cfg.menPerSquad || G.mps); q.st = 'engage'; s.sq.push(q);
      }
      G.tool = 'sword';
      say(t(cfg.rec ? 'Charge! Break their camp and reclaim the plunder.' : 'The raider camp lies before you. Deploy, then advance.'));
    } else {
      setCity(lvl, !!cfg.cityZone || lvl === 3);
      const s = G.sim;
      if (Number.isFinite(cfg.reserve)) s.res = cfg.reserve;
      s.recAmt = 0; s.lostA = 0; s.lostD = 0;
      if (cfg.title) s.txt = '';
    }
  } else {
    useTerrain(G.sample ? fieldKey() : 'camp');
    G.mine = modeLayout(cfg);
    runHostRaid();
    if (cfg.squadType && T[cfg.squadType]) { G.tool = cfg.squadType; ui(); }
  }
  running = true;
  proj(); ui(); updateBattleHud(G.sim);
  if (!raf) raf = requestAnimationFrame(loop);
}

window.Siege = { open, close, syncAudioMix,
  briefing(cfg, cb) {
    const ov = document.createElement('div');
    ov.className = 'overlay open';
    ov.id = 'siegeBriefOverlay';
    ov.innerHTML = `<div class="modal">
  <h2>${t(cfg.title || 'Battle')}</h2>
  <div class="modal-sub">${t(cfg.subtitle || '')}</div>
  <p class="modal-body" style="white-space:pre-wrap">${t(cfg.body || '')}</p>
  <div class="modal-actions">
    <button class="primary" data-brief="go">${t(cfg.goLabel || 'Battle')}</button>
    <button class="ghost" data-brief="no">${t("Withdraw")}</button>
  </div></div>`;
    document.body.appendChild(ov);
    const done = go => { ov.remove(); cb(go); };
    ov.querySelector('[data-brief=go]').addEventListener('click', () => done(true));
    ov.querySelector('[data-brief=no]').addEventListener('click', () => done(false));
  },
  _sim: () => replay?.original||G.sim,
  _advance: dt => { if (G.sim && !G.sim.over && !G.sim.paused) step(dt); },
  _done: () => ended,
  _proj: () => proj(),
  _deploy: (t, x, y) => {
    if (!G.sim || G.sim.over || !T[t]) return null;
    const side = G.sim.mode === 'defend' ? 'D' : 'A';
    const q = mkq(side, t, x + .5, y + .5, G.mps);
    if (side === 'A') { q.adv = false; } else { q.st = 'engage'; }
    G.sim.sq.push(q);
    return q;
  },
  _launch: () => { if (G.sim && G.sim.mode === 'attack') { G.sim.go = true; G.sim.sq.forEach(q => { if (q.side === 'A') { q.adv = true; q.ot = null; } }); } },
  CITY_NAMES
};


})();
