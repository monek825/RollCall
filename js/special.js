// Misa besar: a Mass a coordinator adds by hand, with its own petugas chosen by name.
import { dayKey, GROUPS, SITES } from './schedule.js';
import { clock, esc, shortDate, shortName, weekdayName } from './text.js';
import { icon } from './art.js';
import { avatar, head, openSheet } from './ui.js';

const FEASTS = ['Malam Natal', 'Natal', 'Minggu Palma', 'Kamis Putih', 'Jumat Agung', 'Malam Paskah', 'Paskah'];
const whenText = (mass) => `${esc(weekdayName(mass.day))} ${esc(shortDate(mass.day))}`;

export function specialList(masses) {
  const rows = masses.filter((mass) => mass.day >= dayKey()).map((mass) => `<button type="button" class="slot" data-do="officers" data-id="${esc(mass.id)}" data-key="big-${esc(mass.id)}">
    <b>${clock(mass.time)}</b><span><strong>${esc(mass.name)}</strong>${whenText(mass)}, ${esc(mass.site)}</span><i class="letter">${mass.participant_ids.length}<span class="sr"> petugas</span></i></button>`).join('');
  return `${rows ? `<h2>Misa besar</h2><div class="slots">${rows}</div>` : ''}<button type="button" class="big quiet" data-do="new-special" data-key="new-special">Tambah Misa besar</button>`;
}

export const newSpecialSheet = () => openSheet('Misa besar', `<h2>Misa besar</h2><form data-form="new-special" novalidate>
  <label>Misa<select name="name">${FEASTS.map((name) => `<option>${name}</option>`).join('')}</select></label>
  <label>Tanggal<input type="date" name="day" min="${dayKey()}"></label>
  <label>Jam<input type="time" name="time"></label>
  <label>Gereja<select name="site">${SITES.map((site) => `<option>${site}</option>`).join('')}</select></label>
  <button class="big">Pilih petugas</button></form>`);

/** Every tap is saved at once, so there is no save button to forget. */
export function officersPage(mass, order, searchBox, notFound) {
  const picked = new Set(mass.participant_ids);
  const tiles = order.map((kid) => `<button type="button" class="tile${picked.has(kid.id) ? ' in' : ''}" data-do="officer" data-id="${esc(kid.id)}" data-key="officer-${esc(kid.id)}" data-name="${esc(kid.display_name.toLowerCase())}" aria-label="${esc(kid.display_name)}" aria-pressed="${picked.has(kid.id)}">
    <span class="face-wrap">${avatar(kid)}${picked.has(kid.id) ? `<span class="badge">${icon('check')}</span>` : ''}</span><b>${esc(shortName(kid, order))}</b>${kid.group_code ? `<small>${esc(kid.group_code)}</small>` : ''}</button>`).join('');
  return `${head(esc(mass.name), `${whenText(mass)}, ${clock(mass.time)} ${esc(mass.site)}`)}
    <div class="pad"><h2 aria-live="polite">${picked.size} petugas</h2><button type="button" class="big" data-do="officers-done">Selesai</button>${searchBox}
    <select data-input="add-group" data-key="add-group" aria-label="Tambah satu kelompok"><option value="">Tambah satu kelompok</option>${GROUPS.map((g) => `<option value="${g}">Kelompok ${g}</option>`).join('')}</select>
    <div class="grid">${tiles}</div>${notFound}<button type="button" class="plain red" data-do="remove-special" data-id="${esc(mass.id)}">Hapus Misa ini</button></div>`;
}
