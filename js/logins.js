// Accounts: easy passwords, the card to copy them from, the link for new accounts and changing your own password.
import { api } from './api.js';
import { icon } from './art.js';
import { errorText, esc, firstName, toUsername } from './text.js';
import { closeSheet, openSheet, showProblem, toast } from './ui.js';
import { qrPicture } from './qr.js';

const WORDS = ['kucing', 'kelinci', 'mangga', 'pisang', 'bintang', 'pelangi', 'gajah', 'jerapah', 'semangka', 'kereta', 'lumba', 'matahari',
  'payung', 'sepeda', 'kelapa', 'jeruk', 'melon', 'kura', 'panda', 'singa', 'zebra', 'awan', 'ombak', 'gunung'];

/** One word and four digits for a child, two words for a pengurus. */
export function easyPassword(words = 1) {
  const numbers = crypto.getRandomValues(new Uint32Array(words + 1));
  return `${[...numbers].slice(1).map((n) => WORDS[n % WORDS.length]).join('')}${1000 + (numbers[0] % 9000)}`;
}

export const loginCard = (name, username, password) => openSheet('Tulis ini', `<h2>Tulis untuk ${esc(firstName(name))}</h2>
  <dl class="login-card"><div><dt>Nama masuk</dt><dd>${esc(username)}</dd></div><div><dt>Sandi</dt><dd>${esc(password)}</dd></div></dl>
  <p class="hint">Sandi hanya muncul sekali</p><button type="button" class="big" data-do="close-sheet">Sudah ditulis</button>`);

/** Makes a child's account under the first free login name. The reply is signed in as that child, unless a pengurus asked. */
export async function createAccount({ name, group, password, code }) {
  const base = toUsername(firstName(name)).padEnd(3, '0');
  const choices = [base, toUsername(name), ...[2, 3, 4, 5, 6, 7, 8, 9].map((n) => `${base.slice(0, 30)}${n}`)];
  for (const username of new Set(choices.filter((choice) => choice.length >= 3))) {
    try {
      return await api('register', { body: { username, password, display_name: name, group_code: group, code } });
    } catch (error) {
      if (error.code !== 'username_taken') throw error;
    }
  }
  throw Object.assign(new Error('username_taken'), { code: 'username_taken' });
}

// --- the link for new accounts ---

const linkOf = (code) => `${location.origin}${location.pathname}#daftar=${code}`;
let link = '';
async function linkSheet(reply) {
  link = linkOf((await reply).code);
  const picture = await qrPicture(link);
  openSheet('Link daftar', `<h2>Buat akun lewat link ini</h2><span class="qr-card"><img class="qr" src="${picture}" width="240" height="240" alt="QR link daftar"></span>
    <button type="button" class="big" data-do="share-link">Bagikan link</button><button type="button" class="big quiet" data-do="new-link">Ganti link</button>`);
}
async function shareLink() {
  if (navigator.share) {
    await navigator.share({ title: 'Misdinar St. Rafael', url: link }).catch((error) => { if (error.name !== 'AbortError') throw error; });
    return;
  }
  await navigator.clipboard.writeText(link);
  toast('Link disalin');
}

// --- your own password ---

const field = (label, name, autocomplete) => `<label>${label}<span class="secret"><input name="${name}" type="password" autocomplete="${autocomplete}" autocapitalize="none" spellcheck="false"><button type="button" data-do="peek" aria-label="Lihat sandi">${icon('eye')}</button></span></label>`;
const passwordSheet = ({ id: least }) => openSheet('Ganti sandi', `<h2>Ganti sandi</h2><form data-form="password" novalidate>
  ${field('Sandi lama', 'old', 'current-password')}${field(`Sandi baru, minimal ${esc(least)} huruf${least < 10 ? ' atau angka' : ''}`, 'password', 'new-password')}<button class="big">Simpan</button></form>`);
async function changePassword(form) {
  const button = form.querySelector('.big');
  button.disabled = true;
  try {
    await api('change_password', { body: { old_password: form.elements.old.value, password: form.elements.password.value } });
    closeSheet();
    toast('Sandi diganti');
  } catch (error) {
    button.disabled = false;
    const field = { incorrect_password: 'old', invalid_password: 'password', weak_password: 'password', easy_password: 'password' }[error.code];
    if (field) showProblem(form, field, errorText(error));
    else toast(errorText(error), { error: true });
  }
}

export const loginActions = {
  'join-link': () => linkSheet(api('join_code')),
  'new-link': () => openSheet('Ganti link', `<h2>Ganti link?</h2><p class="hint">Link lama tidak bisa dipakai lagi</p>
    <button type="button" class="big" data-do="new-link-yes">Ya, ganti</button><button type="button" class="big quiet" data-do="join-link">Tidak</button>`),
  'new-link-yes': () => linkSheet(api('new_join_code', { body: {} })),
  'share-link': shareLink,
  password: passwordSheet,
};
export const loginForms = { password: changePassword };
