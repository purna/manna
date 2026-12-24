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
    foodGainFedWeek: 3, // recovery during fully supplied weeks after a travel shortage
    waterLossPerThirstyWeek: 10, // thirst per week the wells ran dry
    healthLossPerSick: 0.8, // wellbeing per sick person each week
    healthLossPerFailingTrack: 9, // wellbeing when food/water collapse below 25
    faithGainFedWeek: 2,
    faithLossPerShortDay: 1.5,
    faithLossPerRebellion: 9,
    orderGainPeacefulWeek: 2,
    orderLossPerRebellion: 11,
    orderLossForTotalRaidLoss: 32,
    faithLossForTotalRaidLoss: 16,
    orderLossPerBattleLost: 16,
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
      stolen: 0, // raw manna and flock count, for the report only
      raidLossShare: null, // known share lost, or null for old records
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
    e.raidLossShare = Number.isFinite(e.raidLossShare) ? Math.max(0, Math.min(1, e.raidLossShare)) : null;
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
    const before = {...w.tracks};
    const e = normalizeWeekEvents(events);
    const deltas = {};

    const fedStreak = e.daysShort === 0 ? w.weeksFedStreak + 1 : 0;
    w.weeksFedStreak = fedStreak;

    const thriving = fedStreak >= options.countsOnWeeksFed;

    // Legacy records without opening stocks get a small fixed penalty, never
    // the old per-unit charge. Raw quantities remain unchanged in reports.
    const raidLossShare = e.raidLossShare ?? (e.stolen ? 0.1 : 0);

    // Hunger / food security
    deltas.food = -e.daysShort * options.foodLossPerShortDay
      + (e.daysShort === 0 ? options.foodGainFedWeek : 0)
      + (thriving ? 1 : 0)
      - (e.daysShort === 0 ? 0 : 1);

    // Thirst / water security
    deltas.water = e.thirsty ? -options.waterLossPerThirstyWeek : 3;

    // Health / wellbeing
    deltas.health = -e.sick * options.healthLossPerSick;
    if (w.tracks.food < 25 || w.tracks.water < 25) deltas.health -= options.healthLossPerFailingTrack;
    else if (!e.sick && !e.daysShort && !e.thirsty) deltas.health += 2;

    // Faith
    deltas.faith = (e.daysShort === 0 ? options.faithGainFedWeek : 0)
      - e.daysShort * options.faithLossPerShortDay
      - e.tribeRebellions * options.faithLossPerRebellion
      - raidLossShare * options.faithLossForTotalRaidLoss;

    // Order / peace
    deltas.order = (e.tribeRebellions === 0 ? options.orderGainPeacefulWeek : 0)
      - e.tribeRebellions * options.orderLossPerRebellion
      - raidLossShare * options.orderLossForTotalRaidLoss
      - (Math.max(0, e.battles - e.battlesWon)) * options.orderLossPerBattleLost
      + e.raidersDefeated * 2
      + e.judgementsGood * 6
      - e.judgementsPoor * 8;

    // Apply clamped deltas.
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

    const report = buildReport(w, e, deltas, options.translate, before);
    w.week = w.week + 1;

    // The working state carries the report separately (result.report), so the
    // serialised weekly state stays save-round-trip clean.
    const state = { ...w, tracks: { ...w.tracks }, gameOver };
    return { state, report, gameOver };
  }

  function buildReport(w, e, deltas, translate = (key,vars={}) => key.replace(/\{(\w+)\}/g,(m,k)=>vars[k]??m), before = w.tracks) {
    const notes = [];
    const add = (key, vars) => { if (key) notes.push(translate(key, vars)); };
    if(e.daysShort) add('{n} day(s) without enough food: the camp goes hungry.',{n:e.daysShort}); else add('The camp was fed all week.');
    add(e.thirsty ? 'The wells ran dry this week.' : 'Water held out.');
    if (e.sick) add('{n} sick in the camp.',{n:e.sick});
    if (e.tribeRebellions) add('{n} rebellion(s) shook the camp.',{n:e.tribeRebellions});
    if (e.stolen) add('Raiders carried off {n} stores and flocks.',{n:Math.round(e.stolen)});
    if (e.battles) add('{a}/{b} battle(s) won.',{a:e.battlesWon,b:e.battles});
    if (e.judgementsGood) add('{n} wise judgement(s) steadied the people.',{n:e.judgementsGood});
    if (e.judgementsPoor) add('{n} poor judgement(s) bred resentment.',{n:e.judgementsPoor});
    return {
      week: w.week,
      before: { ...before },
      deltas: { ...deltas },
      after: { ...w.tracks },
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
      const value = src[key] == null ? NaN : Number(src[key]);
      if (Number.isFinite(value)) w.tracks[key] = clamp01(value);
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
