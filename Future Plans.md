# Abracaduel: Future Plans

Ideas for later, not commitments. Trimmed Dec 4 2026: built items (parry, combos, team modes, Angelic/Unholy,
slow spell, quick match, accounts, parties) are in `Overview.md`.

**Input principle:** every fight input must read fast and reliably from one ordinary webcam. No depth cameras or
special hardware; no interlocking two-hand shapes.

## Spells and elements

- **Loadouts:** pick ~5-6 schools before a match, so look-alike letters (A/E/M/N/S/T, U/V/R/K, G/H/P/Q) never
  share a loadout. Draft of a school per letter (Arcane, Blood, Crystal, ...) from Nov 2026.
- **Anti-stalemate tools:** unblockable chip, shield break, delayed bombs, rising pressure (sudden death).
- **Hidden information as a perk:** e.g. a spell that hides your trail, or shows a fake shape.
- **Word signs** (from the original design): a small, curated set (5-15) of one-handed, one-motion signs that
  shape a spell (BIG + Fire) or react (block, dodge), gated by a cost. Each checked by a fluent signer. Needs a
  motion model (the old J/Z one was removed with the typing game; its lessons are in `Recognition.md`).
- **Balance rule:** stronger effects cost more time or risk (slower travel, longer drawing, easier to counter).

## Drawing and recognition

- **Shape recorder:** draw a new shape a few times in `?debug`, save it as labeled strokes, check it against
  the others.
- **Orientation-aware shapes** (V vs ^ as different spells); multi-stroke runes for ultimates.
- **Other hand inputs:** charge and release (fist to open), pinch and pull for power, held poses.
- **Real strokes:** many new drawings were trained on synthetic strokes only; check them with real recordings.

## Practice AI

- **Custom bots:** expose the AI's tuning as settings (elements used, cast speed, wait between casts, counter
  chance and speed, attack vs defend). Presets are saved settings over one AI, not new AIs.

## Team play

- **Support spells** for a teammate (shield or cleanse them).
- **Stun diminishing returns per target:** full, half, then immune; resets after ~15-18 s without stuns.
- **Uneven teams:** the outnumbered player gets a bonus (more HP or damage per extra attacker).

## Multiplayer and platform

- **Ranked:** built but switched off (`RANKED_ON` in `PlayMenu.tsx`) while the rules settle.
- Anti-cheat: drawings are read on the server since Nov 27 (`server/README.md`); still to do: reports.
- Lag fairness: a small grace window for casts that arrive just after a silence or interrupt; parry judged on
  the defender's own timeline.
- Scaling past one server: a CDN first (`deploy/CDN-and-safety.md`), then Redis and several game servers.
