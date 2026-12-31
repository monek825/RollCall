# What the server needs before this goes live

The `functions/` folder is not in this repository, so none of this was checked against the real server.

1. **New: `GET my_next_duty`** for a signed-in child. Reply: `{ "duty": { "day": "2027-01-03", "mass_session": "<session id>" } }` or `{ "duty": null }`. Use `nextDuty()` in `js/schedule.js` with the saved group edits. Until it exists, the child simply does not see a next duty.
2. **Security: `register` always makes a `participant`.** Ignore or refuse any other `role` in the body. Only `set_pic` makes a PIC, and only the database owner makes a supervisor.
3. **`register` is open again: children make their own account** (Buat akun). Body: `{ "username", "password", "display_name", "group_code" }`, reply `{ "token", "user" }`. If the group has exactly one child without an account whose name holds every typed word, that child's row gets the account (`matchRoster()` in `js/people.js`); with two or more matches answer `name_not_unique`. Without a match a new child is made. Limit the number of new accounts per address, because the page is public.
4. **Limit wrong passwords** per account and per address. The new passwords are easy for a child (`pisang` + 4 digits), so guessing must be slow.
5. **New: `POST reset_password`**, coordinators only, for children's accounts only. Body: `{ "participant_id", "password" }`, reply `{ "ok": true }`. It should also sign the child out everywhere. The "Sandi baru" button needs it.
6. **The rota is the parish's printed list now**, no longer worked out by the computer. `js/schedule.js` holds January 2027 with 14 groups, A to N, so `save_mass_group_assignment` and `save_acolyte_group` must accept those letters. A month without a list is empty until a coordinator fills it in.

7. **`resolve_punch` must accept `punch_out` equal to `punch_in`.** "Salah, hapus" uses it to cancel a wrong tap. If the child already took a star for that row, the server should take it back; the sample does not.
8. **Do not send every profile photo with `participants`.** With about 250 children at up to 120 KB each, that reply could reach 30 MB. Send small thumbnails or photo links.
9. **QR check-in needs a signed code.** `js/qr.js` draws the child's id and the time, and the scanner refuses codes older than two minutes. That stops a forwarded screenshot, but not someone who builds their own code. The server should issue a short-lived signed code to the signed-in child and check it before `punch`. Until then the coordinator must look at the child.
10. **One finished record per child per Mass.** `punch` should refuse a second sign-in for the same child, day and Mass once the first one counts. The app stops this on screen, but two phones could still do it, and each record is worth a star.

## The PIC, the activity list and thanks

New role `pic`: a child who also looks after one group. A PIC may do everything a `participant` may, plus `my_group` and `thank`, **both limited by the server to the PIC's own group**. Every coordinator action must refuse a PIC. The working example of each action is in `js/demo.js`.

| Action | Who | Body or parameters | Reply |
|---|---|---|---|
| `set_pic` | supervisor | `participant_id`, `is_pic` | `ok`. One PIC per group: a new one replaces the old one. Needs an account and a group. Changing the child's group ends it. |
| `my_group` | pic | none | `members`: `id`, `display_name`, `profile_photo`, `count`, `last_day`, `is_here`, `can_thank` |
| `thank` | pic | `participant_id` | `ok`. One thank you per finished duty, never to oneself |
| `see_thanks` | participant, pic | none | `ok` |
| `my_service_rewards` | participant, pic | none | as before, plus `group_points` (total of the group) and `thanks_from` (names, not seen yet) |
| `service_stats` | supervisor | `since` (day or empty) | `items`: `participant_id`, `count`, `last_day`, most duties first |
| `import_participants` | supervisor | `participants`: `display_name`, `group_code` | `added`, `moved`. Known names only change group |
| `remove_participant` | supervisor | `participant_id` | `ok`. Removes the child with attendance, stars and thanks |
| `special_masses` | supervisor | none | `items`: `id`, `name`, `day`, `time`, `site`, `participant_ids` |
| `save_special_masses` | supervisor | `name`, `days`, `masses` (`day`, `time`, `site`) | `items`: all Misa besar. Makes `masses` the full list for that name on those days: adds new ones, keeps known ones with their petugas, removes the rest. One with petugas or attendance is never removed here. Refuse a new one in the past, an unknown church, and one that another Misa besar already has at that day, time and church |
| `save_special_mass` | supervisor | `id`, `participant_ids` | `mass`. The petugas of one Mass |
| `set_level` | supervisor | `participant_id`, `level`: `senior`, `pmb` or empty | `ok` |
| `remove_special_mass` | supervisor | `id` | `ok`. Refuse it once somebody is marked as here |

**Senior and PMB are for pengurus only.** Only `participants` may send `level`. `me`, `login`, `register`, `my_group` and every other reply to a child or PIC must leave it out.

**Misa besar and practice.** `punch` must accept the id of a Misa besar and `sat_1830_latihan` as `mass_session`. Practice is attendance only: it never counts as a duty, so no star, no place in `service_stats`, no thank you. `my_next_duty` looks at the group's rota and at Misa besar with this child's name, whichever comes first, and also sends `time`, `site` and `name` (empty for a usual Mass). `my_group` sends the group's next `duty` in the same shape. The old id `weekday_1830_yakobus` was never a real Mass; keep it only so old rows can be read.

`participants` must also send children without an account, with an empty `username`, and the `role` of each child.

Every other action, session id and field name is unchanged.
