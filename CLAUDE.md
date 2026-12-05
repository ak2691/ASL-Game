# Project notes

## Before finishing anything: lint and typecheck

CI runs `npm run lint --prefix apps/web` and fails on any ESLint error. Before calling a change done, run both and
fix what they report:

- `npm run lint --prefix apps/web` (zero errors; don't add new warnings)
- `npx tsc -p tsconfig.app.json --noEmit` from `apps/web`

Common trap: comma expressions as statements (`cond && (a(), b())`) fail `no-unused-expressions`; use a block.

## Privacy: collect as little as possible, keep the policy true

The privacy policy is `apps/web/src/PrivacyPage.tsx`. It must always match what the app and server really do.

- **Check every change** for new data: anything new sent to the server, stored in the database, logged, put in
  cookies/localStorage, or loaded from a third-party host (CDN, fonts, analytics, ads, payments, error tracking).
  If any applies, update the policy page and its `UPDATED` date in the same change, and tell the user.
- **Default to not collecting.** Camera video and hand landmarks never leave the device and are never logged.
  No analytics, session replay, ads or tracking cookies without asking the user first. IPs stay in memory only
  (rate limits); never store them. Never log emails, names or chat.
- **Self-host third-party files** where practical (fonts already are), since every outside request leaks IPs.
- **Under-13s:** the game is not aimed at children. Don't add kid-targeted content or marketing without
  raising COPPA first.

## Scrollable UI over a running arena must stay smooth

The fight screen (`apps/web/src/SpellPage.tsx`) re-renders the whole page every `UI_TICK_MS` (25 ms) and the hand
tracker runs every camera frame. Anything scrollable or interactive opened on top of an arena (menus, modals,
panels, lists) will stutter unless it's kept off that path. Every new one:

- **Throttle the page behind it.** Opening it must set `menu` (or equivalent) so the tick redraws only every
  `MENU_REDRAW_MS` while it's open; the fight keeps running underneath.
- **Memoize it.** Wrap the component in `memo`, pass stable callbacks (the `menuApi` pattern: a ref to the latest
  setters behind `useMemo`'d wrappers) and memoized arrays/objects, so the tick never re-renders it.
- **Give the scroller its own layer.** `will-change: scroll-position; overscroll-behavior: contain; contain: paint`
  (see `.dm-body` in `App.css`). No page-wide `wheel`/`touchmove` listeners; no `backdrop-filter` on big areas.
- **Check it** on a phone-size viewport too, with the arena running behind (e.g. dummy attacks on).

Fixed Nov 26 for the Training dummy menu (it scrolled at what felt like 24–30 fps).
