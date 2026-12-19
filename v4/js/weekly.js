/*
 * MANNA weekly campaign core.
 *
 * The shared weekly condition model from docs/SOURCE_OF_TRUTH.md: the camp is
 * tracked by five condition scores — health (wellbeing), food (hunger),
 * water (thirst), faith and order/peace. Scores run 0-100; any score reaching
 * zero ends the campaign with an explanation of what failed.
 *
 * Kept dependency-free and deterministic (no randomness) so the same
 * resolution can run in the browser and in Node tests. The game exposes this
 * as window.MannaWeekly.
 */
(function (root) {
  'use strict';

  /* Calendar defaults from the source of truth: the week is the main
     management turn; months and years remain milestones. Four weekly turns
     per campaign month (48 weeks per campaign year) is the documented pacing
     default for validation — the live build currently plays one week-month of
     seven day/night cycles per campaign month, twelve per year. */
  const CALENDAR = {
    weeksPerMonth: 4,
    monthsPerYear: 12,
    daysPerWeek: 7, // live day/night cycles inside one week-month
  };

  const TRACK_DEFS = [
    ['health', 'Health / wellbeing'],
    ['food', 'Hunger / food security'],
    ['water', 'Thirst / water security'],
    ['faith', 'Faith'],
    ['order', 'Order / peace'],
  ];

  /* Balance defaults. These are provisional, documented numbers for the first
     playable validation, not final balancing commitments. */
  const DEFAULTS = {
    foodLossPerShortDay: 6, // hunger per day the camp was not fed
    waterLossPerThirstyWeek: 10, // thirst per week the wells ran dry
    healthLossPerSick: 0.8, // wellbeing per sick person each week
    healthLossPerFailingTrack: 9, // wellbeing when food/water collapse below 25
    faithGainFedWeek: 2,
    faithLossPerShortDay: 1.5,
    faithLossPerRebellion: 9,
    orderGainPeacefulWeek: 2,
    orderLossPerRebellion: 11,
    orderLossPerStolen: 4, // unrest after raiders carried plunder away
    orderLossPerBattleLost: 8,
    countsOnWeeksFed: 4, // fully fed weeks needed before camp tracks can rise
  };

  const clamp01 = (v) => Math.max(0, Math.min(100, Math.round(v)));

  function createCampTracks() {
    return { health: 100, food: 100, water: 100, faith: 100, order: 100 };
  }

  /** Fresh weekly campaign state; week counters and condition tracks. */
  function createWeeklyState(startWeek = 1) {
    return {
      week: Math.max(1, Math.floor(startWeek)),
      tracks: createCampTracks(),
      weeksFedStreak: 0,
      gameOver: null, // { track, title } when a condition score reached zero
    };
  }

  function defaultWeekEvents() {
    return {
      daysShort: 0, // days the camp went without enough food this week
      thirsty: false, // the camp's water ran out during the week
      sick: 0, // people currently ill at week's end
      mansScared: 0, // (unused safety field)
      tribeRebellions: 0,
      raids: 0,
      raidersDefeated: 0,
      stolen: 0, // manna and flocks carried off by raiders
      battles: 0,
      battlesWon: 0,
      judgementsGood: 0,
      judgementsPoor: 0,
    };
  }

  function normalizeWeekEvents(input) {
    const e = { ...defaultWeekEvents(), ...(input && typeof input === 'object' ? input : {}) };
    e.daysShort = Math.max(0, Math.floor(Number(e.daysShort) || 0));
    e.thirsty = !!e.thirsty;
    e.sick = Math.max(0, Math.floor(Number(e.sick) || 0));
    e.tribeRebellions = Math.max(0, Math.floor(Number(e.tribeRebellions) || 0));
    e.raids = Math.max(0, Math.floor(Number(e.raids) || 0));
    e.raidersDefeated = Math.max(0, Math.floor(Number(e.raidersDefeated) || 0));
    e.stolen = Math.max(0, Math.floor(Number(e.stolen) || 0));
    e.battles = Math.max(0, Math.floor(Number(e.battles) || 0));
    e.battlesWon = Math.max(0, Math.floor(Number(e.battlesWon) || 0));
    e.judgementsGood = Math.max(0, Math.floor(Number(e.judgementsGood) || 0));
    e.judgementsPoor = Math.max(0, Math.floor(Number(e.judgementsPoor) || 0));
    return e;
  }

  const TRACK_TITLES = {
    health: 'the people are broken — no healthy person remains',
    food: 'the camp has starved',
    water: 'the camp has died of thirst',
    faith: 'the people have lost all faith',
    order: 'the camp has fallen into open unrest',
  };

  /**
   * Resolve one week: apply condition changes for explainable reasons and
   * return { state, report }. Pure: the same weekly state and events always
   * produce the same result.
   */
  function resolveWeek(weekly, events, overrides) {
    const options = { ...DEFAULTS, ...(overrides || {}) };
    const w = serialize(weekly);
    const e = normalizeWeekEvents(events);
    const deltas = {};

    const fedStreak = e.daysShort === 0 ? w.weeksFedStreak + 1 : 0;
    w.weeksFedStreak = fedStreak;

    const thriving = fedStreak >= options.countsOnWeeksFed;

    // Hunger / food security
    deltas.food = -e.daysShort * options.foodLossPerShortDay
      + (thriving ? 1 : 0)
      - (e.daysShort === 0 ? 0 : 1);

    // Thirst / water security
    deltas.water = e.thirsty ? -options.waterLossPerThirstyWeek : 0;

    // Health / wellbeing
    deltas.health = -e.sick * options.healthLossPerSick;
    if (w.food < 25 || w.water < 25) deltas.health -= options.healthLossPerFailingTrack;

    // Faith
    deltas.faith = (e.daysShort === 0 ? options.faithGainFedWeek : 0)
      - e.daysShort * options.faithLossPerShortDay
      - e.tribeRebellions * options.faithLossPerRebellion
      - e.stolen * 0.5;

    // Order / peace
    deltas.order = (e.tribeRebellions === 0 ? options.orderGainPeacefulWeek : 0)
      - e.tribeRebellions * options.orderLossPerRebellion
      - e.stolen * options.orderLossPerStolen * 0.5
      - (Math.max(0, e.battles - e.battlesWon)) * options.orderLossPerBattleLost
      + e.raidersDefeated * 2
      + e.judgementsGood * 6
      - e.judgementsPoor * 8;

    // Snapshot the tracks before resolution, then apply clamped deltas.
    const before = {};
    for (const [key] of TRACK_DEFS) before[key] = w.tracks[key];
    for (const [key] of TRACK_DEFS) {
      w.tracks[key] = clamp01(w.tracks[key] + (Number.isFinite(deltas[key]) ? deltas[key] : 0));
    }

    // Game over: any condition score reaching zero loses the campaign.
    let gameOver = null;
    for (const [key, title] of TRACK_DEFS) {
      if (w.tracks[key] <= 0) {
        gameOver = { track: key, title: TRACK_TITLES[key] };
        break;
      }
    }

    const report = buildReport(w, e, deltas, before, options);
    w.week = w.week + 1;

    // The working state carries the report separately (result.report), so the
    // serialised weekly state stays save-round-trip clean.
    const state = { ...w, tracks: { ...w.tracks }, gameOver };
    return { state, report, gameOver };
  }

  /* Human-readable, numeric reasons for each track's movement, derived
     from the week's events and the balance constants. */
  function trackReasons(key, e, options, fedStreak, before) {
    const r = [];
    if (key === 'food') {
      if (e.daysShort) r.push(`short of food on ${e.daysShort} day(s), hunger ${-e.daysShort * options.foodLossPerShortDay}`);
      if (!e.daysShort && fedStreak >= options.countsOnWeeksFed) r.push(`fed ${fedStreak} weeks running, security +1`);
      if (e.daysShort) r.push('no reserve growth while hungry, security -1');
    } else if (key === 'water') {
      if (e.thirsty) r.push(`the wells ran dry, security ${-options.waterLossPerThirstyWeek}`);
      else r.push('water held all week');
    } else if (key === 'health') {
      if (e.sick) r.push(`${e.sick} sick in camp, wellbeing ${-Math.round(e.sick * options.healthLossPerSick * 10) / 10}`);
      if (before.food < 25 || before.water < 25) r.push(`failing ${before.food < 25 ? 'food' : 'water'} track, wellbeing ${-options.healthLossPerFailingTrack}`);
      if (!e.sick && before.food >= 25 && before.water >= 25) r.push('no new sickness');
    } else if (key === 'faith') {
      if (!e.daysShort) r.push(`the camp was fed all week, faith +${options.faithGainFedWeek}`);
      if (e.daysShort) r.push(`hunger ${e.daysShort} day(s), faith ${-e.daysShort * options.faithLossPerShortDay}`);
      if (e.tribeRebellions) r.push(`rebellions, faith ${-e.tribeRebellions * options.faithLossPerRebellion}`);
      if (e.stolen) r.push(`raiders took stores, faith ${-Math.round(e.stolen * 0.5 * 10) / 10}`);
      if (!r.length) r.push('an ordinary week');
    } else if (key === 'order') {
      if (!e.tribeRebellions) r.push(`a peaceful week, order +${options.orderGainPeacefulWeek}`);
      if (e.tribeRebellions) r.push(`rebellions, order ${-e.tribeRebellions * options.orderLossPerRebellion}`);
      if (e.stolen) r.push(`theft in the camp, order ${-Math.round(e.stolen * options.orderLossPerStolen * 0.5 * 10) / 10}`);
      if (e.battles > e.battlesWon) r.push(`battles lost, order ${-(e.battles - e.battlesWon) * options.orderLossPerBattleLost}`);
      if (e.raidersDefeated) r.push(`raiders defeated, order +${e.raidersDefeated * 2}`);
      if (e.judgementsGood) r.push(`righteous judgements, order +${e.judgementsGood * 6}`);
      if (e.judgementsPoor) r.push(`poor judgements, order ${-e.judgementsPoor * 8}`);
      if (!r.length) r.push('an ordinary week');
    }
    return r;
  }

  function buildReport(w, e, deltas, before, options) {
    const notes = [];
    const add = (text) => { if (text) notes.push(text); };
    add(e.daysShort ? `${e.daysShort} day(s) without enough food: the camp goes hungry.` : 'The camp was fed all week.');
    add(e.thirsty ? 'The wells ran dry this week.' : 'Water held out.');
    if (e.sick) add(`${e.sick} sick in the camp.`);
    if (e.tribeRebellions) add(`${e.tribeRebellions} rebellion(s) shook the camp.`);
    if (e.stolen) add(`Raiders carried off ${Math.round(e.stolen)} stores and flocks.`);
    if (e.battles) add(`${e.battlesWon}/${e.battles} battle(s) won.`);
    if (e.judgementsGood) add(`${e.judgementsGood} wise judgement(s) steadied the people.`);
    if (e.judgementsPoor) add(`${e.judgementsPoor} poor judgement(s) bred resentment.`);
    /* Per-track ledger: start, raw delta, end, clamp flag and reasons. */
    const tracks = {};
    for (const [key] of TRACK_DEFS) {
      const raw = Number.isFinite(deltas[key]) ? deltas[key] : 0;
      tracks[key] = {
        before: Math.round(before[key] * 10) / 10,
        delta: Math.round(raw * 10) / 10,
        after: Math.round(w.tracks[key] * 10) / 10,
        clamped: Math.abs(w.tracks[key] - before[key] - raw) > 0.05,
        reasons: trackReasons(key, e, options, w.weeksFedStreak, before),
      };
    }
    return {
      week: w.week,
      before,
      deltas: { ...deltas },
      after: { ...w.tracks },
      tracks,
      notes,
    };
  }

  /** Headless multi-week driver: advance N weeks and fail fast on game over. */
  function advanceWeeks(weekly, weekList, overrides) {
    let current = serialize(weekly);
    const reports = [];
    for (const events of weekList) {
      const result = resolveWeek(current, events, overrides);
      current = result.state;
      reports.push(result.report);
      if (result.gameOver) break;
    }
    return { state: current, reports };
  }

  /* Save/load helpers: the weekly block travels inside the save payload. */

  function saveWeekly(weekly) {
    const w = serialize(weekly);
    return { weeklyVersion: 1, week: w.week, tracks: { ...w.tracks }, weeksFedStreak: w.weeksFedStreak };
  }

  function hydrateWeekly(data) {
    if (!data || typeof data !== 'object') return createWeeklyState();
    const w = createWeeklyState();
    w.week = Math.max(1, Math.floor(Number(data.week) || 1));
    const src = data.tracks && typeof data.tracks === 'object' ? data.tracks : {};
    for (const [key] of TRACK_DEFS) {
      w.tracks[key] = clamp01(Number(src[key]) ?? 100);
    }
    w.weeksFedStreak = Math.max(0, Math.floor(Number(data.weeksFedStreak) || 0));
    return w;
  }

    /* Serialised working state (lastReport is derived, never persisted). */
  function serialize(weekly) {
    return {
      week: Math.max(1, Math.floor(Number(weekly?.week) || 1)),
      tracks: { ...createCampTracks(), ...(weekly?.tracks && typeof weekly.tracks === 'object' ? weekly.tracks : {}) },
      weeksFedStreak: Math.max(0, Math.floor(Number(weekly?.weeksFedStreak) || 0)),
    };
  }

  root.MannaWeekly = {
    CALENDAR,
    TRACK_DEFS,
    DEFAULTS,
    TRACK_TITLES,
    createCampTracks,
    createWeeklyState,
    resolveWeek,
    advanceWeeks,
    normalizeWeekEvents,
    saveWeekly,
    hydrateWeekly,
    serialize,
  };
})(typeof window !== 'undefined' ? window : globalThis);
