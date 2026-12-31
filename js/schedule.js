// Parish Mass schedule and group rota. All days are Asia/Jakarta (WIB).
import { bySlot, isFeast, PEGANGSAAN, YAKOBUS } from './feasts.js';

// Session ids are stored in attendance rows: never rename them.
const SCHEDULE = {
  saturday: [{ id: 'sat_1700_yakobus', time: '17:00', site: YAKOBUS }],
  sunday: [
    { id: 'sun_0730_p2', time: '07:30', site: PEGANGSAAN },
    { id: 'sun_0800_yakobus', time: '08:00', site: YAKOBUS },
    { id: 'sun_1030_p2', time: '10:30', site: PEGANGSAAN },
    { id: 'sun_1100_yakobus', time: '11:00', site: YAKOBUS },
    { id: 'sun_1700_yakobus', time: '17:00', site: YAKOBUS },
  ],
};
export const SITES = [YAKOBUS, PEGANGSAAN];

// Saturday evening practice: attendance is taken, but it is no duty and gives no star.
const PRACTICE_SESSION = { id: 'sat_1830_latihan', time: '18:30', site: 'Latihan rutin' };
export const PRACTICE_TIME = PRACTICE_SESSION.time;
export const isPractice = (id) => id === PRACTICE_SESSION.id;

// Old rows may still carry this id. It was never a Mass with a misdinar rota.
const RETIRED = [{ id: 'weekday_1830_yakobus', time: '18:30', site: YAKOBUS }];
const ALL_SESSIONS = [...Object.values(SCHEDULE).flat(), PRACTICE_SESSION, ...RETIRED];

// Misa besar that coordinators added: { id, name, day, time, site, participant_ids }.
let specials = [];
export const useSpecials = (list) => { specials = [...(list || [])].sort(bySlot); };
const specialsOn = (day) => specials.filter((mass) => mass.day === day);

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
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const OPEN_BEFORE_MS = 60 * 60 * 1000;

export const dayKey = (date = new Date()) =>
  new Date(date.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10);

const weekdayOf = (day) => new Date(`${day}T12:00:00+07:00`).getUTCDay();

const weekendMasses = (day) => ({ 0: SCHEDULE.sunday, 6: SCHEDULE.saturday })[weekdayOf(day)] || [];
/** On a feast the usual Masses make way. Any other Misa besar only replaces the one at its own time and church. */
const isReplaced = (day, session) => specialsOn(day).some((mass) => isFeast(mass.name) || (mass.time === session.time && mass.site === session.site));

/** Everything attendance can be taken for on a day, in order of time. Most weekdays have nothing. */
export function sessionsFor(day) {
  const usual = weekendMasses(day).filter((session) => !isReplaced(day, session));
  return [...usual, ...specialsOn(day), ...(weekdayOf(day) === 6 && !specialsOn(day).length ? [PRACTICE_SESSION] : [])].sort((a, b) => a.time.localeCompare(b.time));
}

export const findSession = (id) => specials.find((mass) => mass.id === id) || ALL_SESSIONS.find((session) => session.id === id) || null;

export const sessionStart = (day, session) => Date.parse(`${day}T${session.time}:00+07:00`);

/** The Mass a coordinator most likely means now: the latest one that opens within the hour, at their own church if known. */
export function currentSession(day, now = Date.now(), site = '') {
  const all = sessionsFor(day);
  const isNear = all.some((session) => session.site === site);
  const sessions = isNear ? all.filter((session) => session.site === site || isPractice(session.id)) : all;
  const open = sessions.filter((session) => sessionStart(day, session) - OPEN_BEFORE_MS <= now);
  return open[open.length - 1] || sessions[0] || null;
}

/** More than two hours before or after the start: probably the wrong Mass or the wrong day. */
export const isFarFrom = (day, session, now = Date.now()) => Math.abs(now - sessionStart(day, session)) > 2 * 60 * 60 * 1000;

function monthSlots(year, month) {
  const pad = (n) => String(n).padStart(2, '0');
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Array.from({ length: lastDay }, (_, i) => `${year}-${pad(month + 1)}-${pad(i + 1)}`)
    .filter((day) => [0, 6].includes(weekdayOf(day)))
    .flatMap((day) => weekendMasses(day).map((session, i) => ({ day, session, group: ROTA[day]?.[i] || '' })))
    .filter((slot) => !isReplaced(slot.day, slot.session));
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

/** Is this child expected here? By group for a usual Mass or practice, by name for a Misa besar. */
export function expects(day, session, overrides = {}) {
  if (session.participant_ids) return (kid) => session.participant_ids.includes(kid.id);
  const groups = isPractice(session.id)
    ? practiceGroups(day)
    : upcomingRota(overrides).find((slot) => slot.day === day && slot.session.id === session.id)?.group || '';
  return (kid) => !!kid.group_code && groups.includes(kid.group_code);
}

/** Next Mass that has not ended yet (a Mass counts as running for two hours): the group's, or a Misa besar with this child's name. */
export function nextDuty(group, overrides = {}, now = Date.now(), childId = '') {
  const twoHours = 2 * 60 * 60 * 1000;
  const named = specials.filter((mass) => mass.participant_ids.includes(childId)).map((mass) => ({ day: mass.day, session: mass, group: '' }));
  const usual = group ? upcomingRota(overrides, new Date(now)).filter((slot) => slot.group === group) : [];
  const start = (slot) => sessionStart(slot.day, slot.session);
  return [...usual, ...named].sort((a, b) => start(a) - start(b)).find((slot) => start(slot) + twoHours > now) || null;
}

export const practiceGroups = (day) => PRACTICE[day] || '';

/** The day of a group's next practice, or an empty string. Practice counts as running for two hours. */
export function nextPractice(group, now = Date.now()) {
  const twoHours = 2 * 60 * 60 * 1000;
  return Object.keys(PRACTICE).find((day) => (
    group && PRACTICE[day].includes(group) && sessionStart(day, { time: PRACTICE_TIME }) + twoHours > now)) || '';
}
