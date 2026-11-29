# Practice AI: the Tower

13 floors, from Old Bram to The Archwizard (`LADDER` in `apps/web/src/battle.ts`). Their names, portraits and
lines stay (`Ladder.tsx`, `duo.ts` for the Duo Tower).

## Now: placeholder bots (Nov 29)

The old AI (counter reads, feints, habits, combos, a ladder sim) was built for the first rules and was removed with
them. Each floor is now a simple bot driven by a few numbers in the `AI` table:

| Knob | What it does |
|---|---|
| `every`, `speed`, `ramp` | Time between casts, drawing speed, speeding up during a fight |
| `els`, `moves` | Elements it attacks with; light / heavy / signature weights |
| `healBelow`, `healGap` | Heals when its HP share is under this, at most this often |
| `magic`, `magicRate` | Angelic/Unholy spells it casts besides heals, and how often |
| `parry` | Chance it parries your heavies and signatures (on time) |
| `hintMs` | Intro floors: shows the counter to its charge after this long |

It rotates elements by pips and throws a heavy that reacts when you carry a mark. Drawing times ease from slow at
the bottom of the tower to fast at the top (`aiDrawMs`).

## Next: the redesign

Bots built for marks and reactions, by playstyle (aggressor, punisher, controller; `plans/spell-redesign.md`
section 11, `plans/v2-strategy-sim.md`). Before building, answer the questions in `plans/ai-new-spells.md`.
Keep the human-pace floors learned from the first bots: about 450 ms to react to a charge, 650 ms to draw a counter.
