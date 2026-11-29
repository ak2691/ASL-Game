# Reactions: combos as setups (design draft, Nov 29 2026)

Built Nov 29 (branch `rules-v2`; these are the only rules there). The why behind `plans/spell-redesign.md`.

## Status

**Decided**
- Reactions replace the castable combos (direction only; details open below).
- Readability: state shows as effects and thresholds, never only numbers or sound.
- What the game is, and the checklist (section below).
- Dropped: movement or lean-to-dodge, stricter drawings, push speed, drawing-quality grades.
- Parked: guard (a rest-position block), until reactions settle.
- Power becomes pips: 3 per element, every cast costs 1 (signatures 2), empty = weak with no effects, opponent shows only
  cracked elements (Nov 29; "Power: pips" below). Refill time and weak damage get tuned with the sim.
- Playstyles (aggressor, punisher, controller), fight states, verbs (Nov 29; sections below).
- Reaction rules: one result per pair, one mark at a time, lights and landed counters mark (Nov 29;
  "Reaction rules" below).

- From `plans/spell-redesign.md` (Nov 29): no recovery after throws; lights only mark, heavies and up
  detonate; combo scaling (weaker per link, one extender per chain); Earth gets Rooted; Unholy costs HP;
  no wards, no counter-hits; the sign-and-push interrupt is removed (stopping a cast always costs a drawing);
  Soaked washes away the next mark they'd leave; Chilled halves pip refill; Rooted doubles the foe's parry window against them.

**Reaction table replaced (Nov 29):** Earth marks now; the eight-reaction table in `plans/spell-redesign.md`
section 4 supersedes the table below. Angelic, Unholy, curse slot and mark-duration rule: section 6.

**Open, in this order**
1. Numbers for everything (durations, damage), via the balance check and the sim.
2. Smaller pieces: one timing grade per cast (release timing?), signing the next letter while drawing,
   post-match stats, short rounds (best of 3), reaction hype moments.
3. Later: loadouts or mains.

## Why

- Today's combos (sign C + two elements + a hard drawing) are just stronger spells to memorize.
- Each spell's effect was designed on its own. Apart from the counter cycle, spells don't work together, so
  there are no pairings to discover. The payoffs that exist are generic (chill and Execute boost any hit).
- What a fighter has to know mid-fight is shown as data ("F42", timers, icons), so reading the opponent feels
  like homework, not a read.

## The idea

Combos happen **on the target, across casts**. An element leaves a **mark**. A *different* element landing on
that mark triggers a named **reaction** and uses the mark up. Example: Fire lands (Burning), then Earth lands
on them: Magma. No C sign, no combo drawing.

- The 9 combos go away as castable spells. The elemental ones become reactions (Glacier's slow crush doesn't
  survive). Twilight, Sunfire and Grave: open question (keep as the only C combos, or make them Angelic and
  Unholy reactions).
- The detonator's size sets the reaction's size: heavy = medium, signature = full and slow (risks the mark
  fading or getting countered). Lights only mark.
- Drawings to learn: 11 spell drawings plus line, H and circle (was 20 plus those).

## What the game is (decided Nov 29)

**A blitz duel of reads, cast with your hands.** Measure it against real-time strategy games like Clash Royale,
not fighting games. It can't have movement, spacing or frame-perfect inputs, and won't try to.

- The "mechanical" half is deciding well and fast under pressure, hand throughput (sign to throw), and parry
  timing. The mental half is reads, routes and patterns.
- Dropped as ways to add motor skill: movement or lean-to-dodge (makes it an exercise game), stricter drawings
  (drives beginners away), push speed (tiring, inconsistent with camera distance), drawing-quality grades
  (would grade the webcam, not the player).

Checklist every change is held to:
1. Players **see** the state without reading numbers.
2. Every exchange is a **read**, not a lookup.
3. A decision every couple of seconds, makeable on instinct.
4. A deck or main to identify with (loadouts, later).
5. Short matches, fast requeue (also for arm fatigue).
6. Players can see themselves getting faster and sharper (post-match stats).
7. Casting **feels** great (impact, reaction moments).

## Skill: fast reads, not analysis

Brawlhalla's skill is mostly movement and spacing (motor), so its decisions can stay light. Ours is mostly
decisions once the drawings are learned, so the decisions have to be the fun kind:

- **Reads:** guessing what *this person* will do, from what you can see. Fast, personal, satisfying.
- **Knowledge:** patterns worth learning once (Water then Lightning makes Conduct).
- **Not arithmetic:** nobody should compare 42% to 70% mid-fight. If the answer is computable, the game shows it.
- Motor skill that stays: throughput (sign to throw), parry timing, and timing a detonator into a visible window.

## A combo in four phases

1. **Opening:** a landed counter (3 s silence), a stopper spell (silence, knock-off), a parry, a whiff punish, their
   fizzle, catching a long signature mid-drawing. Different openers allow different routes.
2. **Mark = advantage that takes away one escape.** Example: Static means their throws fizzle during a pulse,
   so their counter can't come out then. Picking a mark is picking which escape to take away.
3. **Follow-up window = the guess.** Attacker: detonator A or B, now or delayed. Defender: ready counter A or
   B, parry, cleanse with Heal, or trade. Every wrong guess costs (whiff lock, parry stagger, a counter
   thrown at nothing).
4. **Ending:** an **extender** opens a new window (for example a short silence) and the chain goes on; an
   **ender** hits big and resets. Guaranteed follow-ups only after big openings, and short.

## Principles every mark and reaction must meet

1. **Readable at a glance, without sound.** The state shows on the target's card as an effect, never only as a
   number, text or sound (see Readability).
2. Worth landing on its own, and takes away one escape.
3. Two detonators per mark, needing different counters (so the defender has to guess).
4. Every escape costs something if guessed wrong.
5. Openers decide routes; extenders and enders decide how a chain ends.
6. Chaining drains your own power, so it's never free.
7. Fun with mouse and keyboard; better with hands.

## Readability

The fighter watches three things: **the opponent's card**, **their own hand** (the can't-act ring), and **the
spells in flight**. Anything that matters must be visible there.

- **No sound needed, ever.** The spellbook is the ASL alphabet; Deaf players must never be at a disadvantage.
  Sound may repeat what's on screen, never carry it alone.
- **Counts, not numbers.** Your own pips by your letters; on the opponent, only cracked (empty) elements. Exact
  numbers live in the Spellbook.
- **Marks are effects on the card:** flames, frost creeping in, dripping water, sparks flashing in the real
  pulse rhythm. They fade visibly (frost melts, flames die down) and flicker in their last second.
- **The game does the lookup, the player does the choosing.** When the target has a mark, the attacker's two
  detonator letters glow. When you have a mark, your counters for those two detonators glow. Experienced players
  may turn the glow off.
- **Budget test:** if it can't be shown on those three things, it shouldn't matter mid-fight.

## Power: pips (decided Nov 29)

Replaces wear stacks, gradual damage loss and the 70% / 100% thresholds. Why: 8 meters per player read as
numbers ("F42 under 70%?"), with two thresholds to remember. Pips keep what wear was for (no spam, rotate
elements, drain the element that beats yours, no free parries) but you count them instead of calculating.

- **3 pips** per element, and 3 for parry. **Every cast costs 1**: light, heavy, signature, counterspell,
  Angelic, Unholy, parry (landed or missed). The third cast in a row cracks the element.
- Heavies cost the same 1 pip as a light (they're the detonators; their cost is drawing time). **Signatures cost
  2** (Nov 29): the big spell drains you, and Chilled's slower refill delays the next one.
- Refill: 1 pip every ~4 s per element while below 3 (start value; tune with the sim).
- Empty: the spell still goes out (the game never refuses an input), at ~30% damage (today's floor; tune).
- **One rule:** with a pip, a spell is at full strength with all its effects. Empty (cracked): weak and no
  effects. Counters fail, no mark, no reaction, Heal doesn't cleanse, Earthquake doesn't knock
  down. An empty parry lets damage through.
- Power is our spacing: their cracked elements show what they can't counter; your pips show what you can still
  threaten with. Chains spend pips, so long chains open you up.
- Shown as pips by your own letters; on the opponent's card, only cracked elements.
- To redo: every 70% / 100% rule becomes "has a pip"; Plasma's 50% cap needs a new meaning; bots pick by pips;
  ladder sim and a `plans/balance.md` entry before building.

## Reaction rules (decided Nov 29)

- **One result per pair, either order.** Fire then Ice is the same as Ice then Fire.
- **One mark at a time.** A new element reacts with the mark, or replaces it if the pair doesn't react. The same
  element refreshes it. Marks last ~5 s (start value; one follow-up cast fits, a signature detonator is a risk).
- **Earth leaves no mark;** it only detonates. Pips keep it from detonating every time.
- **Lights mark.** A light then a heavy is the basic two-hit (two pips).
- **A landed counterspell leaves its element's mark.** The big opening earns one near-sure reaction (the silence
  ends on that hit). A parried spell marks whoever it lands on.
- **No pip, no reaction:** a spell from an empty element doesn't mark or detonate, and the mark stays.
- The detonator's size sets the reaction's size (heavy medium, signature full). Lights only mark an unmarked
  target and never detonate (Nov 29).

Six reactions (names are working names). Each mark has exactly two detonators with different counters, and
Earth is always one of them:

| Pair | Reaction |
|---|---|
| Fire + Earth | Magma |
| Ice + Earth | Shatter |
| Lightning + Earth | Grounded |
| Water + Earth | Mud |
| Fire + Ice | Thermal |
| Water + Lightning | Storm |

| Mark | Detonator 1 (its counter) | Detonator 2 (its counter) |
|---|---|---|
| Burning (Fire) | Earth (Ice) | Ice (Fire) |
| Chilled (Ice) | Earth (Ice) | Fire (Water) |
| Static (Lightning) | Earth (Ice) | Water (Lightning) |
| Soaked (Water, replaces mend) | Earth (Ice) | Lightning (Earth) |

Pairs that don't react (Fire + Water, Fire + Lightning, Ice + Water, Ice + Lightning) just replace the mark.
Steam, Plasma and Freeze from the earlier draft aren't reactions now; their ideas can live on inside the six.

## Playstyles (decided Nov 29)

Today aggression wins: attacking is cheaper than answering, defense has only two verbs (counter, parry) and
neither uses your own spells, and committing to a long drawing is rarely punished. The fix is spells for the
other styles and making commitment exploitable, not stronger counters. Target: no style worse than ~35/65
against another (measure with bot personalities in the ladder sim).

| Style | Plays like | Wins by | Weak against |
|---|---|---|---|
| Aggressor | Mark, react, mark again | Overwhelming before they answer | Punisher (every cast commits) |
| Punisher | Waits, reads, counters and disrupts | Making their move backfire | Controller (never commits big) |
| Controller | Disrupts, drains, sustains | Wearing them down | Aggressor (wins before control sets up) |

Every element should support more than one style (no "ice guy"). Loadouts are parked: without a visible
character they'd only be spell lists, and they'd box in what spells can do. Style comes from how you play a
shared spellbook, like aggro, control and combo in card games.

## Fight states

Each style wants a different state, so fights move between them. Each needs an at-a-glance visual.

- **Neutral:** nobody committed (controller's comfort).
- **Committed:** someone is drawing or has a spell readied, so they're vulnerable (punisher's moment).
- **Pressure:** a mark is on someone (aggressor's moment).
- **Punish:** someone is locked, silenced or fizzled (a free window).

## Verbs (the content model)

Elements and marks are the fixed vocabulary. **Spells are the content**: each is an element plus one or two
verbs, so new spells add combos with no ceiling (only balance limits it). Verbs: **apply** a mark, **consume**
it (a reaction), **convert** it, **spread** it, **extend** or **protect** it.

- Wards (traps) were tried and dropped Nov 29; see `plans/spell-redesign.md`.
- Each new spell needs a new drawing plus balancing; that's the cost of content, and cheaper than a new
  character in other games.
- Big updates can add a new verb or a new school: the spellbook is the ASL alphabet, about 8 of 26 letters used.

## Open questions

- What each mark does alone (which escape it removes), and each reaction (extender or ender).
- Earth is in every mark's pair, so the Ice counter is always a live guess. Watch whether that makes Earth
  too central.
- Angelic and Unholy: Heal as the anti-reaction cleanse; Unholy curses as marks for Execute?
- Kill time: a two-cast reaction is faster than a 4 s combo; check with the ladder sim.
- Phone: marks and cracked orbs readable at small size without breaking the clean HUD.
- Before building: the AI questions in `plans/ai-new-spells.md` and a pass in `plans/balance.md`.
