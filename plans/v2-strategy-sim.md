# Rules v2: strategy and fun simulation (Nov 29 2026)

A thought-simulation of how people would actually play rules v2 (`plans/spell-redesign.md`), before any bot
work. Timing claims come from a quick Monte Carlo with guessed human timings (sign ~0.45 s, line ~0.75 s,
H ~1.4 s, signature ~2.2 s, circle ~0.9 s, noticing ~0.35 s). Guesses, not measurements.

## 1. Who can answer what (this shapes everything)

| Incoming | Counter it by reacting | Parry it | Other answers |
|---|---|---|---|
| Light | 0% (too fast) | Only by predicting (0.32 s flight) | A readied counter held in advance catches it ~73% |
| Heavy | ~12% | Yes: 0.7 s flight, readable | Heal race ~58%, Blessed |
| Signature | ~68% | Yes, easily | Heal ~96% |
| Execute | ~55% (Angelic counter) | Yes | Blessed |

So each defense has its own job: **parry answers heavies, counters answer signatures, and lights can't be
stopped once thrown.** Clean, and it reads well. One more finding: a **readied counter you hold** works like a
stance. The opponent can see it (your charge and drawing are visible), so it denies them an element for up
to 3 s. That's the punisher's main tool, and it already exists.

## 2. Each mark in play

| Mark | Main use | Defender's honest reaction | How to beat it |
|---|---|---|---|
| **Burning** (Fire) | Pressure: ticks grow, so they must act | "I can't sit still": cleanse or trade | Heal; or ignore it and trade, since its follow-ups are all enders you can parry |
| **Chilled** (Ice) | No parry, then any heavy lands | "I have no answer to the next heavy" | Only Heal (~58%) or Blessed cast beforehand. **Problem, see section 5** |
| **Soaked** (Water) | They can't start combos | "I can hit but can't set anything up" | Cleanse; parry the Soaking light (it reflects and Soaks *them*). **Problem: can be kept up forever** |
| **Static** (Lightning) | Their throws fizzle in pulses; your heavy lands while they wait | "I have to time my throws to the gaps" | Watch the sparks' rhythm and throw in the gaps: a real, visible timing skill |
| **Rooted** (Earth) | You know their element, so you hold the right counter | "I'm stuck; throw my locked element now" | Throw a quick light of the locked element to break free (cheap, so it's short in practice) |

## 3. Routes people will find

| Route | Casts | What it does | Answer |
|---|---|---|---|
| **The bread and butter:** any light, then a reacting heavy | 2 | Reaction at 60% | Parry the heavy (the reflected heavy marks *the attacker*: a big swing) |
| **Ice opener:** Ice light, then Earth, Fire, Water or Lightning heavy | 2 | No parry possible, and Chilled reacts with **four** elements | Only Heal or Blessed. **Too strong** |
| **Lock then cash out:** a mark, an extender (Freeze, Storm, Hailstorm), a new mark, a signature ender | 4 | The biggest chain (~65 damage, ~19% of HP) | Parry or counter the signature during the window; Blessed |
| **Punisher's opener:** Root them, hold the counter that beats their locked element, it lands (silence plus your mark), heavy detonator | 3 | A near-sure reaction, earned by a read | Throw the locked element fast; parry the detonator (you can parry while silenced) |
| **Controller's lock:** a Water light every 4 s | 1 every 4 s | They can never start a combo | Parry the predictable light; cleanse. **Degenerate, see section 5** |
| **Bait Blessed:** a cheap heavy reaction into their Blessed, then the real one | 3 | Strips the guardian | Don't Bless early; Shatter breaks it anyway |
| **Doom into Execute** | 2 | No healing, then 50 | They lift Doom with any quick cast, so it needs a lock first (Freeze, a counter) |

## 4. Matches, played out

**Two equal aggressors.** Light marks fly freely; every heavy is a parry test. The fight becomes "who parries
better, and who sneaks the Ice opener." Lively, but **if the Ice opener stays as is, every match opens with
Ice**, and the game gets solved in days.

**Aggressor against punisher, equal.** The punisher holds a counter for the aggressor's favorite element and
parries heavies. The aggressor adapts: Lightning lights (fastest), rotating elements so a held counter misses,
Static to break the punisher's timing. Good back-and-forth, about 55/45 to the aggressor. **Healthy.**

**Aggressor against controller, equal.** If the controller can keep the aggressor Soaked forever, the aggressor
can never react and loses slowly: **a controller lock.** With a cooldown on re-applying a mark (fix 2), the
controller gets windows of safety, not a permanent lock, and the aggressor's speed wins more: about 60/40,
inside the target.

**Punisher against controller, equal.** Neither commits; the controller sustains. Slow, lowest excitement.
About 45/55. Watch that these games don't drag (sudden death in Future Plans covers stalemates).

**Better player against weaker.** The better player parries heavies (and the reflected heavy marks the weaker
one), reads the weaker one's favorite route and holds the right counter, baits Blessed, and keeps pips spread so
nothing goes empty. The weaker player repeats one route and gets read. **Skill shows clearly**, through parry
timing (motor) and reads (mental), which is what we wanted.

## 5. Problems found, and fixes

1. **Chilled is overloaded.** No parry, plus the most detonators (four), turns "Ice, then any heavy" into a
   near-unanswerable opener and a solved meta. **Fix (applied Nov 29):** Chilled **halves the parry window**
   instead of removing it. Skilled players can still parry, Ice keeps its identity, and Hailstorm (a reaction you earn) keeps full
   no-parry.
2. **Marks can be kept up forever.** One Water light every 4 s matches the refill exactly, so a controller can
   keep someone Soaked indefinitely. A cooldown before a mark returns was rejected (it feels unresponsive when a
   hit doesn't apply its effect). **Fix (applied Nov 29):** Soaked now **washes away only the next mark** they'd
   leave. Keeping someone locked costs a Water pip for every setup they try, which the refill can't keep up with.
3. **Shatter becomes mandatory against Angelic.** Aegis plus Blessed every ~10 s blocks most reactions, and only
   Ice + Earth breaks it. Not broken (baiting Blessed is a fun read), but it pulls Ice and Earth to the center.
   **Watch** in the sim; if needed, shorten Blessed.
4. **Lights can't be stopped once thrown.** Fine, because a light only chips and marks; the real decision is
   the detonator, and that's answerable. Keep.
5. **Counter silence plus a reaction** could feel like losing control for 3 s. Already softened: the silence
   ends on their next hit, and you can still parry while silenced. Keep.

## 6. Fun check

| Signal | Verdict |
|---|---|
| **Feeling in control** | Good once fix 1 is in: every threat has at least one answer you can see coming (parry, counter, cleanse, Blessed, timing Static). Without it, Chilled into a heavy is the one moment that feels hopeless |
| **Satisfying moments** | Parrying a heavy so it marks *them*; a held counter snapping a sneaky cast; Shatter breaking Blessed; a 4-cast chain. Several kinds of payoff for different players |
| **Reads, not math** | The mark plus glowing letters show the options; the choices are about the person, not numbers. Pips are counted, not calculated |
| **Repetition** | Risky only if one route dominates (the Ice opener, the Soak lock). Fixes 1 and 2 keep several openers viable |
| **Physical fatigue** | Unchanged; marks don't add drawing. Shorter, decisive exchanges might shorten matches slightly (good) |

## 7. Replayability: will it last 2 to 4 weeks?

What there is to learn, roughly in the order a player discovers it:

1. **Days 1 to 3:** the drawings, the five marks, light then heavy.
2. **Week 1:** the eight reactions, parrying heavies, countering signatures.
3. **Week 2:** routes (extender, then a signature ender), holding counters to deny an element, timing Static gaps.
4. **Weeks 3 and 4:** reading a specific opponent (their favorite route, their Blessed timing), baiting, managing
   pips across a whole match, and switching style mid-match against their weakness.

That's a believable 2 to 4 weeks of learning before the system feels known, and against people it keeps going,
because the opponent is the variable. After that, freshness comes from content (new spells using the verbs).
**The biggest threat to that lifespan is a solved opener**, so fixes 1 and 2 matter more than any number.
Angelic and Unholy may be underused (slow drawings, little damage); the sim should check how often they're
worth casting.

## 8. Recommended before bots

- Fixes 1 and 2 applied Nov 29 (Chilled halves the parry window; Soaked washes away one mark).
- Then the style sim (section 11 of `plans/spell-redesign.md`) to check the matchup guesses above.

## 9. Style sim results (Nov 29)

`apps/web/scripts/style-sim.ts`: scripted, human-like players of each style (guessed timings, parry timing
noise, thinking pauses) fight on the real v2 engine. Scripts, not people: they show directions, not truths.
Numbers can be overridden from the command line (e.g. `heal=25 parryWindow=70`).

**With the first numbers** (40 games a row): the controller won almost everything (aggressor 3%, punisher 0%,
13 draws in 40). Two causes:
- **Healing outpaced damage.** One Angelic pip bought 60 HP of Regenerate, and pips come back every 4 s.
- **Parry was too strong.** 28-39 successful parries a match in the passive matchups; each blocks a heavy and
  sends it back at full power, so attacking with heavies didn't pay.

**Tested:** halving reflect power (made it worse), a 70 ms parry window (helped most), sudden death (no healing
and 1.5x damage after a set time; ends stalls but overshoots without stronger heals).

**Best setting found** (50 games a row): Heal 25, Regenerate 42 (7 x 6), Aegis 35, parry window 70 ms, sudden
death at 120 s.

| Matchup (equal skill unless noted) | Style A wins | Median length |
|---|---|---|
| Aggressor vs punisher | 50% | 78 s |
| Aggressor vs controller | 60% | 136 s |
| Punisher vs controller | 56% | 153 s |
| Aggressor mirror | 44% | 64 s |
| Better aggressor vs worse aggressor | 98% | 55 s |
| Better punisher vs worse aggressor | 96% | 69 s |

Every equal matchup lands inside 35-65 with no draws; about 8-10 reactions a match (target 6-15); skill shows
strongly. Controller matches run long (sudden death ends them). Not adopted yet: the parry window and sudden
death are feel changes for the user to decide.

**Rerun at 150 games a row** (50-game results were noisy: the aggressor mirror came out 36%). The parry window
moves to **75 ms** (three server ticks of 25 ms), and Chilled to **50 ms** (two ticks; half of 75 isn't a whole
tick). Same heals and sudden death as above.

| Matchup | 70 ms window | 75 ms, Chilled 50 ms |
|---|---|---|
| Aggressor vs punisher | 49% | 50% |
| Aggressor vs controller | 67% | **54%** |
| Punisher vs controller | 57% | 51% |
| Aggressor mirror | 56% | 49% |
| Better vs worse aggressor | 98% | 96% |

75 ms with Chilled at 50 ms is the most even setting found. **Adopted as the v2 defaults Nov 29**, with the heal
changes and sudden death at 2 minutes.

**Caveat on parry:** the sim's players time every parry as if focused on it (they only choose not to try
sometimes). Real players are busy drawing and reading, so their timing will be looser and they'll parry less
than this. That likely makes passive styles a bit weaker in real play than here; check with testers.

**Rerun after widening the marks** (150 games a row): Chilled slows pip refill, Rooted doubles the foe's parry window
against them, signatures cost 2 pips. Aggressor vs punisher 47%, aggressor vs controller 53%, punisher vs controller
61% (up from 51; the scripted punisher no longer uses Rooted, so this may be noise or a script change), mirror 47%,
better vs worse 99%. Still inside 35-65. Empty casts 0-1%: pips rarely run out, as expected.
