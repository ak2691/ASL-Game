# Abracaduel: Overview

What the game is today, and where the details live (updated Dec 4 2026).

## The game

A wizard duel cast with your hands in front of a webcam. **Sign an ASL letter to charge an element, draw a
shape with the other hand's index finger, push toward the camera to throw.** A hand-sign game for everyone, not
an ASL course: "the spellbook is the real ASL alphabet". Video never leaves the device.

- **Elements:** F Fire, I Ice, L Lightning, E Earth, W Water (counter cycle: Water > Fire > Ice > Earth >
  Lightning > Water), plus A Angelic (heals, buffs) and U Unholy (curses), which counter each other.
- **Spells:** line = light, H = heavy, one signature drawing per element, Angelic/Unholy drawings, and combos
  (sign C, then two elements: Magma, Steam, Storm, ...). Numbers live in `apps/web/src/combat.ts`; the
  Spellbook and Tutorial read the same constants.
- **Power:** each element has a power %; casting drains it and it refills over time. Under the cutoff,
  counterspells fail. **Statuses** (Soaked, Shroud, no-heal, ...) show as icons on each fighter's name row.
- **Defense:** the counterspell (sign the element that beats theirs, draw a circle, push) and the parry (push both
  hands just before a hit; bigger spells have a bigger window; `plans/parry.md`).
- **Slow spell:** pull back, hold, then push: same damage, slower flight, so you pick when it lands.
- Balance history: `plans/balance.md`. A rules redesign (marks and reactions) lives on branch `rules-v2`.

## Modes

- **Play:** Casual queue (1v1 or 2v2, parties of two), Ranked (coming soon), Custom rooms with a 4-letter code
  (up to 4 players, host sets each player's HP). The server runs every online fight (`server/`).
- **Bots:** practice wizards from easy to hard (`AI Difficulty.md`, `apps/web/src/battle.ts`).
- **Training dummy:** one or two dummies, chosen spells, speeds and aids.
- **Tutorial:** chapters (Basics, Elements, Signatures, Angelic & Unholy, Combos, Slow spell, Status & aiming)
  with Try it steps on the dummy.
- **Accounts (optional):** Google sign-in, wizard name and portrait, friends, match history. Guests play
  everything except Ranked (`plans/accounts.md`).

## Team modes

- No faces, ever: other players are cards (name, HP, statuses, power, live drawing).
- Aiming: while a spell is ready, the signing hand's screen zone picks the target. Heals go to the most hurt ally.
- A disconnected player has 15 s; forfeit is a team vote.

## Audience and respect

- Gamers, ASL learners and the curious, and fluent signers (likely the top players).
- Say what it is: "Cast spells with the ASL alphabet." It practices fingerspelling handshapes; it doesn't teach
  ASL as a language. Get Deaf and fluent signers testing early. Never add non-standard sign variants as game
  allowances (`Recognition.md`, "Palm-out H").

## Where things are

| What | Where |
| --- | --- |
| How it's built | `Tech Stack.md` |
| Recognition, retraining | `Recognition.md` |
| UI look, HUD, mobile rules | `UI Design.md` |
| Practice AI | `AI Difficulty.md`, `plans/ai-*.md`, `apps/web/src/battle.ts` |
| Balance log | `plans/balance.md` |
| Ideas for later | `Future Plans.md` |
| Deploying | `deploy/README.md`; server notes in `server/README.md` |
| Privacy policy (must match the code) | `apps/web/src/PrivacyPage.tsx`, rules in `CLAUDE.md` |
