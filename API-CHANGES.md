# What the server needs before this goes live

The `functions/` folder is not in this repository, so none of this was checked against the real server.

1. **New: `GET my_next_duty`** for a signed-in child. Reply: `{ "duty": { "day": "2027-01-03", "mass_session": "<session id>" } }` or `{ "duty": null }`. Use `nextDuty()` in `js/schedule.js` with the saved group edits. Until it exists, the child simply does not see a next duty.
2. **Security: refuse `role: "supervisor"` in the public `register` action.** The old page offered it to everyone. A child who picked it saw every name and could mark attendance in the browser demo. Check whether the real server allows it.
3. **`register` should need a signed-in coordinator.** Children no longer sign up themselves; the coordinator adds them under Anak.
4. **Limit wrong passwords** per account and per address. The new passwords are easy for a child (`pisang` + 4 digits), so guessing must be slow.
5. **New: `POST reset_password`**, coordinators only, for children's accounts only. Body: `{ "participant_id", "password" }`, reply `{ "ok": true }`. It should also sign the child out everywhere. The "Sandi baru" button needs it.
6. **Rota fix.** The old page worked out the groups from today's date, so the group for one Mass changed from day to day. `js/schedule.js` always builds the full month. The groups shown for Masses nobody edited can therefore differ from the old page: compare them with the rota already given to families.

7. **`resolve_punch` must accept `punch_out` equal to `punch_in`.** "Salah, hapus" uses it to cancel a wrong tap. If the child already took a star for that row, the server should take it back; the sample does not.
8. **Do not send every profile photo with `participants`.** With about 250 children at up to 120 KB each, that reply could reach 30 MB. Send small thumbnails or photo links.
9. **QR check-in needs a signed code.** `js/qr.js` draws the child's id and the time, and the scanner refuses codes older than two minutes. That stops a forwarded screenshot, but not someone who builds their own code. The server should issue a short-lived signed code to the signed-in child and check it before `punch`. Until then the coordinator must look at the child.
10. **One finished record per child per Mass.** `punch` should refuse a second sign-in for the same child, day and Mass once the first one counts. The app stops this on screen, but two phones could still do it, and each record is worth a star.

Every other action, session id and field name is unchanged.
