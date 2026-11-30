# Spell redesign: elements, marks, spells, playstyles (Nov 29 2026)

**Build status (Nov 29, branch `rules-v2`):** these are the only rules now. The first rules (castable combos,
wear, interrupts) and the old bot AI were removed. Engine: `apps/web/src/combat.ts` (numbers in `V2`). Checks:
`npm run rules-check`; style sim: `npm run style-sim` (both in `apps/web`). Tutorial and Spellbook teach these rules.
The tower bots are placeholders until they're redesigned (answer the questions in `plans/ai-new-spells.md` first).
The HUD shows a mark as an icon with the letters that react with it, and pips as dots (marks as card effects come
later).

Originally a proposal. It builds on `plans/reactions.md` (decided: reactions, pips, readability, playstyles,
verbs). First numbers are in section 10.

## What the references say

| Reference | Lesson | Used here |
|---|---|---|
| Fighting-game frame data (startup, active, recovery) | Big moves are unsafe: long recovery gets whiff-punished. That's what makes waiting a real strategy | **Recovery** after every throw |
| Rushdown, zoner, grappler | Three styles in a loop; rushdown is strong everywhere because defending pressure is hard | Aggressor stays a bit favored, but beatable |
| Smash: attack beats grab, grab beats shield, shield beats attack | Every exchange is a small triangle | **Commit, counter, probe** triangle |
| StarCraft: rush, economy, defense | A rush sacrifices the long game; if it fails you're behind | Chains spend pips and recovery |
| Hearthstone: aggro, control, combo; Secrets | Styles come from one shared pool. A Secret shows *that* it exists, not *which*; players test it with cheap moves | Styles without loadouts (Secrets inspired wards, since dropped) |
| Magic's color pie | Each color is defined as much by what it **can't** do; weaknesses give opponents something to exploit | Every element gets a "can't" |
| Valorant roles (duelist, initiator, controller, sentinel) | Kits mix roles; sentinels hold ground with traps | Every element has spells in several roles |
| Overwatch dive, poke, brawl | Team styles counter each other; flexible heroes fit several | Elements usable in more than one style |

## 1. Commitment (decided Nov 29: no recovery)

Fighting games put risk in recovery because moves are near instant. Here the **drawing is the commitment**: a
signature is seconds of visible startup, and stopped spells already cost you (a landed counter silences, a
parry reflects, a missed parry staggers). So no recovery after throws. The punisher style comes
from counterspells (rewarded with a mark), parry, and disrupting marks that answer how the opponent plays.

## 2. The exchange triangle

| Move | Beats | Loses to |
|---|---|---|
| **Commit** (heavy, signature, reaction) | Probe: you take a big hit while chipping | Counter, parry |
| **Counter or parry** | Commit: their big move backfires | Probe: a feint or light wastes it |
| **Probe** (light, feint) | Counter or parry: baits it out | Commit |

## 3. Elements: identity, mark, and what each can't do

| Element | Fantasy | Mark alone: takes away | Strong at | Can't |
|---|---|---|---|---|
| **Fire** | Relentless | **Burning:** grows until cleansed or consumed, so they can't wait it out | Damage, pressure | Protect itself: no shields, no slowing |
| **Ice** | Precision | **Chilled:** pips refill at half speed (Nov 29; was a smaller parry window) | Locks, punishing | Big damage on its own |
| **Water** | Flow | **Soaked:** the next mark they'd leave washes away (once; Nov 29), so their next setup fails | Sustain, changing marks | Burst damage |
| **Lightning** | Tempo | **Static:** in each pulse, no throws, counters or parries | Speed, breaking rhythm | Damage over time, staying power |
| **Earth** | Weight | **Rooted (new):** their spells are easier to parry; see below | Huge hits, defense | Speed: the slowest spells |

**Rooted, exactly (revised Nov 29):** while it lasts, the foe's parry window against every spell they throw is
doubled (75 to 150 ms). Replaced the element lock, which was too narrow next to Burning, Soaked and Static
(those touch everything the target does). Chilled changed the same day for the same reason: pips refill at half
speed, which bites mostly on signatures (they cost 2 pips).

Earth now has a mark, so it's no longer the hub. Each mark removes a *different* escape. The counterspell
itself is never removed by a mark; it stays the universal answer.

## 4. Base reactions (decided Nov 29; one result per pair, either order)

> **Superseded Nov 30:** the current reactions, their effects and the flow rule are in `plans/combos.md`.

| Pair | Reaction | Role |
|---|---|---|
| Fire + Earth | Magma | Ender: lingering burn. Beats turtles; Heal can cleanse it |
| Fire + Ice | Thermal | Ender: instant burst that can't be parried. Beats parry-heavy players |
| Ice + Earth | Shatter | Ender: big crit that breaks Aegis and Blessed. Beats the guardian |
| Fire + Lightning | Plasma | Disrupting ender: knocks their charge off, empties one element's pips |
| Water + Lightning | Storm | Extender: a long static rhythm |
| Ice + Water | Freeze | Extender: a short full lock |
| Water + Earth | Mudslide | Extender: their next spell flies slowly (easy to counter or parry) |
| Ice + Lightning | Hailstorm | Extender: no parry, and throws fizzle in pulses (a lockdown) |

Fire + Water (douse) and Earth + Lightning (ground) don't react: the new mark replaces the old.

| Mark | Detonators (each one's counter) |
|---|---|
| Burning | Earth: Magma (Ice), Ice: Thermal (Fire), Lightning: Plasma (Earth) |
| Chilled | Fire: Thermal (Water), Earth: Shatter (Ice), Water: Freeze (Lightning), Lightning: Hailstorm (Earth) |
| Soaked | Ice: Freeze (Fire), Earth: Mudslide (Ice), Lightning: Storm (Earth) |
| Static | Fire: Plasma (Water), Water: Storm (Lightning), Ice: Hailstorm (Fire) |
| Rooted | Fire: Magma (Water), Ice: Shatter (Fire), Water: Mudslide (Lightning) |

- Fire's mark cashes out (all enders); Water's keeps a chain going (all extenders).
- Every mark has at least three detonators with different counters, so the defender guesses.
- Detonating Rooted frees them; keeping it keeps the read. A real choice.
- Longest chain with one extender: light, heavy (extender), light, heavy (ender).
- Each reaction needs its own visual on the card.

## 5. Each element's kit

The light and heavy drawings stay shared (line, H); the signature stays unique.

| Element | Light (line) | Heavy (H) | Signature |
|---|---|---|---|
| Fire | Burning | Hit + Burning | **Meteor:** big hit; on a Burning target it grows the burn (extend) |
| Ice | Chilled | Hit + Chilled | **Frozen Prison:** short silence + Chilled (extender) |
| Water | Soaked | Hit + small heal | **Tidal Wave:** hit + heal; turns their mark into Soaked (convert) |
| Lightning | Static, fastest flight | Longer Static | **Thunderbolt:** sets off the reaction and the mark stays (Nov 30; was: keeps the mark from fading) |
| Earth | Rooted | Big hit + Rooted | **Earthquake:** huge hit, knocks their charge off |

**Defense with your own spells:** each mark answers a way of playing. They feint a lot: Rooted. They parry
everything: Chilled. They're about to throw something big: Static. They're setting up combos: Soaked. They
turtle: Burning. The punisher's best
play uses decided rules: Root them so you know their element, counter for sure (silence plus your mark), then
detonate with a heavy.

**Interrupting is an effect, not a move (Nov 29).** The sign-and-push interrupt is removed: a fast lookup
that cancels seconds of drawing, with almost no effort, felt bad to receive. Stopping a cast now always costs
a drawing: the counterspell, Frozen Prison's silence, Earthquake's and Plasma's knock-off, Freeze's lock.

**Dropped (Nov 29):** wards (a trap you can avoid triggering becomes a wasted cast; hiding it fights the
visible letter; maybe a future content school) and counter-hits (any spell breaking a drawing would have
made cheap stops even easier).

## 6. Angelic and Unholy

**Angelic: the guardian (anti-combo, clutch saves; decided Nov 29). Uses pips.**
- **Heal (star):** heals and cleanses your mark. It's your escape from a setup.
- **Regenerate (hourglass):** the big slow heal.
- **Aegis:** armor, and **Blessed** on you: the next reaction set off on you fizzles. The clutch answer to a
  combo, and a real team play in 2v2.
- **Mirror stays off:** a free reflect would take the skill out of parry.
- Can't: deal damage worth speaking of.

**Unholy: forbidden pacts (risk and dread; kit decided Nov 29).** (Nov 30: Unholy now costs **1 pip** each, like Angelic; HP costs were one more thing to track.) Unholy spells cost **your HP instead of pips**,
like a warlock's Life Tap. Name and U sign stay. Always available, but
dangerous when you're low.
- **Doom (scythe):** marks them **Doomed:** they must land a cast in time or take damage, and they can't heal
  while Doomed. It forces them to act, which feeds your counters.
- **Shroud (veil):** hides your charge and drawing (like Valorant's smokes: deny information).
- **Execute (blade):** the wildcard detonator. It consumes **any** mark for a big hit. Countered, it backfires
  (as today).
- Can't: protect itself.

**Mark duration rule (decided Nov 29):** every mark, Doomed included, lasts long enough for the slowest
follow-up (a signature or Execute) started when the mark lands, plus a short margin. Rough check with today's
times: Execute is about 3.3 s from deciding. The timing check in section 10 picked 4 s marks (5 s made every
follow-up always fit); starting Execute while your marking spell flies, or after a lock, makes it easy. Heal (about 2.2 s) races a fast heavy detonator and
comfortably beats a signature one. Doom's timer (2.5 s today) grows to match. The sim measures what share of
Executes and cleanses land in time.

**Curses get their own slot (decided Nov 29):** at most one elemental mark plus Doomed, so Doom never wipes
your own setup. Two icons at most on a card.

**Old Angelic and Unholy combos dropped (decided Nov 29):** Twilight, Sunfire and Grave go. Grave's
no-healing lives on in Doomed; their drawings (yin-yang, sun, tomb) join the pool for future spells.

## 7. Drawings

- **Kept:** line, H, circle (counter), the 5 signatures, star, hourglass, aegis, mirror, scythe, veil, blade.
- **A ready-made pool for future spells:** the 9 retired combo drawings (volcano, cloud, iceberg, yin-yang,
  puff, thermometer, plasma, sun, tomb) are already trained. Simplified (fewer parts, no exact counts) they
  could become new spells cheaply. Check each one's drawing speed first: as combos they took several seconds.

## 8. Thought-sims: how humans would actually play

Six imagined matches, played the way real players would, looking for anything broken.

**Aggressor vs punisher.** (Run with wards, since dropped.) The lesson kept: a punisher needs a reliable
opener. Now that comes from a landed counter (silence plus mark) and Rooted making the counter a sure read.

**Light spammer** (rotating elements, no plan). Each light marks, and the next different light detonates, so
a mindless player gets reactions for free. Pips don't stop it: rotating five elements outlasts the refill.
- **Broken. Fix:** **lights mark an unmarked target; only heavies and up detonate.** Then the basic combo is
  light, then heavy, and spam just chips. Static also punishes throw spam.

**Aggressor vs aggressor.** Whoever lands the first mark chains into an extender, then an ender. It could
snowball into "first hit wins."
- **Fix:** borrowed from fighting games' combo scaling: **each reaction in an unbroken chain is weaker, and only
  one extender per chain.** Blessed and Heal are the escapes; parrying a detonator breaks the chain.

**Controller vs aggressor.** The controller cleanses each mark with Heal, but Heal costs an Angelic pip and the
aggressor rotates five elements. The controller can't cleanse everything, and the aggressor wins the race.
That's the intended direction (aggro beats control), but it may be lopsided.
- **Watch:** if the controller loses badly, give it more ways to make attacks fail (Mudslide, Blessed)
  rather than more healing.

**Punisher vs controller.** The controller never commits big. There's no big commitment to punish, and sustain
wins the long game. Intended.

**Turtle** (only counters and parries). Every defensive action costs a pip, so they run dry. Feints
bait the counters out. Burning grows if it lands. The turtle loses slowly,
as it should. Sudden death (in Future Plans) covers true stalemates.

**Also checked:**
- **Execute as a universal detonator** could be too easy. It costs HP and backfires when countered; watch it in
  the sim.
- **2v2 double-team chains:** chain scaling should count per *target*, whoever casts.

## 9. Expansion: how content keeps coming

| Update | What's new | Cost |
|---|---|---|
| Small | A new spell for an element: a new verb combination, often a reused retired drawing | A drawing, balance |
| Season | A new verb (for example "steal a mark") with spells that use it | Several drawings, balance |
| Big | A new school: a new ASL letter with its own mark and kit (about 8 of 26 letters used) | Letter recognition, drawings, balance |

Balance rule for all of it (already in Future Plans): stronger effects cost more drawing time or risk.

## 10. First numbers (proposal, Nov 29)

First guesses to start the sim from, not final. Anchors: today's numbers in `combat.ts`. Targets: a 1v1 at
350 HP lasts about 60-100 s; heavies feel worth their drawing; reactions are the biggest hits but cost two
casts.

**Timing check** (a quick Monte Carlo with human-like timings: sign ~0.45 s, line ~0.75 s, H ~1.4 s,
signature ~2.2 s, blade ~2.0 s, star ~1.7 s, noticing ~0.35 s; assumptions, not measurements):

| Mark length | Heavy detonator in time | Signature in time | Execute in time | Execute started early |
|---|---|---|---|---|
| 4 s | 100% | 77% | 91% | 99% |
| 5 s | 100% | 100% | 100% | 100% |

At 5 s every follow-up always fits, so there's no tension. **4 s** keeps the rule (the slowest follow-up fits
when started on landing) with a small margin. Heal cleansing before the detonator lands: about 58% against a
heavy detonator, 96% against a signature one (big reactions are risky, as intended). An aggressor looping
light then heavy kills in a median of about 61 s against a defender who stops a quarter of casts, and about
86 s against one who stops 40%: inside the target.

**Global**

| Rule | Value |
|---|---|
| HP | 350 (unchanged) |
| Mark length | 4 s, every mark and Doomed |
| Pips | 3 per element and parry; 1 refills every 3 s; not enough = the cast fails, nothing spent, 0.5 s can't act |
| Combo scaling | Second reaction in a chain at 60%; one extender per chain; a chain ends after 3 s without a reaction on that target |
| Flight | Light 0.32 s (Lightning light 0.25 s), heavy 0.70 s, signature 0.85 s |
| Counterspell | Silence until your next hit, at most 3 s, plus your mark |
| Parry | 100 ms window; reflects at 100%, then 50% |

**Elements** (a heavy on a reacting mark detonates instead of marking)

| | Light | Heavy | Signature |
|---|---|---|---|
| Fire | 6 + Burning (ticks 2, 3, 4, 5 per s) | 16 + Burning | Meteor 30; on Burning, the burn doubles and refreshes |
| Ice | 5 + Chilled (no parry) | 14 + Chilled | Frozen Prison 22 + 1 s silence + Chilled |
| Water | 5 + Soaked (no marks) | 14 + heal 6 + Soaked | Tidal Wave 24 + heal 24; turns their mark into Soaked |
| Lightning | 5 + Static (1 pulse) | 14 + Static (3 pulses) | Thunderbolt 26; reacts and the mark stays (full 4 s) |
| Earth | 8 + Rooted | 20 + Rooted | Earthquake 36 + knocks their charge off |

Static pulses: on 0.5 s, off 1 s.

**Reactions** (signature detonator = full, heavy detonator = 60%; added to the detonator's own hit)

| Reaction | Full | From a heavy |
|---|---|---|
| Magma | Burn 40 over 4 s (cleansable) | 24 |
| Thermal | 32 burst; the detonator can't be parried | 19 |
| Shatter | 40; breaks Aegis and Blessed first | 24 |
| Plasma | 18 + knocks charge off + empties their charged element | 11 |
| Storm | 8 + static rhythm (on 0.5, off 0.6) for 3 s | 2 s |
| Freeze | 8 + full lock 1.2 s | 0.8 s |
| Mudslide | 8 + their next spell within 3 s flies at half speed | 2 s |
| Hailstorm | 8 + no parry and static pulses for 2.5 s | 1.5 s |

**Angelic** (pips): Heal 30 + cleanse (on Doomed: cleanse only). Regenerate 60 over 3 s; a counter ends it.
Aegis 40 armor draining 4 a second, plus Blessed (fizzles the next reaction or Execute; up to 8 s).

**Unholy** (Nov 30: 1 pip each, Doomed 2 s; was HP: Doom 12, Shroud 8, Execute 15) Doom costs 12: Doomed for 4 s; no cast landed in time = 30
damage; no healing while Doomed. Shroud costs 8: hidden 5 s. Execute costs 15: 50 on a marked target
(consumes the mark), 15 unmarked; countered, you take half.

**Removed numbers:** wear stacks, the 70% and 100% thresholds, chill's damage bonus, interrupt lock and whiff,
all combo numbers.

## 10b. Timing links (decided Nov 29)

Reactions are the scripted payoff; **links** are the unscripted skill on top. Statuses open time windows, and a
spell that lands inside one can't be answered. Flight times are fixed and visible (light 0.32 s, Lightning light
0.25 s, heavy 0.7 s, signature 0.85 s), so the skill is releasing early enough to land in the window: like a
link in a fighting game, timed to 25 ms server ticks.

| Window | Length | What they can't do |
|---|---|---|
| Static pulse (Static mark, Storm, Hailstorm) | 0.5 s on, 1 s off (Storm 0.5/0.6) | Throw, counter or parry. Signing and drawing still work |
| Freeze | 0.8-1.2 s | Anything |
| Hailstorm | 1.7-2.5 s | Parry (plus its static) |
| Mudslide | Their next spell | Their spell flies at half speed: the defender's window |

- **Not taught or labeled** (user, Nov 29): no "Linked!" callout and no tutorial card. The game only says what each
  status does; players find the links themselves, like fighting-game combos. Map: `plans/combos.md`.
- **No anti-loop rule for now** (user, Nov 29): getting hit by effects is a pattern to read and answer (counter
  the Lightning charge, parry the light that brings Static, Heal to cleanse). Watch silence chains in playtests.
- Setting off a reaction uses the mark up, so detonating Static ends its pulses: land the detonator inside a
  pulse, and the window closes after the cash-out.
- Example route: Lightning light (Static) -> a light in the gap for chip -> Ice heavy timed to land as the next
  pulse lights (unparryable, Hailstorm: no parry for 2.5 s) -> signature into the no-parry window.

## 11. Sim plan

1. **Rules in `combat.ts`** (done; the first rules were removed on the `rules-v2` branch).
2. **Bots by style** (to redesign): an aggressor (light-heavy loops, extenders), a punisher (counter-first),
   a controller (Soak, Heal, Mudslide, Aegis).
3. **A style sim** (`scripts/style-sim.ts`): each style against each, many games, and these targets:

| Metric | Target |
|---|---|
| Any style against another | No worse than 35% |
| 1v1 match length | Median 60-100 s |
| Reactions per match | About 6-15 |
| Execute landing in time when tried | 60-80% |
| Heal cleansing against a heavy detonator | 40-60% |
| Casts failed for want of pips | Under 10% |
| Any one spell's share of damage | Under 25% |
| Chains that reach an ender | 30-60% |

4. **Then people:** bots aren't humans and the timings above are guesses. Log decision time (a spell landing
   to the next sign) when testers play, and log each change in `plans/balance.md`.

## 12. Decisions

**Decided Nov 29**
- No recovery after throws (the drawing is the commitment).
- Lights only mark an unmarked target; only heavies and up detonate.
- Combo scaling: each reaction in an unbroken chain is weaker, one extender per chain, counted per target.
- Earth gets Rooted (their spells are easier to parry, section 3; was an element lock).
- Unholy is forbidden pacts: costs 1 pip each (Nov 30; was HP).
- No wards and no counter-hits.
- The sign-and-push interrupt is removed; interrupting lives on as spell effects that cost a drawing.
- Soaked: the next mark they'd leave washes away (once). Changed from "no marks while it lasts", which allowed a permanent lock.
- Chilled: pips refill at half speed (was no parry, then a halved window).
- Signatures cost 2 pips; lights, heavies and counters 1.
- Reaction table: eight reactions including Hailstorm (section 4).
- After the style sim: Heal 25, Regenerate 42 over 3 s, Aegis 35; parry window 75 ms (Chilled 50 ms); sudden death
  at 2 minutes (no healing, damage x1.5). Results: `plans/v2-strategy-sim.md` section 9.
- Angelic kit (Heal, Regenerate, Aegis with Blessed); Mirror stays off.
- Curses (Doomed) get their own slot beside one elemental mark.
- Unholy kit (Doom with Doomed, Shroud, Execute as damage-only wildcard detonator).
- Mark duration rule: long enough for the slowest follow-up started on landing, plus a margin.
- Twilight, Sunfire and Grave dropped; their drawings go to the pool.

**Open**
- First numbers (section 10) are a proposal until the sim checks them.

## Sources

- Frame data: [Hotspawn, Tekken 8](https://www.hotspawn.com/guide/tekken-8-beginner-series-understanding-frame-data), [Dashfight](https://dashfight.com/news/fighting-games-essentials-frame-data-3156)
- Archetypes: [PlayStation Competition Center](https://compete.playstation.com/en-us/article/what-is-a-rushdown-ungabBunga-character-fighting-game-archetypes-fgc-explained), [thegame.ph](https://thegame.ph/sports/e-sports/the-3-basic-archetypes-of-fighting-game-characters/)
- Smash defense: [SmashWiki, Shield](https://www.ssbwiki.com/shield)
- RTS triangle: [Keith Burgun](https://keithburgun.net/designing-strategy-rushdown-economy-and-defense/), [Medium, RTS strategy](https://medium.com/how-to-be-good-at-real-time-strategy-games/how-to-be-good-at-real-time-strategy-games-pt-1-41012b02eb52)
- Hearthstone: [Screen Rant, archetypes](https://screenrant.com/hearthstone-deck-archetypes-explained/), [arXiv, archetype choice](https://arxiv.org/pdf/2008.07663), [Hearthstone wiki, Secrets](https://hearthstone.wiki.gg/wiki/Secrets)
- Color pie: [Mark Rosewater, The Value Pie](https://magic.wizards.com/en/news/making-magic/value-pie-2003-08-18-0)
- Valorant roles: [Red Bull](https://www.redbull.com/ca-en/what-valorant-role-to-play)
- Overwatch triangle: [ProSettings](https://prosettings.net/blog/overwatch-team-comps-explained/)
