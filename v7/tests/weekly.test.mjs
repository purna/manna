import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../js/weekly.js', import.meta.url), 'utf8');
const sandbox = { Buffer, console };
vm.runInNewContext(source, sandbox);
const WEEKLY = sandbox.MannaWeekly;

const fedWeek = WEEKLY.normalizeWeekEvents({ daysShort: 0 });

test('a fully fed, peaceful week keeps every condition track at 100', () => {
  const fresh = WEEKLY.createWeeklyState();
  const { state, gameOver, report } = WEEKLY.resolveWeek(fresh, fedWeek);
  assert.equal(gameOver, null);
  for (const [key] of WEEKLY.TRACK_DEFS) {
    assert.equal(state.tracks[key], 100, `${key} stays at 100`);
  }
  assert.ok(report.notes.length > 0, 'the weekly report explains what happened');
});

test('short days drain food, faith and wellbeing, and the report explains the cause', () => {
  const fresh = WEEKLY.createWeeklyState();
  const { state, report } = WEEKLY.resolveWeek(fresh, WEEKLY.normalizeWeekEvents({ daysShort: 2 }));
  assert.equal(state.tracks.food, 100 - 2 * WEEKLY.DEFAULTS.foodLossPerShortDay - 1);
  assert.ok(state.tracks.faith < 100);
  assert.ok(
    report.notes.some((n) => n.includes('without enough food')),
    'report names the food shortage'
  );
});

test('an empty or missing week events object resolves to a full and peaceful week', () => {
  const a = WEEKLY.resolveWeek(WEEKLY.createWeeklyState(), null).state;
  const b = WEEKLY.resolveWeek(WEEKLY.createWeeklyState(), {}).state;
  assert.deepEqual(a.tracks, b.tracks);
  assert.deepEqual(a.week, b.week);
});

test('same week sequence resolves identically (deterministic, no randomness)', () => {
  const weeks = [
    { daysShort: 0 },
    { daysShort: 1, stolen: 5 },
    { daysShort: 0, battlesWon: 1, battles: 1, judgementsGood: 1 },
  ];
  const a = WEEKLY.advanceWeeks(WEEKLY.createWeeklyState(), weeks);
  const b = WEEKLY.advanceWeeks(WEEKLY.createWeeklyState(), weeks);
  assert.deepEqual(a.state, b.state);
  assert.deepEqual(a.reports, b.reports);
  assert.equal(a.state.week, 4);
});

test('several weeks of steady shortage eventually hit zero and end the campaign', () => {
  const weeks = Array.from({ length: 40 }, () => ({ daysShort: 7 }));
  const { state } = WEEKLY.advanceWeeks(WEEKLY.createWeeklyState(), weeks);
  assert.ok(state.gameOver, 'starvation triggers game over');
  assert.equal(state.gameOver.track, 'food');
  assert.ok(state.gameOver.title.length > 0);
});

test('any condition track reaching zero immediately ends the campaign', () => {
  const near = WEEKLY.hydrateWeekly({ week: 5, tracks: { order: 9 } });
  const { state: a, gameOver } = WEEKLY.resolveWeek(near, WEEKLY.normalizeWeekEvents({ tribeRebellions: 1 }));
  assert.equal(gameOver.track, 'order');
  assert.ok(a.tracks.order === 0);
  assert.equal(
    WEEKLY.advanceWeeks(near, Array.from({ length: 5 }, () => ({ tribeRebellions: 1 }))).state.week, 6,
    'the resolver stops counting weeks once the campaign is lost'
  );
});

test('rebellions, raids and lost battles damage order; defences and fair judgements restore it', () => {
  const fresh = WEEKLY.createWeeklyState();
  const bad = WEEKLY.resolveWeek(fresh, WEEKLY.normalizeWeekEvents({ tribeRebellions: 1, stolen: 4, battles: 1 })).state;
  assert.ok(bad.tracks.order < 100);
  assert.ok(bad.tracks.faith < 100);

  const other = WEEKLY.createWeeklyState();
  const good = WEEKLY.resolveWeek(other, WEEKLY.normalizeWeekEvents({ raidersDefeated: 2, judgementsGood: 1 })).state;
  assert.equal(good.tracks.order, 100, 'defeating raiders and judging wise gives back the loss');
});

test('weekly state round-trips through the save payload', () => {
  const weeks = [
    { daysShort: 2, stolen: 3 },
    { daysShort: 0, judgementsGood: 1 },
    { daysShort: 1 },
  ];
  const played = WEEKLY.advanceWeeks(WEEKLY.createWeeklyState(), weeks).state;
  const saved = WEEKLY.saveWeekly(played);
  const restored = WEEKLY.hydrateWeekly(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(restored, played);
});

test('older saves without a weekly block hydrate to the default campaign state', () => {
  const restored = WEEKLY.hydrateWeekly(null);
  assert.equal(restored.week, 1);
  for (const [key] of WEEKLY.TRACK_DEFS) assert.equal(restored.tracks[key], 100);
  const junk = WEEKLY.hydrateWeekly({ week: 'nan', tracks: { health: 250, order: -3 } });
  assert.equal(junk.week, 1);
  assert.equal(junk.tracks.health, 100);
  assert.equal(junk.tracks.order, 0);
});

test('equal proportional raid losses have equal effects regardless of unit count', () => {
  const fresh = WEEKLY.createWeeklyState();
  const hit = (stolen, raidLossShare) => WEEKLY.resolveWeek(fresh, {stolen, raidLossShare, battles:1});
  const small = hit(1,.01), large = hit(90057,.01), severe = hit(90057,.8);
  assert.deepEqual(small.state.tracks, large.state.tracks);
  assert.match(large.report.notes.join(' '), /90057/);
  assert.ok(severe.state.tracks.order < small.state.tracks.order);
  assert.equal(severe.gameOver,null);
  assert.deepEqual(hit(57,null).state.tracks, hit(90057,null).state.tracks);
});

test('well-supplied peaceful weeks recover conditions after disruption', () => {
  const start = WEEKLY.hydrateWeekly({tracks:{water:62,health:68,food:70,faith:69,order:65}});
  const healed = WEEKLY.advanceWeeks(start,Array.from({length:20},()=>({daysShort:0}))).state;
  for(const track of ['water','health','food','faith','order']) assert.ok(healed.tracks[track] > start.tracks[track]);
  const danger = WEEKLY.resolveWeek(WEEKLY.hydrateWeekly({tracks:{water:18}}),{thirsty:true});
  assert.equal(danger.state.tracks.health,91);
});

test('repeated severe defeats are fatal even with full rations and fair rulings', () => {
  const event = {stolen:600,raidLossShare:.6,battles:1,judgementsGood:2};
  const {state,reports} = WEEKLY.advanceWeeks(WEEKLY.createWeeklyState(),Array(12).fill(event));
  assert.equal(state.gameOver.track,'order');
  assert.ok(reports.length>1);
  assert.equal(state.tracks.food,100);
});

test('an occasional travel-day shortage can be recovered by several well-fed weeks',()=>{
 const weeks=Array.from({length:12},(_,i)=>({daysShort:i%4===0?1:0}));
 const result=WEEKLY.advanceWeeks(WEEKLY.createWeeklyState(),weeks).state;
 assert.equal(result.gameOver,null);
 assert.equal(result.tracks.food,100);
 const repeated=WEEKLY.advanceWeeks(WEEKLY.createWeeklyState(),Array(20).fill({daysShort:1})).state;
 assert.ok(repeated.gameOver,'repeated weekly shortage is still fatal');
});
