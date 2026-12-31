// Run: node --test test/*.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { currentSession, dayKey, isFarFrom, nextDuty, nextPractice, practiceGroups, upcomingRota, slotKey, GROUPS } from '../js/schedule.js';
import { isDone, isMistake, isOpen, nextGoal, titleOf } from '../js/attendance.js';
import { toUsername } from '../js/text.js';

const at = (value) => new Date(value);

const january = () => upcomingRota({}, at('2027-01-01T05:00:00Z')).filter((s) => s.day < '2027-02');

test('January follows the printed list', () => {
  const groupAt = (day, time) => january().find((s) => s.day === day && s.session.time === time).group;
  assert.equal(january().length, 30);
  assert.equal(groupAt('2027-01-02', '17:00'), 'G');
  assert.equal(groupAt('2027-01-03', '07:30'), 'N');
  assert.equal(groupAt('2027-01-10', '10:30'), 'F');
  assert.equal(groupAt('2027-01-17', '11:00'), 'L');
  assert.equal(groupAt('2027-01-24', '08:00'), 'I');
  assert.equal(groupAt('2027-01-31', '17:00'), 'F');
});

// The printed list lets the groups of Sunday practise the evening before, plus the group of the next Saturday.
test('practice fits the duties', () => {
  for (const day of ['02', '09', '16', '23', '30'].map((d) => `2027-01-${d}`)) {
    const sunday = `2027-01-${String(Number(day.slice(8)) + 1).padStart(2, '0')}`;
    const nextSaturday = `2027-01-${String(Number(day.slice(8)) + 7).padStart(2, '0')}`;
    const due = january().filter((s) => [sunday, nextSaturday].includes(s.day)).map((s) => s.group);
    for (const group of due) assert.ok(practiceGroups(day).includes(group), `${group} on ${day}`);
  }
  assert.equal(nextPractice('G', Date.parse('2027-01-01T05:00:00Z')), '2027-01-16');
  assert.equal(nextPractice('', 0), '');
});

test('a month without a list is empty, never guessed', () => {
  const february = upcomingRota({}, at('2027-02-01T05:00:00Z')).filter((s) => s.day < '2027-03');
  assert.ok(february.length && february.every((s) => s.group === ''));
  assert.equal(nextDuty('A', {}, Date.parse('2027-02-01T05:00:00Z')), null);
});

test('rota crosses the year end and stays sorted', () => {
  const rota = upcomingRota({}, at('2026-12-31T05:00:00Z'));
  assert.equal(rota[0].day, '2027-01-02');
  assert.deepEqual(rota.map((s) => s.day), rota.map((s) => s.day).sort());
});

test('every group has a duty in a month', () => {
  const groups = new Set(january().map((s) => s.group));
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

test('goals come closer and never go back', () => {
  assert.deepEqual([0, 3, 7].map((n) => nextGoal(n)[0]), [3, 6, 12]);
  assert.equal(nextGoal(48), null);
  assert.deepEqual([2, 3, 23, 400].map(titleOf), ['', 'Misdinar Semangat', 'Misdinar Setia', 'Misdinar Andalan']);
});
