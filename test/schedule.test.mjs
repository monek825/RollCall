// Run: node --test test/*.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { currentSession, dayKey, isFarFrom, nextDuty, upcomingRota, slotKey, GROUPS } from '../js/schedule.js';
import { isDone, isMistake, isOpen } from '../js/attendance.js';
import { toUsername } from '../js/text.js';

const at = (value) => new Date(value);

test('a future Mass keeps its group whatever day the app is opened', () => {
  const groupSeenOn = (day) => upcomingRota({}, at(`${day}T05:00:00Z`))
    .find((s) => s.day === '2026-12-27' && s.session.id === 'sun_0800_yakobus').group;
  const seen = ['2026-12-01', '2026-12-06', '2026-12-13', '2026-12-26'].map(groupSeenOn);
  assert.equal(new Set(seen).size, 1);
});

test('rota crosses the year end and stays sorted', () => {
  const rota = upcomingRota({}, at('2026-12-31T05:00:00Z'));
  assert.equal(rota[0].day, '2027-01-02');
  assert.deepEqual(rota.map((s) => s.day), rota.map((s) => s.day).sort());
});

test('every group has a duty in a month', () => {
  const groups = new Set(upcomingRota({}, at('2027-01-01T00:00:00Z')).map((s) => s.group));
  assert.deepEqual([...groups].sort(), GROUPS);
});

test('coordinator edits win', () => {
  const now = at('2026-12-31T05:00:00Z');
  const first = upcomingRota({}, now)[0];
  const other = first.group === 'A' ? 'B' : 'A';
  const edited = { [slotKey(first.day, first.session.id)]: other };
  assert.equal(nextDuty(other, edited, now.getTime()).day, first.day);
});

test('picks the Mass that is about to start', () => {
  assert.equal(currentSession('2027-01-03', Date.parse('2027-01-03T10:15:00+07:00')).id, 'sun_1100_yakobus');
  assert.equal(currentSession('2027-01-03', Date.parse('2027-01-03T05:00:00+07:00')).id, 'sun_0730_p2');
});

test('day rolls over at midnight in Jakarta', () => {
  assert.equal(dayKey(at('2026-12-31T16:59:00Z')), '2026-12-31');
  assert.equal(dayKey(at('2026-12-31T17:00:00Z')), '2027-01-01');
});

test('a sign-in closed within a minute never counts', () => {
  const start = '2026-12-27T01:00:00.000Z';
  assert.ok(isMistake({ punch_in: start, punch_out: '2026-12-27T01:00:30.000Z' }));
  assert.ok(isDone({ punch_in: start, punch_out: '2026-12-27T02:00:00.000Z' }));
  assert.ok(isOpen({ punch_in: start, punch_out: null }));
});

test('names become usernames', () => {
  assert.equal(toUsername(' Kevin A '), 'kevin_a');
  assert.equal(toUsername('José'), 'jose');
});

test('a coordinator who picked a church stays at that church', () => {
  const at0705 = Date.parse('2027-01-03T07:05:00+07:00');
  assert.equal(currentSession('2027-01-03', at0705, 'Pegangsaan Dua').id, 'sun_0730_p2');
  assert.equal(currentSession('2027-01-02', at0705, 'Pegangsaan Dua').id, 'sat_1700_yakobus');
});

test('an odd hour is noticed', () => {
  const [mass] = [currentSession('2027-01-05')];
  assert.ok(isFarFrom('2027-01-05', mass, Date.parse('2027-01-05T09:00:00+07:00')));
  assert.ok(!isFarFrom('2027-01-05', mass, Date.parse('2027-01-05T18:00:00+07:00')));
});
