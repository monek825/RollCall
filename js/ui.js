// Shared pieces: avatar, tab bar, bottom sheet, toast.
import { esc, initials } from './text.js';
import { icon } from './art.js';

export function avatar(person, extra = '') {
  const photo = person.profile_photo;
  if (/^data:image\/(png|jpeg|webp);base64,/.test(photo || '')) return `<span class="avatar ${extra}"><img src="${esc(photo)}" alt=""></span>`;
  return `<span class="avatar ${extra}" aria-hidden="true">${esc(initials(person.display_name))}</span>`;
}

export const tabBar = (tabs, current) => `<nav class="tabs" aria-label="Menu">${tabs.map(([key, name, label]) => (
  `<button type="button" data-do="tab" data-id="${key}" data-key="tab-${key}"${key === current ? ' aria-current="page"' : ''}>${icon(name)}<span>${label}</span></button>`
)).join('')}</nav>`;

const sheetEl = document.getElementById('sheet');
const toastEl = document.getElementById('toast');
let toastTimer = 0;

export function openSheet(title, html) {
  sheetEl.setAttribute('aria-label', title);
  sheetEl.innerHTML = `<div class="sheet-body"><button type="button" class="round close" data-do="close-sheet" aria-label="Tutup">${icon('close')}</button>${html}</div>`;
  if (!sheetEl.open) sheetEl.showModal();
}
export const closeSheet = () => sheetEl.close();
sheetEl.addEventListener('click', (event) => { if (event.target === sheetEl) closeSheet(); });

export const hideToast = () => { toastEl.className = 'toast'; toastEl.innerHTML = ''; };

/** A toast can carry one undo button. */
export function toast(message, { error = false, undo = null } = {}) {
  clearTimeout(toastTimer);
  toastEl.className = `toast show${error ? ' error' : ''}`;
  toastEl.innerHTML = `<span>${esc(message)}</span>${undo ? '<button type="button">Batal</button>' : ''}`;
  if (undo) toastEl.querySelector('button').addEventListener('click', () => { hideToast(); undo(); });
  toastTimer = setTimeout(hideToast, undo ? 6000 : 3500);
}
