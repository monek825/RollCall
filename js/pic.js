// The PIC's extra page: their own group. They see who serves and say thank you; only coordinators change anything.
import { api } from './api.js';
import { findSession } from './schedule.js';
import { clock, errorText, esc, firstName, shortDate, shortName, weekdayName } from './text.js';
import { icon } from './art.js';
import { avatar, closeSheet, head, openSheet, toast } from './ui.js';

export const PIC_TAB = ['team', 'people', 'Teman'];
let members = null;
let duty = null;
let failed = false;
export const resetPic = () => { members = null; duty = null; failed = false; };

export async function loadPic() {
  try {
    const group = await api('my_group');
    members = group.members;
    duty = group.duty || null;
    failed = false;
  } catch {
    failed = true; // the page says so itself
  }
}

export function picScreen(user) {
  const mass = duty && findSession(duty.mass_session);
  const text = mass ? `Tugas ${esc(weekdayName(duty.day))} ${esc(shortDate(duty.day))}, ${clock(mass.time)} ${esc(mass.site)}` : '';
  const tiles = (members || []).map((kid) => `<button type="button" class="tile${kid.is_here ? ' in' : ''}" data-do="friend" data-id="${esc(kid.id)}" data-key="friend-${esc(kid.id)}" aria-label="${esc(kid.display_name)}, ${kid.count ? `tugas ${kid.count} kali` : 'belum pernah tugas'}${kid.is_here ? ', hadir hari ini' : ''}">
    <span class="face-wrap">${avatar(kid)}${kid.is_here ? `<span class="badge">${icon('check')}</span>` : ''}</span><b>${esc(shortName(kid, members))}</b>${kid.is_here ? '<small>Hadir</small>' : kid.count ? `<small>${kid.count} kali</small>` : ''}</button>`).join('');
  const none = failed ? 'Tidak bisa dimuat' : members ? 'Belum ada teman' : 'Memuat';
  return `<main class="screen wide" data-screen="team">${head(user.group_code ? `Kelompok ${esc(user.group_code)}` : 'Teman', text)}
    <div class="pad">${tiles ? `<div class="grid">${tiles}</div>` : `<p class="hint">${none}</p>`}</div></main>`;
}

export function friendSheet(id) {
  const kid = members.find((member) => member.id === id);
  openSheet(kid.display_name, `${avatar(kid, 'xl')}<h2>${esc(kid.display_name)}</h2>
    <p class="hint">${kid.count ? `Tugas ${kid.count} kali, terakhir ${esc(shortDate(kid.last_day))}` : 'Belum pernah tugas'}</p>
    ${kid.can_thank ? `<button type="button" class="big heart" data-do="thank" data-id="${esc(id)}">${icon('heart')}Kirim terima kasih</button>` : ''}`);
}

export async function thank(id) {
  const kid = members.find((member) => member.id === id);
  closeSheet();
  try {
    await api('thank', { body: { participant_id: id } });
    members = members.map((member) => (member.id === id ? { ...member, can_thank: false } : member));
    toast(`Terkirim ke ${firstName(kid.display_name)}`);
  } catch (error) {
    toast(errorText(error), { error: true });
  }
}
