// Who said yes in the WhatsApp poll: ticked before the Mass, apart from who really came.
import { groupOn, isPractice, lettersAt, dayKey, sessionsFor, sessionStart } from './schedule.js';
import { clock, esc, shortDate, weekdayName } from './text.js';
import { head } from './ui.js';
import { bar, massChips, pickTile } from './special.js';

const DAY_MS = 86400000;
const WEEK_DAYS = 7;
const MASS_MS = 2 * 60 * 60 * 1000;

/** The Masses of the next seven days that are not over yet. Within seven days every id is there only once. */
export const comingMasses = (now = Date.now()) => Array.from({ length: WEEK_DAYS }, (_, i) => dayKey(new Date(now + i * DAY_MS)))
  .flatMap((day) => sessionsFor(day).map((session) => ({ ...session, day })))
  .filter((mass) => !isPractice(mass.id) && sessionStart(mass.day, mass) + MASS_MS > now);

/** The kelompok of this Mass is listed; the search finds everybody else. Every tap is saved at once. */
export function signupPage({ mass, masses, ids, kids, overrides, terms, action, searchBox, notFound }) {
  const picked = new Set(ids);
  const letters = mass.participant_ids ? '' : lettersAt(mass.day, mass, overrides);
  const isListed = (kid) => picked.has(kid.id) || !letters || letters === groupOn(terms, kid)(mass.day);
  const tile = pickTile('signup-kid', picked, (kid) => (isListed(kid) ? '' : ' data-other hidden'));
  const next = masses[masses.indexOf(mass) + 1];
  const count = `${picked.size} tugas`;
  return `${head('Siapa tugas?', `${esc(weekdayName(mass.day))} ${esc(shortDate(mass.day))}, ${clock(mass.time)} ${esc(mass.site)}`, action, massChips(masses, mass, 'signup'))}
    <div class="pad">${searchBox}<section class="level"><h2>${letters ? `Kelompok ${esc(letters)}` : 'Semua anak'}</h2><div class="people">${kids.map(tile).join('')}</div></section>${notFound}</div>
    ${next ? bar(count, 'signup', `Lanjut ${clock(next.time)}`, next.id) : bar(count, 'signup-done', 'Selesai')}`;
}
