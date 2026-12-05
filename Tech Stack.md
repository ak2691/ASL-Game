# Abracaduel: Tech Stack

What the project actually uses (updated Dec 4 2026).

## Layout

| Folder | What |
| --- | --- |
| `apps/web` | The game: React 19 + TypeScript + Vite. No UI or state libraries. |
| `server` | Online rooms, queues, accounts: Node + `ws`, run with `tsx`, Postgres (`pg`). Imports the fight code straight from `apps/web/src`. |
| `deploy` | Docker Compose, Caddy, backups for the production server (`deploy/README.md`). |
| `ml` | Python training scripts (PyTorch on the GPU) for the letter and shape models. |
| `plans`, root `.md` files | Design notes (see `Overview.md`). |

## In the browser (everything runs on the player's device)

- **Hand tracking:** MediaPipe Hand Landmarker (`@mediapipe/tasks-vision`), two hands, every camera frame
  (`trackers.ts`). Points get One Euro smoothing; a bad-frame guard keeps blurred frames out of drawn strokes
  (`smoothing.ts`).
- **Letters:** our own small network on hand points, in true pixel proportions (`recognition.ts`, weights in
  `public/models/letters.json`, trained by `ml/train_letters.py`). A "none" class keeps a relaxed hand from
  charging. Extra checks in `rules.ts`.
- **Drawings:** a second network on stroke features (`shapes.ts`, `public/models/shapes.json`,
  `ml/train_shapes.py` on synthetic strokes from `ml/synth_shapes.py`), plus counting rules for shapes the
  network can't count (Meteor spikes, Sunfire points, Plasma petals, Storm bumps).
- **Fight:** `combat.ts` is a pure simulation (no DOM, no timers; the caller passes the time), shared by the
  practice AI (`battle.ts`), the dummies (`team.ts`), the server and the style sim (`scripts/style-sim.ts`).
- **Screen:** `SpellPage.tsx` (the fight screen; redraws every 25 ms), `effects.tsx` (spells, impacts,
  statuses as DOM/SVG + CSS animations). Look: the Dec 4 redesign (`src/redesign*.css`) on top of the older
  theme files in `src/themes/`. Fonts are self-hosted.
- **Sound:** Web Audio (`sfx.ts`): recorded effects in `public/sfx`, plus impacts and the pencil sound made in code.

## Online

- One Node process holds the rooms in memory and runs the fight; clients send what they did, the server sends
  each player the fight from their side (`teamView.ts`), only the fields that changed. Protocol types in
  `protocol.ts`. Load test and numbers: `server/README.md`.
- **Accounts:** optional Google sign-in (`server/auth.ts`), one session cookie; profiles, friends, match
  history and ratings (Glicko, `server/glicko.ts`) in Postgres (`server/db.ts`, `server/social.ts`).
- **Hosting:** one AWS Lightsail server running Docker (Caddy for HTTPS, the game image, Postgres), deployed by
  GitHub Actions; nightly database backups to S3 (`deploy/README.md`). `render.yaml` is only for quick test
  builds without a database.

## Checks

- Type check: `npx tsc --noEmit -p tsconfig.app.json` in `apps/web` (plain `-p .` checks nothing).
- Lint: `npm run lint` (CI fails on errors); build: `npm run build`; AI ladder: `npm run sim`.
- UI changes: check a phone size (375 x 812 and a short landscape) and desktop (`UI Design.md`, "Mobile check").
