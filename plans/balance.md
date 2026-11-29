# Balance log

Every spell change gets a quick check against the others, logged here (newest last). Numbers live in `V2` in
`apps/web/src/combat.ts`; the style sim (`npm run style-sim` in `apps/web`) checks matchups.

## Lessons from the first rules (Nov 24-28, replaced Nov 29)

The first version had castable combos, wear (each throw weakened its element), chill bonuses, a sign-and-push
interrupt and a scripted bot ladder. The full log was removed with those rules (it's in git history). What carried over:

- **Variety has to be forced by rules, not hoped for.** Wear made spamming one element lose; pips do the same job
  with less math (3 per element instead of percentages).
- **Healing outpaces damage easily.** Heal 34 -> 42 with a cleanse made defense too strong; heals stay small now.
- **Parry needs a tight window and a cost.** Wide windows (150-200 ms) made signatures ~100% parryable when
  focused; one window for every tier, and missed parries cost something.
- **Bots felt unfair when they countered instantly.** Counters were capped at a human pace (~450 ms to react,
  ~650 ms to draw). Keep that floor in the redesigned bots.
- **Combos as spells were memorization.** Long drawings (4-9 s) for one big hit; replaced by reactions.
- **Interrupts were annoying to receive** and too cheap; stopping a cast now always costs a drawing.

## Current rules

### Rules v2 first numbers, behind a flag (Nov 29)
Not live: only fights made with `rules: 'v2'` use them. Pips replace wear (3 per element, one back every 4 s,
empty = 30% and no effects); marks last 4 s; reactions replace combos (a heavy detonator sets off 60%, a
signature all of it; the second reaction in a chain at 60%). Full tables and the reasoning, including a timing
Monte Carlo: `plans/spell-redesign.md` section 10. Next balance step: the style sim in section 11.

### Rules v2 after the style sim (Nov 29)
Still behind the flag. Heal 30 -> 25, Regenerate 60 -> 42, Aegis 40 -> 35 (healing outpaced damage); parry window
100 -> 75 ms, Chilled 50 ms (parry blocked and reflected too reliably); sudden death at 2 minutes (no healing,
damage x1.5) ends passive stalls. Style sim, 150 games a row: every equal matchup 49-54%.
Details: `plans/v2-strategy-sim.md` section 9.

### Rules v2: marks widened, signatures cost 2 (Nov 29)
Chilled: pips refill at half speed (was a 50 ms parry window). Rooted: the foe's parry window against their spells
is 150 ms (was an element lock). Signatures cost 2 pips. Style sim, 150 games a row: aggressor vs punisher 47%,
aggressor vs controller 53%, punisher vs controller 61%, aggressor mirror 47%; better vs worse 99%. Empty casts
stay at 0-1%.
