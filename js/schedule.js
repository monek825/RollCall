// Parish Mass schedule and group rota. All days are Asia/Jakarta (WIB).
const YAKOBUS = 'St Yakobus';
const PEGANGSAAN = 'Pegangsaan Dua';

// Session ids are stored in attendance rows: never rename them.
const SCHEDULE = {
  weekday: [{ id: 'weekday_1830_yakobus', time: '18:30', site: YAKOBUS }],
  saturday: [{ id: 'sat_1700_yakobus', time: '17:00', site: YAKOBUS }],
  sunday: [
    { id: 'sun_0730_p2', time: '07:30', site: PEGANGSAAN },
    { id: 'sun_0800_yakobus', time: '08:00', site: YAKOBUS },
    { id: 'sun_1030_p2', time: '10:30', site: PEGANGSAAN },
    { id: 'sun_1100_yakobus', time: '11:00', site: YAKOBUS },
    { id: 'sun_1700_yakobus', time: '17:00', site: YAKOBUS },
  ],
};
const ALL_SESSIONS = Object.values(SCHEDULE).flat();

export const GROUPS = [...'ABCDEFGHIJKLMN'];

// The parish's own list, "Jadwal tugas Januari 2027": one letter per Mass, in the order of SCHEDULE.
// A month without a list stays empty until a coordinator fills it in: a guessed group would send children to the wrong Mass.
const ROTA = {
  '2027-01-02': 'G', '2027-01-03': 'NHABC',
  '2027-01-09': 'D', '2027-01-10': 'EKFIJ',
  '2027-01-16': 'A', '2027-01-17': 'JGMLN',
  '2027-01-23': 'K', '2027-01-24': 'LIDHE',
  '2027-01-30': 'N', '2027-01-31': 'BMKCF',
};
// "Latihan rutin Januari 2027", the groups that practise that evening.
const PRACTICE = {
  '2027-01-02': 'HBCNAD', '2027-01-09': 'KIJEFA', '2027-01-16': 'GLNJMK', '2027-01-23': 'IHELDN', '2027-01-30': 'BCFMKI',
};
export const PRACTICE_TIME = '19:00';
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const OPEN_BEFORE_MS = 60 * 60 * 1000;

export const dayKey = (date = new Date()) =>
  new Date(date.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10);

const weekdayOf = (day) => new Date(`${day}T12:00:00+07:00`).getUTCDay();

export function sessionsFor(day) {
  const weekday = weekdayOf(day);
  if (weekday === 0) return SCHEDULE.sunday;
  if (weekday === 6) return SCHEDULE.saturday;
  return SCHEDULE.weekday;
}

export const findSession = (id) => ALL_SESSIONS.find((session) => session.id === id) || null;

export const sessionStart = (day, session) => Date.parse(`${day}T${session.time}:00+07:00`);

/** The Mass a coordinator most likely means now: the latest one that opens within the hour, at their own church if known. */
export function currentSession(day, now = Date.now(), site = '') {
  const all = sessionsFor(day);
  const near = all.filter((session) => session.site === site);
  const sessions = near.length ? near : all;
  const open = sessions.filter((session) => sessionStart(day, session) - OPEN_BEFORE_MS <= now);
  return open[open.length - 1] || sessions[0];
}

/** More than two hours before or after the start: probably the wrong Mass or the wrong day. */
export const isFarFrom = (day, session, now = Date.now()) => Math.abs(now - sessionStart(day, session)) > 2 * 60 * 60 * 1000;

function monthSlots(year, month) {
  const pad = (n) => String(n).padStart(2, '0');
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Array.from({ length: lastDay }, (_, i) => `${year}-${pad(month + 1)}-${pad(i + 1)}`)
    .filter((day) => [0, 6].includes(weekdayOf(day)))
    .flatMap((day) => sessionsFor(day).map((session, i) => ({ day, session, group: ROTA[day]?.[i] || '' })));
}

export const slotKey = (day, sessionId) => `${day}|${sessionId}`;

/** Weekend rota for this month and next, soonest first, with coordinator edits applied. An empty group is not filled in yet. */
export function upcomingRota(overrides = {}, now = new Date()) {
  const today = dayKey(now);
  const [year, month] = today.split('-').map(Number);
  const next = month === 12 ? [year + 1, 0] : [year, month];
  return [...monthSlots(year, month - 1), ...monthSlots(...next)]
    .filter((slot) => slot.day >= today)
    .map((slot) => ({ ...slot, group: overrides[slotKey(slot.day, slot.session.id)] || slot.group }))
    .sort((a, b) => sessionStart(a.day, a.session) - sessionStart(b.day, b.session));
}

export function groupFor(day, sessionId, overrides = {}) {
  const slot = upcomingRota(overrides).find((s) => s.day === day && s.session.id === sessionId);
  return slot ? slot.group : '';
}

/** Next Mass for a group that has not ended yet (a Mass counts as running for two hours). */
export function nextDuty(group, overrides = {}, now = Date.now()) {
  if (!group) return null;
  const twoHours = 2 * 60 * 60 * 1000;
  return upcomingRota(overrides, new Date(now))
    .find((slot) => slot.group === group && sessionStart(slot.day, slot.session) + twoHours > now) || null;
}

export const practiceGroups = (day) => PRACTICE[day] || '';

/** The day of a group's next practice, or an empty string. Practice counts as running for two hours. */
export function nextPractice(group, now = Date.now()) {
  const twoHours = 2 * 60 * 60 * 1000;
  return Object.keys(PRACTICE).find((day) => (
    group && PRACTICE[day].includes(group) && sessionStart(day, { time: PRACTICE_TIME }) + twoHours > now)) || '';
}
