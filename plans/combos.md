# Reactions and combos

Everything about marks, reactions and the combos built from them, in one place. Numbers live in `V2` in
`apps/web/src/combat.ts` (the game, Spellbook and tutorial read them from there). The why behind the system:
`plans/reactions.md`; kits and history: `plans/spell-redesign.md`.

## The flow rule (design law)

> **Easy setups never stop someone from playing.** Only hard-earned things can take a turn away: a counterspell
> you read and drew, a parry you timed, a hard signature drawing (Frozen Prison, Earthquake). An easy reaction can
> make the next moment dangerous, but never lock someone out.

Fights should be a flow state: both players attacking, setting up and answering constantly. Static passes (it has
gaps you can time around); a light + heavy that stuns does not. Check every new effect against this rule.

## Spell sizes

| Size | Drawing | Pips | What it does with marks |
|---|---|---|---|
| **Light** | a line | 1 | Leaves its element's mark on a target with **no** mark. Never sets off a reaction. On a marked target it just hits |
| **Heavy** | an H | 1 | On a mark it reacts with: **sets off the reaction** (the mark is used up). On its own element's mark: refreshes it. Otherwise: **replaces** the mark with its own |
| **Signature** | the element's own drawing | 2 | Like a heavy (react, refresh or replace), plus its own verb (below). Tidal Wave never reacts: it converts |
| **Counterspell** | circle + line | 1 | If it lands (they hold the element it beats): silences them until your next hit, and leaves its mark on an unmarked target |

Every reaction does its full effect, whether a heavy or a signature set it off.

Signature verbs: **Meteor** on Burning doubles and restarts the burn · **Frozen Prison** silences 1 s, then Chilled
or a reaction · **Thunderbolt** sets off the reaction and the mark stays, back to a full 4 s (two reactions from one mark; otherwise like a Lightning heavy) · **Earthquake**
interrupts them (their drawing is cancelled), then Rooted or a reaction · **Tidal Wave** heals you and turns their mark into Soaked.

## Marks

One mark at a time; it lasts 4 s. A heavy or signature can replace it (a skill: fix a mark you didn't want).

| Mark | From | On its own | Reacts with |
|---|---|---|---|
| **Burning** | Fire | Burns, a little more each second | Earth (Magma), Ice (Thermal), Lightning (Plasma) |
| **Chilled** | Ice | Their pips refill at half speed (parry too) | Fire (Thermal), Earth (Shatter), Water (Freeze), Lightning (Hailstorm) |
| **Soaked** | Water | The next mark they'd leave washes away | Lightning (Storm), Ice (Freeze), Earth (Mudslide) |
| **Static** | Lightning | In each pulse (0.5 s on, 1 s off; light 2 pulses, heavy 3) they can't throw, counter or parry. They can still draw | Fire (Plasma), Water (Storm), Ice (Hailstorm) |
| **Rooted** | Earth | Their spells are easier to parry (200 ms window instead of 75) | Fire (Magma), Ice (Shatter), Water (Mudslide) |

Fire + Water and Earth + Lightning never react.

## The eight reactions

**Enders** hit hard. **Extenders** hit small and add an effect to keep going. In one chain (reactions on the same
target less than 5 s apart) only the first extender gets its effect.

| Reaction | Pair | Type | Effect | Pick it when |
|---|---|---|---|---|
| **Magma** | Fire + Earth | Ender | Burns 40 over 4 s | They can't Heal (Heal cleanses it); it also pushes them to Heal, which you can counter with Unholy |
| **Thermal** | Fire + Ice | Ender | 32 damage, then **steam**: your charge and drawing are hidden for 3 s | They keep reading you and holding counters |
| **Shatter** | Ice + Earth | Ender | 40 damage, **breaks Aegis and Blessed** | They're turtling, or Blessed would stop your Execute |
| **Plasma** | Fire + Lightning | Ender | 18 damage, **overcharged**: your next spell (within 6 s) costs no pips | You're low on pips but want to keep attacking, or want a signature right away |
| **Storm** | Water + Lightning | Extender | 8 damage, a static rhythm for 3 s (0.5 s on, 0.6 s off), and leaves them **unmarked** | You want a timing window: mark them in a gap, land the next one in a pulse |
| **Freeze** | Ice + Water | Extender | 8 damage, and they're **Chilled again** | You want the next reaction without spending a light |
| **Mudslide** | Water + Earth | Extender | 8 damage, and you get a **mud wall**: their next spell at you (within 6 s) is blocked | You're about to commit to a long signature, or trading hits |
| **Hailstorm** | Ice + Lightning | Extender | 8 damage, and a **hailstone** lands on them 2 s later: 16 damage, parryable, and it **marks or reacts like an Ice heavy** | You want a second hit on a clock to sync or split with your own |

## Timing: the core skill

| | Time |
|---|---|
| A person's cast (sign, draw, open) | light ~1.2 s, heavy ~1.85 s, signature ~2.2-2.6 s |
| Flight | Lightning light 0.25 s, light 0.32, counter 0.24, heavy 0.7, signature 0.85 |
| Readied spell can be held | up to 3 s before the push |
| Pips | 3 per element and parry; one back every 3 s; not enough = the cast fails, nothing spent, 0.5 s NO PIPS |

**The held release** is the skill: draw early, hold the readied spell, push so it *lands* at the right moment
(push time = landing time minus flight). Server ticks are 25 ms; the parry window is 75 ms (3 ticks); a Static
pulse is 500 ms (20 ticks). Rhythm-game logic: a visible beat, a window around it.

The fastest follow-up after a throw lands ~1.3 s (light) to ~1.9 s (heavy) after the first spell lands. A window
that closes sooner can only be hit by a spell already readied.

## Follow-up families (not taught in game)

The game says what each effect does; players find these themselves, like fighting-game combos. No callouts.

1. **Window links:** land a spell in a Static or Storm pulse: they can't parry or counter it.
2. **Extender hubs:** an extender leaves a way to continue: Storm leaves them unmarked (light, then heavy), Freeze
   re-Chills (heavy straight away), Mudslide covers your next commit, Hailstorm's stone can set off the next
   reaction itself. Soaked reacts into three extenders; Chilled into two.
3. **Hailstone combos:** mark them with something that reacts with Ice (Burning, Rooted, Soaked, Static) before
   the stone lands, and the stone sets off Thermal, Shatter, Freeze or another Hailstorm (no effect in the same
   chain). Or land your own heavy with the stone (one parry catches both, a miss eats both) or just apart from it
   (they need two pushes).
4. **Read routes:** a landed counter silences and marks with your element. Choose the counter whose mark sets up
   your next reaction: they charge Earth, Ice counter = Chilled, then any of four reactions.
5. **Reversals:** a parried spell marks whoever it lands on (parry their Fire heavy: *they're* Burning). Rooted
   makes their next spells easy to parry. Mudslide's wall eats their answer to your commit.
6. **Starvation:** pips are hard. Bait parries until their parry pips are gone (shown empty on their card).
   Chilled slows every refill. Plasma's free spell lets you keep going when they expect you to be dry.
7. **Mark management:** replace a mark with a heavy that doesn't react (Earth on Static, Fire on Soaked) to pick
   which reaction comes next. Tidal Wave turns any mark into Soaked; Thunderbolt reacts without using the mark up; Meteor doubles Burning.
8. **Forced moves:** Burning and Magma push them to Heal (counter it with Unholy); Doom makes them throw within
   4 s, so their throw is predictable.
9. **Hidden release:** Thermal's steam and Shroud hide your charge and drawing: they can't pre-hold the counter
   or see the held spell coming.

## Theory: why it works this way

- **Sequences, not one button.** One mark at a time means damage comes from strings (mark, react, mark, react),
  shaped by order, timing and pips, like fighting-game combos. Stacking marks and detonating them all would make
  light spam the only route.
- **Every reaction answers a situation.** Damage alone would make elements interchangeable, chosen only by pips.
  Armor (Shatter), reads (Thermal), low pips (Plasma), commits (Mudslide), tempo (Freeze), timing (Storm,
  Hailstorm), can't heal (Magma).
- **Reads, not math.** No hidden multipliers: a reaction always does what its card says.
- **Timing over speed.** Drawing speed and reaction time plateau; landing things in windows keeps improving with
  practice, and the opponent is always the variable.
- **Nothing is unanswerable for free.** Every window has an answer before it opens: counter the charge, parry the
  setup light, Heal to cleanse, keep your pips.

## Element roles

| Element | Role in combos |
|---|---|
| Fire | Cash-out: three enders (Magma, Thermal, Plasma) |
| Ice | Most reactions (four); the hailstone |
| Water | Extender hub (Storm, Freeze, Mudslide); Tidal converts |
| Lightning | Windows (Static, Storm); the fastest light for tight timing |
| Earth | Defense and reversals (Rooted, the mud wall); Earthquake interrupts |

## Open

- Numbers after playtests (style sim: `npm run style-sim` in `apps/web`; scripted players don't use steam, the wall,
  the free spell or the hailstone yet).
- Silence chains (counter, then Frozen Prison) are the one place a lockout could repeat; watch in playtests.
- (Done: the hailstone falls with a growing shadow.)
- **To sort out (Nov 30):**
  - Marks vs status effects: they act alike (Burning, Static, Steam, Overcharged, mud wall, Doomed...). Decide which
    are marks (one at a time, react) and which are statuses, and name/show them consistently.
  - The chain rule: is it needed? Pips already cap repeating one reaction (3 per element, one back every 3 s), and
    different elements give different reactions anyway. Options: keep, "same extender can't repeat in a chain"
    (opens Storm › Hailstorm timing lines), or drop it.
  - Burning grows: a steeper burn ramp would make "react now or let it burn" a timing choice.
  - Bots: redo for the new rules (solo first, duos later); the Training dummy as a real opponent.
