# Reference map

"Code" means values ported from saved source. "Idea" means only the approach was used; the code here is new.

| Source | Taken | Kind |
|---|---|---|
| [Duolingo, 35 screens (Banani)](https://www.banani.co/references/apps/duolingo) | White page, one accent colour, one sentence and one picture per screen, one button at the bottom | Idea |
| [Mobbin, login screens](https://mobbin.com/explore/mobile/screens/login) (Blinkist, Insight Timer) | Logo or title, two fields, one button, "forgot password" under it | Idea |
| [ClassDojo attendance](https://help.classdojo.com/hc/en-us/articles/203969355-How-to-Take-Attendance) | Attendance by tapping a child's tile | Idea |
| Hanz's sign-up tabs (`cahaya.css`, commit 245d133) | Bottom menu: the line slides to the tab under the pointer and takes its label's width (380 ms), ripple from the press point (480 ms), same curve. The line moves with `transform` instead of `left` and `width` | Code |
| Kinetics, Confetti Burst (`~/design-library/_shared/sources/kinetics/effects.json`) | Burst and spring curve | Code |
| [NN/g, touch targets for children](https://www.nngroup.com/articles/children-ux-physical-development/) | Large targets | Rule |

## Parish material

| File | From |
|---|---|
| `img/logo-misdinar.png`, `img/crest.png`, `img/icon.png` | [Misdinar Santo Rafael blog](https://misdinarstrafael.weebly.com/), `logo-baru-1` |
| `img/rafael.svg` | The middle of the same logo, traced to a vector; lines unchanged |
| `img/pegangsaan.webp` | Same blog: sanctuary of Stasi Pegangsaan Dua |
| `img/yakobus.webp`, `img/altar.webp` | [yakobus.or.id](https://yakobus.or.id/) front page: statue of St Yakobus, church interior |
| `img/logo-paroki.webp` | [yakobus.or.id](https://yakobus.or.id/) |

Ask the parish and the misdinar committee before publishing. No photos of children are used.

## Look

One blue in two depths (`#0b3a78` ground, `#1668c7` buttons), white, ink, and gold `#ffc21a` for stars and their button only. Errors are red.
St. Rafael from the misdinar logo stands in the free space under the child's messages, so no line crosses a word or his face. The coordinator's header shows the church of the chosen Mass.
Font: Plus Jakarta Sans, SIL Open Font License (`fonts/OFL.txt`).
Motion is off with `prefers-reduced-motion`.
