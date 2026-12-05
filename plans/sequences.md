# Best sequences (main, Nov 30)

The strongest orders of moves in the current rules (no quick interrupt). Not taught in game: players find these.
Numbers from `combat.ts`; recheck after any balance change.

Every good sequence does one of three things: **amplify** a hit, **protect** a long cast, or **deny** their plan.
Power runs under all of it: rotate elements, and keep the payoff's element fresh.

## Amplify: set up, then cash in

| Sequence | Why it's good |
|---|---|
| Ice heavy → Earth heavy | +50% on the next hit: Earth's 24 becomes 36 |
| Frozen Prison → Earthquake | 1 s frozen and +60%: the biggest single hit (38 → ~61) |
| Fire light → Execute | The burn counts as a curse: Execute 60 instead of 30, for a cheap light |
| Thermal Shock → signature or combo | +75% for 6 s, plus a burn that also makes them cursed for Execute |
| Twilight → combo | They take double for 8 s and you take half: the burst window |
| Counterspell → signature | Stunned until your next hit (up to 3 s): a signature (~2.4 s) fits, a combo (~4 s) doesn't |

## Protect: get a long cast through

| Sequence | Why it's good |
|---|---|
| Shroud → combo | They can't see your charge, so they can't pick the counterspell that beats it |
| Plasma → Glacier or any combo | Their elements drop to 50%; counterspells need 70%, so theirs fail for a while |
| Steam → heal or combo | Their next 2 attacks miss: a free window to build |
| Thunderbolt or Storm → long drawing | Throws fizzle in a pulse, so they can't punish you mid-drawing |
| Earthquake → your big cast | Knocks their charge off: whatever they were building to stop you is gone |

## Deny: break their plan

| Sequence | Why it's good |
|---|---|
| Grave → pressure | No heals or armor for 10 s: trade hits knowing they can't recover |
| Counterspell on their Heal | Stops the heal and ends their regen |
| Doom → parry | They must land a cast within 2.5 s, so they rush one: parry it back |
| Drain their counter element → big cast | Their counterspell needs 70% power in it; after they've spent it, you're safe |

## Resource reads

- **Power:** spamming one element weakens it. Save the payoff's element (Earth for big hits, Unholy for Execute)
  and set up with the others.
- **Their power is public:** elements below full show under their bar. Under 70% in the element that beats yours,
  they can't counter you.
- **Readied spells fade in 3 s:** holding one is a threat, but only briefly.

## Gaps (fixed Nov 30)

- **Water and Angelic had no payoffs.** Water hits now leave **Soaked**: the next Lightning hit within 4 s does
  +50% (Water → Lightning heavy: 16 → 24; Water → Thunderbolt: 28 → 42). Soaked counts as a curse for Execute.
  A Heal now leaves **Blessed**: your next direct hit within 4 s does +30% (Heal → Earthquake: 38 → ~49).
- **Glacier as the default answer.** A plain Fire counterspell now melts it too (fire beats ice), not only the
  Fire + Ice combo counterspell.
- **Heavy spam with no interrupt.** Not a real gap: a counterspell lands on any charge of the element it beats,
  heavies included, so heavies are answered by counterspell or parry. Watch in playtests anyway.
