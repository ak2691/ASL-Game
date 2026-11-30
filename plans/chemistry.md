# Chemistry (draft, Nov 30)

Proposed replacement for marks and reactions (`combos.md`). Goal: CS2's ratio, very little to learn and a lot of
ways to use it. Fast pace, parry, drawing speed and pips stay.

**The one rule:** elements act like they do in real life. Light cleans everything off; dark punishes everything
that's on. References: Zelda BotW's chemistry engine, Magicka, Divinity: Original Sin 2 (wet + lightning = stun).
Nothing is taught from a table; if a player can't guess it, cut it.

## What a beginner learns

Sign an element, draw light or heavy, throw. Parry. "Elements act like real life."

## Two places elements meet

1. **On them** (thrown). An element leaves a state. A new element changes the state the way physics would.
2. **In the air.** Spells clash. Throwing second can answer their spell mid-flight, so a held spell is a threat
   both ways: that's the neutral.

No self-casts for the five elements (Nov 30): defending yourself costs the damage you'd have thrown, so they'd
rarely be right. Defense is parry, air clashes, and Angelic.

## On them

| Element | State | What changes it |
|---|---|---|
| Water | **Wet** | Lightning: conducts, big hit. Ice: **Frozen** solid (short lock). Fire: steam, both gone |
| Fire | **Burning** (damage over time, grows) | Water or Earth: put out. Ice: melts, both gone |
| Ice | **Chilled** (pips refill slower) | Fire: melts into Wet. Water: Frozen |
| Lightning | **Shocked** (brief jolts: can't throw during one) | Water: conducts, big hit. Earth: grounded, gone |
| Earth | **Buried** (spells easier to parry) | Water: mud, slower too. Lightning: grounded, does nothing |

One state at a time, and a new element always turns the old one into something (or nothing), like real matter.

## In the air

**Spells clash: the bigger one survives, smaller. A counter element counts double.**

Size: light 1, heavy 2, signature 3 (a counter doubles it). Bigger survives, minus the smaller's size; equal = both
gone. Shown as the surviving spell shrinking, no numbers on screen.

| Clash | Result |
|---|---|
| Water light vs Fire light | Water wins (2 vs 1), flies on as a light |
| Water light vs Fire heavy | 2 vs 2: both fizzle (a splash on a bonfire) |
| Water heavy vs Fire heavy | 4 vs 2: water flies on as a heavy |
| Fire heavy vs Earth light | No counter, 2 vs 1: fire flies on as a light |
| Water heavy vs Fire signature | 4 vs 3: water flies on as a light |

Counters: Water beats Fire and Earth. Fire beats Ice. Ice beats Water. Earth beats Lightning. Lightning beats
Water. Angelic and Unholy counter each other.

## Angelic and Unholy (both in every match)

- **Angelic purifies** (the one defensive element). Heal: purify yourself (everything off) and heal. Thrown: cleans
  the target, so their buff goes, but so does your own setup on them.
- **Unholy corrupts.** Damage grows with whatever is on them (small on a bare target, big on a Burning or Shocked
  one). Execute lives here. Doom stays. Shroud (darkness hides your casting) stays.

## Signatures

Stay (Nov 30). Each is a bigger version of its element's physics; in a clash a signature is size 3.

## Removed if adopted

Marks table, the eight reactions, extender/ender, chain rule, Plasma/Storm/etc. names, Counterspell (air
clashes do its job), Aegis and Blessed.

## Open (judge each)

- Air clashes: can you react in time, or only with a held spell? (Lights fly ~0.3 s, a cast takes ~1.2 s.)
- Is every "on them" row guessable without reading? Weak spots: Earth's state, Ice beating Water, Lightning beating Water.
- Each signature's physics (fire wave, flood, storm...).
- Numbers: none yet; balance check once the rules are picked.
- Bots: AI questions from `ai-new-spells.md` for each new spell before building.
