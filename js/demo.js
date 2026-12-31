// Sample parish kept in this browser. Same actions and replies as the real service.
import { dayKey, findSession, nextDuty, sessionsFor, slotKey, GROUPS } from './schedule.js';
import { isMistake, isOpen, LIMITS } from './attendance.js';

const KEY = 'rollcall.demo-v4';
const SAMPLE_KIDS = [
  ['budi', 'Budi Santoso'], ['siti', 'Siti Lestari'], ['rina', 'Rina Putri'], ['adi', 'Adi Pratama'],
  ['maria', 'Maria Clara'], ['yosef', 'Yosef Nugraha'], ['agnes', 'Agnes Putri'], ['lukas', 'Lukas Wijaya'],
  ['misdi', 'Misdi', '123456'],
];
const id = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);
const iso = (ms) => new Date(ms).toISOString();

export function demoEnabled() {
  const { hostname } = window.location;
  return ['localhost', '127.0.0.1', '::1'].includes(hostname)
    || hostname.endsWith('.github.io') || hostname.endsWith('.vercel.app');
}

function pastWeekends(count) {
  const days = [];
  for (let back = 1; days.length < count; back += 1) {
    const day = dayKey(new Date(Date.now() - back * 86400000));
    if ([0, 6].includes(new Date(`${day}T12:00:00+07:00`).getUTCDay())) days.push(day);
  }
  return days;
}

function seed() {
  const today = dayKey();
  const now = Date.now();
  const session = sessionsFor(today)[0].id;
  const users = [
    { id: 'demo-supervisor', username: 'kakak', display_name: 'Kak Maria', role: 'supervisor', password: 'contoh123' },
    { id: 'demo-admin', username: 'admin', display_name: 'Admin', role: 'supervisor', password: '123456' },
    ...SAMPLE_KIDS.map(([username, name, password = 'contoh123'], i) => ({
      id: `demo-${username}`, username, display_name: name, role: 'participant', password, group_code: GROUPS[i % GROUPS.length],
    })),
  ];
  const past = pastWeekends(5).map((day, i) => {
    const mass = sessionsFor(day)[0];
    const start = Date.parse(`${day}T${mass.time}:00+07:00`) - 600000;
    return { id: `demo-past-${i}`, participant_id: 'demo-siti', day, mass_session: mass.id, punch_in: iso(start), punch_out: iso(start + 5400000) };
  });
  return {
    users,
    attendance: [
      { id: 'demo-budi-today', participant_id: 'demo-budi', day: today, mass_session: session, punch_in: iso(now - 42 * 60000), punch_out: null },
      { id: 'demo-siti-today', participant_id: 'demo-siti', day: today, mass_session: session, punch_in: iso(now - 100 * 60000), punch_out: iso(now - 20 * 60000) },
      ...past,
    ],
    claims: past.map((record) => ({ attendance_id: record.id, participant_id: 'demo-siti' })),
    overrides: {},
  };
}

class DemoError extends Error {
  constructor(code) { super(code); this.code = code; }
}

let memory = null;
function load() {
  // Read every time: another tab may have saved since.
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.users?.length) return saved;
  } catch { /* blocked or damaged storage */ }
  return memory || save(seed());
}
function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (error) {
    // Full storage must be said out loud; storage that is switched off falls back to memory.
    if (error?.name === 'QuotaExceededError') throw new DemoError('storage_full');
    memory = data;
  }
  return data;
}

function closeOverdue(db) {
  const limit = LIMITS.openHours * 3600000;
  const overdue = (r) => isOpen(r) && Date.now() - Date.parse(r.punch_in) >= limit;
  if (!db.attendance.some(overdue)) return { db, closed: 0 };
  const closed = db.attendance.filter(overdue).length;
  const attendance = db.attendance.map((r) => (overdue(r) ? { ...r, punch_out: iso(Date.parse(r.punch_in) + limit) } : r));
  const next = { ...db, attendance };
  try { save(next); } catch { /* full: closed again on the next read */ }
  return { db: next, closed };
}

const need = (ok, code) => { if (!ok) throw new DemoError(code); };
const publicUser = ({ password, ...user }) => user;

const page = (rows, offset = 0) => {
  const sorted = [...rows].sort((a, b) => b.punch_in.localeCompare(a.punch_in));
  const items = sorted.slice(offset, offset + 20);
  const hasMore = offset + items.length < sorted.length;
  return { items, hasMore, nextOffset: hasMore ? offset + items.length : null };
};

const OPEN_ACTIONS = {
  login(db, body) {
    const user = db.users.find((u) => u.username === body.username);
    need(user, 'invalid_credentials');
    need(user.password === body.password, 'incorrect_password');
    return { token: user.id, user: publicUser(user) };
  },
  register(db, body) {
    need(/^[a-z0-9_]{3,32}$/.test(body.username), 'invalid_username');
    need(!db.users.some((u) => u.username === body.username), 'username_taken');
    need(String(body.password).length >= 8, 'invalid_password');
    const user = { id: id(), username: body.username, display_name: body.display_name, role: 'participant', password: body.password, group_code: '' };
    save({ ...db, users: [...db.users, user] });
    return { token: user.id, user: publicUser(user) };
  },
  logout: () => ({ ok: true }),
};

const ANY_ACTIONS = {
  me: (db, body, params, user) => ({ user: publicUser(user), thresholds: { open_session_hours: LIMITS.openHours, short_session_minutes: LIMITS.shortMinutes } }),
  update_profile(db, body, params, user) {
    const next = { ...user, display_name: body.display_name, username: body.username, profile_photo: body.profile_photo };
    save({ ...db, users: db.users.map((u) => (u.id === user.id ? next : u)) });
    return { user: publicUser(next) };
  },
};

const KID_ACTIONS = {
  my_attendance: (db, body, params, user) => page(db.attendance.filter((r) => r.participant_id === user.id), Number(params.offset || 0)),
  my_next_duty(db, body, params, user) {
    const duty = nextDuty(user.group_code, db.overrides);
    return { duty: duty && { day: duty.day, mass_session: duty.session.id } };
  },
  my_service_rewards(db, body, params, user) {
    const own = db.claims.filter((c) => c.participant_id === user.id);
    return { points: own.length, claimed_attendance_ids: own.map((c) => c.attendance_id) };
  },
  claim_service_point(db, body, params, user) {
    const record = db.attendance.find((r) => r.id === body.attendance_id && r.participant_id === user.id);
    need(record?.punch_out && !isMistake(record), 'activity_not_eligible');
    const isNew = !db.claims.some((c) => c.attendance_id === record.id);
    const claims = isNew ? [...db.claims, { attendance_id: record.id, participant_id: user.id }] : db.claims;
    save({ ...db, claims });
    return { claimed: isNew, attendance_id: record.id, points: claims.filter((c) => c.participant_id === user.id).length };
  },
};

const COORDINATOR_ACTIONS = {
  participants(db, body, params) {
    const day = dayKey();
    const participants = db.users.filter((u) => u.role === 'participant').map((u) => ({
      ...publicUser(u),
      today: db.attendance.filter((r) => r.participant_id === u.id && r.day === day && r.mass_session === params.mass_session)
        .sort((a, b) => b.punch_in.localeCompare(a.punch_in))[0] || null,
    }));
    return { day, participants };
  },
  anomalies(db) {
    const open_sessions = db.attendance.filter(isOpen).map((r) => ({
      ...r, display_name: db.users.find((u) => u.id === r.participant_id)?.display_name || '',
    }));
    return { open_sessions };
  },
  history: (db, body, params) => page(db.attendance.filter((r) => (
    (!params.participant_id || r.participant_id === params.participant_id)
    && (!params.day || r.day === params.day)
    && (!params.mass_session || r.mass_session === params.mass_session)
  )), Number(params.offset || 0)),
  punch(db, body) {
    const open = db.attendance.find((r) => r.participant_id === body.participant_id && isOpen(r));
    if (body.type === 'in') {
      need(!open, 'already_punched_in');
      need(findSession(body.mass_session), 'request_failed');
      const record = { id: id(), participant_id: body.participant_id, day: dayKey(), mass_session: body.mass_session, punch_in: iso(Date.now()), punch_out: null };
      save({ ...db, attendance: [...db.attendance, record] });
      return { record };
    }
    need(open, 'no_open_punch');
    return COORDINATOR_ACTIONS.resolve_punch(db, { record_id: open.id, punch_out: iso(Date.now()) });
  },
  resolve_punch(db, body) {
    const target = db.attendance.find((r) => r.id === body.record_id);
    need(target, 'request_failed');
    need(Date.parse(body.punch_out) >= Date.parse(target.punch_in), 'punch_out_before_punch_in');
    const record = { ...target, punch_out: body.punch_out, audit_note: body.note };
    save({ ...db, attendance: db.attendance.map((r) => (r.id === record.id ? record : r)) });
    return { record };
  },
  mass_group_assignments: (db) => ({
    assignments: Object.entries(db.overrides).map(([key, group_code]) => {
      const [day, mass_session] = key.split('|');
      return { day, mass_session, group_code };
    }),
  }),
  save_mass_group_assignment(db, body) {
    save({ ...db, overrides: { ...db.overrides, [slotKey(body.day, body.mass_session)]: body.group_code } });
    return { assignment: body };
  },
  reset_password(db, body) {
    need(String(body.password).length >= 8, 'invalid_password');
    need(db.users.some((u) => u.id === body.participant_id && u.role === 'participant'), 'request_failed');
    save({ ...db, users: db.users.map((u) => (u.id === body.participant_id ? { ...u, password: body.password } : u)) });
    return { ok: true };
  },
  save_acolyte_group(db, body) {
    save({ ...db, users: db.users.map((u) => (u.id === body.participant_id ? { ...u, group_code: body.group_code } : u)) });
    return { participant: publicUser(load().users.find((u) => u.id === body.participant_id)) };
  },
};

export async function demoApi(action, { body = {}, params = {}, token } = {}) {
  const { db, closed } = closeOverdue(load());
  if (OPEN_ACTIONS[action]) return OPEN_ACTIONS[action](db, body);
  const user = db.users.find((u) => u.id === token);
  need(user, 'login_required');
  if (ANY_ACTIONS[action]) return ANY_ACTIONS[action](db, body, params, user);
  const allowed = user.role === 'supervisor' ? COORDINATOR_ACTIONS : KID_ACTIONS;
  if (action === 'cutoff' && user.role === 'supervisor') return { closed };
  need(allowed[action], KID_ACTIONS[action] || COORDINATOR_ACTIONS[action] ? 'forbidden' : 'request_failed');
  return allowed[action](db, body, params, user);
}
