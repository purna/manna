/* City Gate — UI layer.
 * Renders engine state into the markup in index.html (elements are found by
 * data-cg="…" attributes inside the root element, so several roots or an embedded
 * fragment work fine). Contains no game rules. */
(function (g) {
  'use strict';
  const CG = (g.CityGate = g.CityGate || {});
  const TIER = ['', 'Routine', 'Contested', 'Complex'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  const sign = (n) => (n > 0 ? '+' + n : String(n));

  function mount(root, engine, options) {
    options = options || {};
    const cfg = engine.cfg, data = engine.data;
    const localize = () => CG.Locale?.localizeTree(root);
    const caseReading = (c, value) => CG.Locale?.caseReadingText(c, value) ?? value;
    const tr = value => CG.Locale?.text(value) || value;
    const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const $ = (n) => root.querySelector('[data-cg="' + n + '"]');
    const $$ = (n) => Array.prototype.slice.call(root.querySelectorAll('[data-cg="' + n + '"]'));
    const ui = { view: 'bench', selected: null, wager: 'cautious', summary: null, codexFocus: null, caseKey: null, timer: null, resetArmed: false, lawOpen: false, lawReturnFocus: null };

    /* ---------- helpers ---------- */
    function codexLocked() {
      const u = engine.cur();
      return !!(u && !u.done && u.deadline && engine.difficulty().codexLockedWhenTimed);
    }
    function setHidden(el, hide) { if (el) el.classList.toggle('is-hidden', !!hide); }
    function fmtTime(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

    /* ---------- related-law modal ----------
     * A focused sheet showing only the statutes tied to the current petition.
     * Mobile-first: bottom sheet on phones, centred card on desktop; the body
     * scrolls vertically only, and background scrolling is locked. */
    let lawReturnFocus = null;
    function openLawModal(codexIds) {
      const modal = $('law-modal'), body = $('law-modal-body'), sub = $('law-modal-sub');
      if (!modal || !body) return;
      ui.lawOpen = true;
      lawReturnFocus = root.contains(document.activeElement) ? document.activeElement : null;
      const c = engine.currentCase();
      const titleEl = modal.querySelector('.cg-law-modal-title');
      if (titleEl) titleEl.textContent = 'Related Law';
      sub.textContent = c ? 'Statutes for “' + c.title + '”' : 'Entries from the Mosaic Codex';
      const ids = codexIds && codexIds.length ? codexIds : null;
      const list = ids ? data.codex.filter((x) => ids.indexOf(x.id) !== -1) : [];
      setModalBody(body, list, !!ids && !list.length);
      setHidden(modal, false);
      document.documentElement.classList.add('cg-law-modal-open'); /* lock page scroll */
      const x = modal.querySelector('.cg-law-modal-x');
      if (x) { try { x.focus({ preventScroll: true }); } catch (e) { x.focus(); } }
    }
    function setModalBody(body, list, none) {
      const html = none || !list.length
        ? '<p class="cg-law-modal-empty">No related statutes recorded for this petition.</p>'
        : list.map((x) =>
          '<article class="codex-card"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;align-items:center;"><span class="' + (x.jurisdiction.indexOf('Karet') !== -1 ? 'badge-brass' : 'badge-emerald') + '">' + esc(x.jurisdiction) +
          '</span><span class="input-label" style="margin:0;">' + esc(x.category) + '</span></div><h3 class="codex-card-title">' + esc(x.offence) + '</h3><p style="margin:0;font-weight:600;color:var(--on-primary-container);">' + esc(x.penalty) +
          '</p><p style="margin:0;font-size:.9rem;color:var(--on-surface-variant);">' + esc(x.rationale) + '</p><div class="citation-row" style="margin:auto 0 0;padding-top:6px;">' + x.citations.map((c) => '<span class="citation-chip">' + esc(c) + '</span>').join('') + '</div></article>').join('');
      if (body.__cgLaw !== html) { body.innerHTML = html; body.__cgLaw = html; }
      body.scrollTop = 0; /* always open at the top of the statutes */
    }
    function closeLawModal() {
      const modal = $('law-modal');
      if (!modal || !ui.lawOpen) return;
      ui.lawOpen = false;
      setHidden(modal, true);
      document.documentElement.classList.remove('cg-law-modal-open');
      const back = lawReturnFocus;
      lawReturnFocus = null;
      if (back && root.contains(back) && back.focus) { try { back.focus({ preventScroll: true }); } catch (e) { back.focus(); } }
    }
    function openFullCodex() {
      closeLawModal();
      ui.codexFocus = engine.currentCase() ? engine.currentCase().codex.slice() : null;
      switchView('codex');
    }

    /* ---------- views ---------- */
    function switchView(v) {
      if (v === 'codex' && codexLocked()) return;
      ui.view = v;
      $$('view').forEach((el) => setHidden(el, el.getAttribute('data-view') !== v));
      $$('tab').forEach((el) => el.setAttribute('aria-selected', el.getAttribute('data-view') === v ? 'true' : 'false'));
      if (v === 'codex') renderCodex();
      if (v === 'record') renderRecord();
    }

    /* ---------- metrics & sidebar ---------- */
    function renderMetrics() {
      const st = engine.state, s = st.session, band = engine.getBand();
      const cal = s ? s.calendar : engine.calendar(st.round + 1);
      $('m-day').textContent = 'Year ' + cal.year + ' · M' + cal.month;
      $('m-day-cap').textContent = 'Round ' + cal.round + ' of ' + cfg.calendar.roundsPerYear * cfg.calendar.years;
      $('m-standing').textContent = st.standing;
      const cap = $('m-standing-cap'); cap.textContent = band.label;
      cap.className = 'arch-caption' + (band.tone === 'warning' ? ' is-warning' : band.tone === 'error' ? ' is-error' : '');
      $('m-streak').textContent = st.streak;
      const nextAt = cfg.scoring.streakBonus.filter((b) => b.at > st.streak)[0];
      let bonus = 0; cfg.scoring.streakBonus.forEach((b) => { if (st.streak >= b.at) bonus = b.bonus; });
      $('m-streak-cap').textContent = (bonus ? '+' + Math.round(bonus * 100) + '% bonus' : 'No bonus yet') + (nextAt ? ' · next at ' + nextAt.at : '');
      const rank = engine.getRank(), nr = engine.nextRank();
      $('m-rank').textContent = rank.title;
      $('m-rank-cap').textContent = 'Renown ' + st.renown.toLocaleString('en-GB') + (nr ? ' · next: ' + nr.title + ' at ' + engine.rankMin(nr).toLocaleString('en-GB') : '');
      $('nav-progress').textContent = s ? s.results.length + '/' + s.cases.length : 'Idle';
      $('nav-codex').textContent = data.codex.length;
      const sel = $('difficulty'); if (sel.value !== st.difficulty) sel.value = st.difficulty;
      $('difficulty-note').textContent = engine.difficulty().blurb;
    }

    function renderSidebar() {
      const st = engine.state, s = st.session, band = engine.getBand();
      const dock = $('docket');
      if (s) {
        dock.innerHTML = s.cases.map((c, i) => {
          const r = s.results[i];
          const cls = r ? (r.accurate ? 'is-blessed' : 'is-penalised') : (i === s.index ? 'is-current' : '');
          return '<span class="docket-dot ' + cls + '" title="' + esc(c.category) + '">' + (i + 1) + '</span>';
        }).join('');
      } else dock.innerHTML = '<span class="communal-outcome">No hearing in progress.</span>';

      $('powers').innerHTML = Object.keys(cfg.powerups).map((k) => {
        const p = cfg.powerups[k], n = st.inventory[k];
        return '<div class="cg-power' + (n ? '' : ' is-empty') + '" title="' + esc(p.blurb) + '"><span class="cg-power-icon">' + p.icon + '</span><span>' + esc(p.label) +
          '<small>' + esc(p.blurb) + '</small></span><span class="cg-power-count">' + n + '/' + p.max + '</span></div>';
      }).join('');

      const fill = $('standing-fill');
      fill.style.width = st.standing + '%';
      fill.className = 'meter-fill' + (band.tone === 'warning' ? ' is-strained' : band.tone === 'error' ? ' is-imperilled' : '');
      $('band-label').textContent = band.label;
      $('band-text').textContent = band.narrative;

      const items = st.log.slice(-6).reverse();
      $('chronicle').innerHTML = items.length ? items.map((e) =>
        '<li class="chronicle-item' + (e.accurate ? '' : ' is-penalty') + '"><span class="chronicle-title">Round ' + e.round + ': ' + esc(e.title) +
        '</span><span class="chronicle-desc">' + (e.accurate ? 'Righteous' : 'Flawed') + ' · Standing ' + sign(e.delta) + '</span></li>').join('')
        : '<li class="chronicle-item"><span class="chronicle-desc">Your first ruling will be recorded here.</span></li>';
    }

    /* ---------- bench ---------- */
    function renderBench() {
      const st = engine.state, s = st.session;
      const start = $('start-screen'), stage = $('case-stage'), sum = $('summary');
      stopTimer();
      if (ui.summary) { setHidden(start, true); setHidden(stage, true); setHidden(sum, false); renderSummary(); return; }
      setHidden(sum, true);
      if (!s) { setHidden(stage, true); setHidden(start, false); renderStart(); return; }
      setHidden(start, true); setHidden(stage, false);

      const key = s.round + ':' + s.index;
      if (ui.caseKey !== key) { ui.caseKey = key; ui.selected = null; ui.wager = 'cautious'; }
      const c = engine.currentCase(), u = engine.cur();
      CG.Locale?.registerCase(c);

      $('case-cat').textContent = c.category;
      $('case-tier').textContent = 'Tier ' + c.tier + ' · ' + TIER[c.tier] + (c.review ? ' · Review' : '');
      $('case-title').textContent = c.title;
      $('case-witness').textContent = c.witness;
      $('case-petition').textContent = caseReading(c, c.petition);
      $('case-evidence').textContent = c.evidence ? 'Evidence note: ' + c.evidence : '';
      let context=$('case-reading-context');
      if(!context){context=document.createElement('details');context.dataset.cg='case-reading-context';context.className='cg-reading-context';$('case-petition').after(context);}
      CG.Locale?.renderLawContext(context,c);
      const pr = $('pressure');
      if (c.pressure) { pr.innerHTML = '<strong>A whisper at your ear.</strong> ' + esc(c.pressure.text); setHidden(pr, false); } else setHidden(pr, true);

      renderTools(c, u);
      renderWager(u);
      renderOptions(c, u);

      setHidden($('appeal'), !u.pendingWrong);
      setHidden($('submit-row'), u.done || !!u.pendingWrong);
      const submit = $('submit'); submit.disabled = !ui.selected || u.done;
      $('submit-status').textContent = ui.selected ? '' : 'Choose a ruling to continue.';

      const fb = $('feedback'), nextRow = $('next-row');
      if (u.done) {
        fb.innerHTML = feedbackHtml(c, u.verdict); fb.className = 'feedback-panel ' + (u.verdict.accurate ? 'is-blessing' : 'is-penalty'); setHidden(fb, false);
        setHidden(nextRow, false);
        $('next').textContent = s.index < s.cases.length - 1 ? 'Next Petition' : 'Close the Session';
      } else { setHidden(fb, true); setHidden(nextRow, true); }

      startTimer(u);
      renderMetrics(); renderSidebar();
    }

    function renderStart() {
      const st = engine.state, cal = engine.calendar(st.round + 1), n = cfg.session.casesPerSession;
      $('start-text').textContent = 'Court is in session for Year ' + cal.year + ', Month ' + cal.month + '. ' + n + ' petition' + (n > 1 ? 's await' : ' awaits') +
        ' your judgement. Your Standing is ' + st.standing + ' (' + engine.getBand().label + ').';
      const b = $('begin'); b.textContent = 'Hear Today\'s Petitions'; b.onclick = () => { ui.summary = null; engine.startSession({ round: st.round + 1 }); ui.view = 'bench'; switchView('bench'); renderAll(); };
      const ls = st.lastSession;
      $('last-session').innerHTML = ls ? '<h3 class="section-subhead cg-spaced">Last Session</h3><p class="rationale-text">Round ' + ls.round + ': ' + ls.correctCount + ' of ' + ls.total +
        ' righteous. Standing ' + sign(ls.standingDelta) + ', Renown +' + ls.renownGained + '.</p>' : '';
    }

    function renderTools(c, u) {
      const hint = engine.canUseHint(), btnHint = $('btn-hint');
      const inv = engine.state.inventory;
      if (u.done || u.pendingWrong) { $$('tools').forEach((t) => setHidden(t, true)); setHidden($('hint-panel'), !(u.hintStage > 0 || u.freeHint) ); }
      else $$('tools').forEach((t) => setHidden(t, false));
      if (hint) {
        btnHint.textContent = hint.label + ' (−' + hint.cost + ' Standing, ×' + hint.winMult + ' reward)'; btnHint.disabled = false;
      } else { btnHint.textContent = (u.hintStage > 0 || u.freeHint) ? 'All counsel received' : 'No counsel available on this difficulty'; btnHint.disabled = true; }
      btnHint.onclick = () => { engine.useHint(); renderBench(); };

      const bs = $('btn-scroll');
      setHidden(bs, inv.scroll < 1 || u.freeHint);
      bs.textContent = cfg.powerups.scroll.icon + ' Use Scroll of the Elders (' + inv.scroll + ')';
      bs.onclick = () => { engine.useScroll(); renderBench(); };

      const bw = $('btn-witness');
      setHidden(bw, inv.witness < 1 || u.removed.length > (u.appealed ? 1 : 0));
      bw.textContent = cfg.powerups.witness.icon + ' Call a Second Witness (' + inv.witness + ')';
      bw.onclick = () => { engine.useWitness(); renderBench(); };

      const bc = $('btn-codex'), locked = codexLocked();
      bc.disabled = locked; bc.textContent = locked ? 'Codex closed during timed hearing' : 'Open the Codex';
      bc.onclick = () => { ui.codexFocus = c.codex.slice(); switchView('codex'); };

      const hp = $('hint-panel');
      if (u.hintStage >= 1 || u.freeHint) {
        let html = '<strong>Torah principle:</strong> ' + esc(caseReading(c, c.hint));
        if (u.hintStage >= 2) html += '<br><strong>Elders point you to:</strong> ' + c.citations.map(x => esc(caseReading(c, x))).join('; ');
        hp.innerHTML = html; setHidden(hp, false);
      } else setHidden(hp, true);
    }

    function renderWager(u) {
      const box = $('wager-box'); setHidden(box, u.done || u.appealed || !!u.pendingWrong);
      $('wager-row').innerHTML = Object.keys(cfg.scoring.wagers).map((k) => {
        const w = cfg.scoring.wagers[k];
        return '<button type="button" class="cg-wager-btn' + (ui.wager === k ? ' is-selected' : '') + '" data-wager="' + k + '"><strong>' + esc(w.label) + '</strong><span>' + esc(w.note) + '</span></button>';
      }).join('');
      $$('wager-row').forEach((row) => Array.prototype.forEach.call(row.querySelectorAll('[data-wager]'), (b) => {
        b.onclick = () => { ui.wager = b.getAttribute('data-wager'); renderWager(u); };
      }));
    }

    function renderOptions(c, u) {
      const list = $('options'); const v = u.verdict;
      list.innerHTML = c.options.map((o, i) => {
        const removed = u.removed.indexOf(o.id) !== -1;
        let cls = 'option-btn';
        if (u.done) {
          if (o.id === c.correctId) cls += ' is-correct'; else if (v && o.id === v.chosenId) cls += ' is-wrong';
          else if (removed) cls += ' is-removed';
        } else {
          if (removed) cls += ' is-removed';
          if (ui.selected === o.id) cls += ' is-selected';
        }
        const disabled = u.done || removed || !!u.pendingWrong;
        const tag = c.pressure && c.pressure.optionId === o.id && !u.done ? '<div class="cg-bribe-tag">' + esc(c.pressure.tag) + '</div>' : '';
        return '<button type="button" class="' + cls + '" data-opt="' + esc(o.id) + '" role="radio" aria-checked="' + (ui.selected === o.id) + '"' + (disabled ? ' disabled' : '') + '>' +
          '<span class="option-letter">' + String.fromCharCode(65 + i) + '</span><span><span class="option-title">' + esc(o.label) + '</span><span class="option-desc">' + esc(o.summary) + '</span>' + tag + '</span></button>';
      }).join('');
      Array.prototype.forEach.call(list.querySelectorAll('[data-opt]'), (b) => {
        b.onclick = () => { ui.selected = b.getAttribute('data-opt'); renderBench(); };
      });
    }

    function feedbackHtml(c, v) {
      /* Kept deliberately short: the issue, the magistrate's choice, and what
       * the Torah required — everything else lives in the Codex (button below). */
      let head;
      if (v.timedOut) head = 'The Hour Has Passed';
      else if (v.accurate) head = 'Righteous Ruling';
      else if (v.appealed && v.rawCorrect) head = 'Appeal Granted';
      else head = 'Flawed Ruling';
      const pos = v.standingDelta >= 0;
      let h = '<h3 class="feedback-heading">' + head + '</h3>' +
        '<p><span class="cg-delta ' + (pos ? 'is-pos' : 'is-neg') + '">Standing ' + sign(v.standingDelta) + '</span> · <span class="cg-delta is-pos">Renown +' + v.renown + '</span></p>' +
        '<p><strong>The issue:</strong> ' + esc(v.title) + '</p>' +
        '<p><strong>Your ruling:</strong> ' + esc(v.chosenLabel || 'No ruling given') + '</p>';
      if (!v.rawCorrect || v.timedOut) {
        h += '<p><strong>The Torah\u2019s ruling:</strong> ' + esc(v.correctLabel) + '</p>' +
          '<p class="rationale-text">' + esc(caseReading(c, c.rationale)) + '</p>';
      }
      return h;
    }

    function renderSummary() {
      const r = ui.summary, el = $('summary'), tone = r.standingDelta >= 0;
      el.innerHTML = '<h2 class="case-title">Court Adjourned</h2>' +
        '<p class="petition-text">Year ' + r.calendar.year + ', Month ' + r.calendar.month + ' (round ' + r.round + '): ' + r.correctCount + ' of ' + r.total + ' rulings upheld the Torah' + (r.flawless ? ' <span class="badge-brass">Flawless session</span>' : '') + '.</p>' +
        '<div class="cg-summary-grid">' +
          '<div class="cg-stat"><b class="cg-delta ' + (tone ? 'is-pos' : 'is-neg') + '">' + sign(r.standingDelta) + '</b><span>Standing (' + r.standingBefore + ' → ' + r.standingAfter + ')</span></div>' +
          '<div class="cg-stat"><b>+' + r.renownGained + '</b><span>Renown earned</span></div>' +
          '<div class="cg-stat"><b>' + r.streak + '</b><span>Righteous run</span></div>' +
          '<div class="cg-stat"><b>' + esc(r.rank.title) + '</b><span>Current rank</span></div>' +
        '</div>' +
        (r.drift ? '<p class="rationale-text">Between court days the nation drifts toward its ordinary state: ' + sign(r.drift) + ' Standing.</p>' : '') +
        r.cases.map((c) => '<div class="cg-case-row"><span>' + esc(c.title) + ' <small>(' + esc(c.category) + ')</small></span><span class="' + (c.correct ? 'cg-log-ok' : 'cg-log-bad') + '">' + (c.timedOut ? 'Timed out' : c.correct ? 'Righteous' : 'Flawed') + ' · ' + sign(c.standingDelta) + '</span></div>').join('') +
        '<p class="communal-outcome"><strong>' + esc(r.band.label) + '.</strong> ' + esc(engine.getBand().narrative) + '</p>' +
        ((r.newBadges.length || r.powerupsEarned.length) ? '<div class="cg-earned">' + r.newBadges.map((b) => '<span class="badge-brass">★ ' + esc(b.label) + ' of ' + esc(b.category) + '</span>').join('') +
          r.powerupsEarned.map((k) => '<span class="badge-emerald">' + cfg.powerups[k].icon + ' ' + esc(cfg.powerups[k].label) + '</span>').join('') + '</div>' : '') +
        '<div class="action-row"><div class="return-action"><div class="return-divider" aria-hidden="true"></div><button type="button" class="btn-primary" data-cg="continue">Return to the Chronicle</button></div></div>';
      el.querySelector('[data-cg="continue"]').onclick = () => { ui.summary = null; if (options.onContinue) options.onContinue(r); renderAll(); };
      renderMetrics(); renderSidebar();
    }

    /* ---------- timer ---------- */
    function stopTimer() { if (ui.timer) { clearInterval(ui.timer); ui.timer = null; } setHidden($('timer-chip'), true); setHidden($('timer-bar'), true); }
    function startTimer(u) {
      if (!u.deadline || u.done) return;
      const chip = $('timer-chip'), bar = $('timer-bar'), fill = $('timer-fill');
      setHidden(chip, false); setHidden(bar, false);
      const tick = () => {
        const left = u.deadline - Date.now();
        chip.textContent = '⏳ ' + fmtTime(left);
        const urgent = left < 10000; chip.classList.toggle('is-urgent', urgent); fill.classList.toggle('is-urgent', urgent);
        fill.style.width = Math.max(0, Math.min(100, (left / (u.seconds * 1000)) * 100)) + '%';
        if (left <= 0) { engine.timeout(); renderAll(); }
      };
      tick(); if (!u.done) ui.timer = setInterval(tick, 250);
    }

    /* ---------- codex ---------- */
    function populateCodexFilters() {
      const cat = $('codex-category'), jur = $('codex-jurisdiction');
      cat.innerHTML = '<option value="all">All domains</option>' + cfg.categories.map((c) => '<option value="' + esc(c.id) + '">' + esc(c.label) + '</option>').join('');
      const jurs = []; data.codex.forEach((x) => { if (jurs.indexOf(x.jurisdiction) === -1) jurs.push(x.jurisdiction); });
      jur.innerHTML = '<option value="all">All jurisdictions</option>' + jurs.map((j) => '<option value="' + esc(j) + '">' + esc(j) + '</option>').join('');
      $('ane-body').innerHTML = data.ane.map((r) => '<tr><td><strong>' + esc(r.dimension) + '</strong></td><td style="color:var(--on-surface-variant)">' + esc(r.ane) + '</td><td>' + esc(r.mosaic) + '</td></tr>').join('');
    }
    function renderCodex() {
      const q = normalize($('codex-search').value.trim()), cat = $('codex-category').value, jur = $('codex-jurisdiction').value;
      const focus = ui.codexFocus;
      const list = data.codex.filter((x) => {
        if (focus && focus.length && focus.indexOf(x.id) === -1) return false;
        if (cat !== 'all' && x.category !== cat) return false;
        if (jur !== 'all' && x.jurisdiction !== jur) return false;
        if (q && !normalize([x.offence,x.penalty,x.rationale,x.category,x.jurisdiction,...x.citations].flatMap(v=>[v,tr(v)]).join(' ')).includes(q)) return false;
        return true;
      });
      $('codex-focus-note').textContent = focus && focus.length ? 'Showing the entries related to the petition you were hearing.' : '';
      setHidden($('codex-clear'), !(focus && focus.length));
      $('codex-grid').innerHTML = list.length ? list.map((x) =>
        '<article class="codex-card"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;align-items:center;"><span class="' + (x.jurisdiction.indexOf('Karet') !== -1 ? 'badge-brass' : 'badge-emerald') + '">' + esc(x.jurisdiction) +
        '</span><span class="input-label" style="margin:0;">' + esc(x.category) + '</span></div><h3 class="codex-card-title">' + esc(x.offence) + '</h3><p style="margin:0;font-weight:600;color:var(--on-primary-container);">' + esc(x.penalty) +
        '</p><p style="margin:0;font-size:.9rem;color:var(--on-surface-variant);">' + esc(x.rationale) + '</p><div class="citation-row" style="margin:auto 0 0;padding-top:6px;">' + x.citations.map((c) => '<span class="citation-chip">' + esc(c) + '</span>').join('') + '</div></article>').join('')
        : '<div class="codex-card" style="grid-column:1/-1;text-align:center;"><p style="margin:0;">No entries match your filter.</p></div>';
    }

    /* ---------- record ---------- */
    function renderRecord() {
      const st = engine.state, acc = engine.lifetimeAccuracy(), roll = engine.rollingAccuracy();
      const pct = (v) => (v === null ? '—' : Math.round(v * 100) + '%');
      /* Only the numbers the player governs: how much they have served and
         how well. Standing, renown and difficulty live elsewhere in the UI. */
      $('rec-stats').innerHTML = '<dl class="cg-kv">' +
        [['Court days completed', st.stats.sessions], ['Petitions judged', st.stats.judged], ['Lifetime accuracy', pct(acc)], ['Recent accuracy (last ' + cfg.rolling.window + ')', pct(roll)],
         ['Rank', engine.getRank().title], ['Petitions with counsel', st.stats.hinted]]
        .map((r) => '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>').join('') + '</dl>';
      $('rec-domains').innerHTML = cfg.categories.map((c) => {
        const d = st.stats.byDomain[c.id] || { j: 0, c: 0 }, p = d.j ? Math.round((d.c / d.j) * 100) : 0, b = st.badges[c.id];
        const bl = b ? cfg.domainBadges.filter((x) => x.id === b)[0].label : null;
        return '<div class="cg-bar-row"><span>' + esc(c.short) + (bl ? '<span class="cg-badge-chip is-' + b + '">' + esc(bl) + '</span>' : '') + '</span><div class="cg-bar"><div style="width:' + p + '%"></div></div><span>' + (d.j ? p + '% (' + d.j + ')' : '—') + '</span></div>';
      }).join('');
      const rc = st.records;
      $('rec-records').innerHTML = '<dl class="cg-kv">' + [['Best righteous run', rc.bestStreak], ['Flawless court days', st.stats.perfectSessions]].map((r) => '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>').join('') + '</dl>';
      const ep = engine.getEpilogue();
      $('rec-epilogue').innerHTML = '<h4 class="feedback-heading">' + esc(ep.title) + '</h4><p class="rationale-text">' + esc(ep.text) + '</p>';
      const rows = st.log.slice(-40).reverse();
      $('rec-log').innerHTML = rows.length ? '<table><thead><tr><th>Rd</th><th>Petition</th><th>Result</th><th class="num-cell">Standing</th><th class="num-cell">Renown</th></tr></thead><tbody>' +
        rows.map((e) => '<tr><td>' + e.round + '</td><td>' + esc(e.title) + '</td><td class="' + (e.accurate ? 'cg-log-ok' : 'cg-log-bad') + '">' + (e.accurate ? 'Righteous' : 'Flawed') +
          '</td><td class="num-cell">' + sign(e.delta) + '</td><td class="num-cell">' + e.renown + '</td></tr>').join('') + '</tbody></table>'
        : '<p class="rationale-text">No rulings yet.</p>';
      const v = engine.variantStats();
      $('variant-footer').textContent = v.seenVariants + ' of ' + v.totalVariants + ' petitions heard this term.';
      const rb = $('reset'); rb.textContent = ui.resetArmed ? 'Click again to confirm: archives this term' : 'Begin a New Term'; rb.className = ui.resetArmed ? 'btn-danger-armed' : 'btn-secondary';
    }

    function exportCsv() {
      const rows = [['round', 'petition', 'domain', 'tier', 'result', 'standing_delta', 'renown', 'your_ruling', 'correct_ruling', 'wager', 'counsel', 'appealed', 'bribed']]
        .concat(engine.state.log.map((e) => [e.round, e.title, e.category, e.tier, e.accurate ? 'righteous' : 'flawed', e.delta, e.renown, e.chosen, e.correct, e.wager, e.hint || '', e.appealed, e.bribed]));
      const csv = rows.map((r) => r.map((x) => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\n');
      try {
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'city-gate-rulings.csv';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
      } catch (e) { /* unavailable in this environment */ }
    }

    /* ---------- wiring ---------- */
    function renderAll() { renderMetrics(); renderSidebar(); renderBench(); if (ui.view === 'codex') renderCodex(); if (ui.view === 'record') renderRecord(); }

    function init() {
      const sel = $('difficulty');
      sel.innerHTML = Object.keys(cfg.difficulties).map((k) => '<option value="' + k + '">' + esc(cfg.difficulties[k].label) + '</option>').join('');
      sel.onchange = () => { engine.setDifficulty(sel.value); renderMetrics(); };
      populateCodexFilters();
      $$('tab').forEach((t) => { t.onclick = () => switchView(t.getAttribute('data-view')); });
      ['codex-search', 'codex-category', 'codex-jurisdiction'].forEach((n) => { $(n).oninput = renderCodex; $(n).onchange = renderCodex; });
      $('codex-clear').onclick = () => { ui.codexFocus = null; renderCodex(); };
      $('submit').onclick = () => {
        const res = engine.submit(ui.selected, ui.wager); if (!res) return;
        if (res.status === 'appealOffer') ui.selected = null;
        renderAll();
      };
      $('appeal-yes').onclick = () => { engine.useAppeal(); ui.selected = null; renderAll(); };
      $('appeal-no').onclick = () => { engine.declineAppeal(); renderAll(); };
      $('next').onclick = () => { const r = engine.next(); if (r && r.status === 'complete') ui.summary = r.result; ui.selected = null; renderAll(); };
      $('inspect').onclick = () => { const c = engine.currentCase(); openLawModal(c ? c.codex : null); };
      $('export').onclick = exportCsv;
      $('reset').onclick = () => { if (!ui.resetArmed) { ui.resetArmed = true; renderRecord(); return; } ui.resetArmed = false; engine.reset(); ui.summary = null; renderAll(); renderRecord(); };
      engine.on('sessionStart', () => { CG.Locale?.registerCases(engine.state.session?.cases); ui.summary = null; renderAll(); });
      engine.on('reset', () => { ui.summary = null; renderAll(); });
      $('law-modal-close').onclick = closeLawModal;
      $('law-modal-codex').onclick = openFullCodex;
      switchView('bench'); renderAll();
    }

    CG.Locale?.registerCases(engine.state.session?.cases);
    init();
    localize();
    if (CG.Locale && typeof MutationObserver !== 'undefined') {
      // Rendering remains English/canonical; translate only the display nodes.
      const observer = new MutationObserver(localize);
      observer.observe(root,{childList:true,subtree:true,characterData:true});
    }
    CG.Locale?.onChange(() => { localize(); if (ui.view === 'codex') { renderCodex(); localize(); } });
    return { render: renderAll, switchView: switchView, state: ui };
  }

  CG.UI = { mount: mount };
})(typeof globalThis !== 'undefined' ? globalThis : window);
