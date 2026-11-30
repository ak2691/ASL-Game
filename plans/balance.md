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

### Static locks, pips are hard (Nov 29)
Static pulses now block parries and counters too (throws already fizzled); drawing still works. Pips are a hard
resource: not enough = the cast fails at the drawing, nothing spent, 0.5 s can't act (was: 30% damage, no effects).
Style sim, 150 games a row: aggressor vs
punisher 43%, vs controller 50%, punisher vs controller 55%, mirror 52%, better vs worse 98-99%; no-pip fails 0-1%.
The scripted players don't time links, so the sim understates how much this helps a skilled attacker.

### Pips 3 s, light Static 2 pulses, chain window 5 s (Nov 29)
Pip refill 4 -> 3 s (4 felt slow). A light's Static is 2 pulses (0 and 1.5 s; one pulse ended before any follow-up
could land). Chain window 3 -> 5 s (a light + heavy takes ~3 s). Style sim, 150 games a row: aggressor vs punisher
39%, vs controller 44%, punisher vs controller 55%, mirror 49%, better vs worse 98%. Faster refill means more parry
pips, so defense gained; still inside 35-65. If aggression drifts lower, keep parry pips at 4 s.

### Reactions reworked, no scaling (Nov 30; plans/combos.md)
Reactions always do full effect (dropped: heavy detonator 60%, second-in-chain 60%). Thermal's unparryable detonator
removed; Thermal adds steam (your charge and drawing hidden 3 s). Plasma: no knock-off, you're overcharged (next spell
free). Freeze: no lockout, re-Chills. Mudslide: no slow, you get a mud wall (blocks their next spell at you).
Hailstorm: no no-parry, no static; a hailstone lands 2 s later (16, parryable, marks or reacts like an Ice heavy).
Flow rule added. Style sim, 150 a row: aggressor vs punisher 39%, vs controller 42%, punisher vs controller 48%,
mirror 51%, better vs worse 98-99%. Scripted players don't use the new effects, so this mostly reflects the lost
lockouts and the full-damage heavies.

### One refill time for everything; the sim parries like a person (Nov 30)
Tried parry pips at 4 s (aggressor vs punisher 39% -> 45%), then reverted: every pip refills every 3 s (one rule to
remember). Instead the style sim got more honest: mid-cast (signing or drawing), its players now try a parry 70% as
often and time it 1.5x worse. Parries fell from ~17 to ~7 successful a match. 300 a row: aggressor vs punisher 46%,
aggressor vs controller 61%, punisher vs controller 51%, mirror 51%, better vs worse 94-96%. Per style: aggressor
~54%, punisher ~52%, controller ~44%. Balance swings hard with how often people really parry (at 40% as often the
aggressor beat the controller 70%), so measure real parry rates in playtests before tuning further.

### Thunderbolt reacts and keeps the mark (Nov 30)
Was: refresh their mark's timer (no reaction); no mark, a faster Static (0.5 s on, 0.8 off, 3 pulses). Now: on
Burning, Soaked or Chilled it sets off Plasma, Storm or Hailstorm and the mark stays at a full 4 s, so one mark gives
two reactions (the chain rule still allows one extender effect). Otherwise it acts like a Lightning heavy (replace,
refresh, Static with 3 normal pulses). Checked against the others: the strongest line is Chilled -> Thunderbolt
(Hailstorm, 8 + 16 hailstone) -> the hailstone sets off Freeze on the kept Chilled; 2 pips and the hardest drawing pay
for it. The style sim's players don't cast Thunderbolt, so it can't measure this; watch it in playtests.

### Rooted 200 ms, Unholy costs pips, Doom 2 s (Nov 30)
- **Rooted:** your parry window against a Rooted foe's spells is 200 ms (was 150, 2x the 75 base). Spells don't fly
  slower. Rooted is easy to apply (any Earth light), but parries are capped by 3 parry pips (one back every 3 s) and a
  miss staggers, so a wider window doesn't allow parry crutching; 150 ms was too tight to feel for people who aren't
  only parrying. Style sim, 100 a row, 150 -> 200 ms: aggressor vs punisher 47 -> 50%, vs controller 48 -> 65%,
  punisher vs controller 48 -> 55%, mirror 45 -> 47%; successful parries a match barely moved (6.2 -> 6.1), so most
  of that is 100-game noise. Watch real parry rates.
- **Unholy:** every Unholy spell costs 1 pip (was HP: Doom 12, Shroud 8, Execute 15). One resource to track. Unholy
  pips are their own element, so spamming Doom is capped at 3 then one every 3 s.
- **Doom:** they must land a spell within 2 s (was 4 s) or take 30. Harder to answer: only a spell already readied
  or nearly drawn makes it. Not simmed (scripted players rarely cast Doom).
