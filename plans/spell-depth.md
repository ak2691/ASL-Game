# Spell and mechanic depth (Dec 1, 2026), not built

Design pass only. Nothing here is decided for building until marked **Decided**.

## How you win
Net damage per trade = (my damage landed − their healing) − (their damage landed − my healing).
Every spell pulls one or more levers: **deal**, **deny** (stop their damage or actions), **sustain**,
**anti-sustain**. Plus **tempo** (how fast) and **commitment** (how locked in once started).

A good spell: wins some trades clearly, loses some clearly, and changes the next trade.

## Rules (Decided)
- **Timing comes from the game, not bonuses.** Mechanics create different speeds and vulnerable moments
  (like the super's desync); players read the opponent's rhythm. No stat for hitting a window.
- **Every stop creates an opening.** Parry reflects, counterspell stuns. A pure delete is downtime.

## Mechanics
Kept as is: draw, throw, super (charge), parry (already costs your cast; a miss staggers 1 s).

Rejected:
- **Feint:** parry reacts to the projectile, not the caster's hand, so there's nothing to bluff.
- **Perfect charge:** a fixed timer is muscle memory, not a read.
- **Follow-up window, punish-window bonuses:** bonuses for timing.
- **Clash:** a pure delete, easier than parry, creates nothing.

## Spell audit (main, Dec 1)
- **Create nothing (just a number):** Earth, Meteor, Magma, Tidal Wave, Sunfire, Regen.
- **Stop without opening:** Aegis (armor soaks, nothing follows).
- **Three of the same:** burn damage (Fire, Meteor, Magma), static (Lightning, Thunderbolt, Storm),
  chill (Ice, Frozen Prison, Thermal Shock).
- **Anti-sustain is thin:** only Grave, plus counterspell on heals.
- **Best by the timing rule:** Lightning static, Glacier, Doom, the super. They change *when* things happen.
- Order to work through: Earth, then Aegis, then the "create nothing" list.

## Earth (Decided Dec 1; replaced by Grounded Dec 3, built)
**Rocked.** An Earth hit leaves them Rocked: everything that leaves their hand (throws and their reflected
parries) flies slower and has a wider parry window for you. Drawing speed is never touched.
- Deny lever that creates openings: their spells are easier to parry back or counterspell.
- Their choice: throw into an easy parry, or wait it out (tempo loss).
- Same rule as the super (slower flight + wider window): no new timing system, nothing extra for the server.
  Slower flight, not a delay before launch: the opponent sees it, no hidden timer.
- **Parry window (Dec 2): Rocked 200 ms; a Rocked super scales the same way, 200 → 300 ms at full** (Rocked adds 100 ms on top of the normal 100 → 200).
- Starting numbers to test: flight x1.5 (window above replaces the old 175 ms); light 1.5 s, heavy 3 s, Earthquake 4 s.
  A Rocked super still caps at the super's slowest flight.
- **Earthquake** keeps its knock-off (at 100% Earth power) on top of the longest Rocked.
- Earth parries normally (Weight, the no-reflect idea, dropped).
- Watch: overlap with static and silence. Rocked never stops throws, only makes them readable; shorten if it
  feels the same.
- Still to check at build time: Earth damage (may drop a little now that it has an effect), balance log.

Rejected for Earth: Weight (only mattered on a parry), Off balance (can't parry: rarely noticeable since
parries often miss anyway), Impact (overlaps static and Earthquake), Shaken (feels like a recognizer bug).

**Grounded (Dec 3, replaces Rocked; built).** Rocked only hurt players who parry badly, and slower spells
still deal the same damage. Now every Earth hit stops their power recovery (all elements and parry): light 1.5 s,
heavy 3 s, Earthquake 4 s, time scaled by power. A new hit only takes over if its time is longer than what's left.
Full Heal cleanses it; counts as a curse for Execute. Earth damage 10/24 -> 9/21, Earthquake 38 unchanged.
Meta: weak early or vs a full-power opponent; strong mid-fight. Plasma -> Earth heavy freezes them at ~50% (no
counters, static, knockdown or Fire counter on Glacier): Plasma -> Earth -> Glacier is the line to watch.
Answers: parry Earth (a reflected Earth hit Grounds its caster), an Ice counterspell on their Earth charge, Heal.

## Aegis (Decided Dec 2, built Dec 3)
Was: 45 armor, drains 4/s. A pre-heal that stops and creates nothing.
**Now: a stored reflect.**
- Starts empty and soaks direct hits up to 45 (scaled by its power). Once full, hits pass through.
- Fixed duration (start at 6 s, no drain). If it runs out unreleased, the stored damage is lost.
- **Release:** a push with nothing readied. The burst flies like a spell, so it can be parried.
  Returns 80% of what it soaked (fixed; capacity already scales). Flies like a heavy (150 ms window).
- **Shatter:** an Unholy counterspell breaks it and the stored damage hits the holder (the damage they
  would have taken anyway, so it's not extra damage). Normal counterspell rules otherwise.
- No extra effect: soak, timed release and shatter are enough.
- **Grave (Dec 2):** an Aegis under Grave stores nothing (hits go straight through). Casting it still works.
- Reads: they feed it or hold off; they draw the shatter as it fills; you release early, or bait the
  counterspell drawing and release into it.
- Watch: a full swing is up to ~90 net (45 avoided + 45 back) for one cast, vs ~50 for a signature. It costs
  a slow drawing, a feeder, and the shatter risk. Lower the return % if it dominates.

Rejected for Aegis: Guard (wider parry window, overlaps Rocked), Thorns (just a number),
burst = armor left (same net as armor, no reason to hold).

## Plain spells (Decided Dec 2)
Plain tools are fine: simple, reliable spells for new players and a baseline for the tricky ones.
- **Leave as is:** Magma, Sunfire, Regen, Meteor. Meteor idea (burn hurts more while drawing) dropped: it was
  mostly just more damage.
- **Regen stays the biggest heal over time:** 60 over 2.5 s vs Sunfire's 55 over 6 s. Close; keep Regen ahead
  if either changes.

## Tidal Wave (Decided Dec 2, built Dec 3)
Hit + heal 28, plus **washes away their buffs**: Blessed, Regen, Twilight's guard. Gives Water an
anti-sustain role (thin before). **Doesn't touch Aegis**: only an Unholy counterspell shatters that.
The wash is on/off, so it needs 70% power (Dec 3); the hit and heal scale.

## Same-effect families (checked Dec 2)
Burn (Fire, Meteor, Magma, plus Thermal, Plasma, Sunfire), static (Lightning, Thunderbolt, Storm), chill (Ice,
Frozen Prison, Thermal). Mostly fine: light → signature → combo growing within an element is expected.
Storm (zaps throws), Frozen Prison (stun) and Thermal (two families) each add something of their own.
Only flag: Fire is all plain now (burn = damage over time). Burn still feeds Execute and is cleared by a
full Heal, so leave it; revisit if Fire feels flat in play.

## Online parry lag (found Dec 2, built Dec 2)
The server judges a parry by its own clock when the message arrives (`{ t: 'parry' }`, no timestamp;
server/index.ts `case 'parry'`, combat.ts `parry()`). No lag compensation, and ping counts twice: the spell
shows landing one-way lag late, and the push arrives one-way lag late. The window on screen shifts earlier by
the full round trip (100 ms ping: a push 80 ms before the visible impact lands after impact on the server).
Unfair across pings. Fix options:
- **CS-style:** the browser sends when it pushed; the server checks the spell at that time, trusting it only up
  to a cap (measured ping + margin), like the super's capped hold.
- **Simpler:** sync the client to server time so spells show landing when they really land. Removes one lag.

## Supers (checked Dec 2)
Keep the smooth hold scale: varied speeds are a visual skill, and the parry window is always the last
100-200 ms before impact. Two-stage idea dropped. Comment at combat.ts:153 says k = 1/3 at the minimum hold;
the code gives 1/4.

## Mechanics in reserve
Two-hand pull (opposite of parry): free gesture, no use yet. Its natural meaning (catch) is now Aegis's job.
Revisit after playtesting the spell changes.

## Session status (Dec 2)
Spell changes done for this pass. To build when asked: Earth Rocked, Aegis stored reflect, Tidal Wave wash.

## Online: server-confirmed actions (Dec 2, built Dec 2)
Throw, parry and super pull show only once the server confirms them (to both players at once), not
predicted on your screen first. Drawing stays local. Cost: each action shows one round trip after your hand.
Today the browser shows some actions early and the server corrects them (server/index.ts "corrects the
player's own early display").
- **Super:** the ring fills from the server's "pull started" reply. The server always counts at least what the
  ring showed, so drop the slack (PULL_SLACK_MS 150) and the browser's `held` claim. Nothing to cheat.
  (Today: a cheat gets 150 ms free hold.)
- **Parry is not fixed by this alone:** the spell still shows one-way lag late and the push arrives one-way
  lag late (see Online parry lag). It still needs the capped-timestamp check, or a ping-sized wider window.
- **Pick (Dec 2): server decides, judged at the moment you acted.** The push carries its time; the server
  checks the spell at that moment, trusting it only within a cap (start ~150 ms; past it, server time).
  Outcomes show once, after the server answers, and never roll back. Only cosmetic feedback is instant (your
  push animation), never the result. No rollback netcode: it suits frame-exact fighting games, and here it
  would mean visibly reversing hits.

### Built (Dec 2)
- **Parry:** the server pings each fighting player every 1 s and keeps a smoothed round trip; the fight judges a
  parry at arrival minus that (capped at 150 ms, `LAG_CAP_MS`). Parryable spells aimed at that player land that
  much later on the server so the rewound parry can still catch them; the flight on screen is unchanged. Damage
  from an unparried hit shows about one round trip after the impact animation. Offline: no change.
  Tested in a script: the same push (timed against the impact you see) gives the same result at 0, 100, 150 ms.
- **Super:** the server sends `pulled` back; your ring fills from then. Push carries no hold; the server times
  it from the pull's arrival. Slack removed.
- Throws and parry results were already shown only from the server; the palm flash stays instant (cosmetic).
- Not tested in a real two-player online match yet.
- Spell changes (Rocked, Aegis, Tidal Wave) not built: on hold while you tinker.

## Lob, counterspell cost, power floor (Decided Dec 3, built Dec 3)
- **Lob (replaces Super):** a timing tool, not a power move. Pull back and hold 0.5-2 s (under 0.5 s: a plain
  throw). Flight x (1 + hold in s): 1.5x at 0.5 s, 2x at 1 s, 3x at 2 s (heavy 2.1 s, signature 2.55 s, combo
  2.7 s at full). Parry window: base +50 ms at 0.5 s up to +200 ms at 2 s (heavy 350, signature 400, combo 300).
  No damage boost; −30% power like a normal throw. Same spells as supers today (not lights, counters, Angelic,
  Shroud, Twilight, Glacier). A reflected Lob comes back at normal speed and window. Why: the only way to land
  two hits at once and to pile pressure on; the cost is the 2 s hold and an easier (not free) parry.
- **Readied spell fade:** 3 s -> 5 s (room for a full Lob hold).
- **Counterspell cost (built Dec 3):** casting one costs 15% of its element's power (a combo counterspell: 15% from both). Was 30% (since Nov 26).
- **Counterspell drain:** a landed counter takes 30% from the element they were charging (a combo:
  both). A miss drains nothing. Why: you hit their element, so it loses power; makes reading them pay off past the stun.
- **Power floor:** 30% -> 25%.

## More tweaks (Dec 2, not built)
- **Twilight (built Dec 3):** 8 s → 6 s.
- **Steam (built Dec 3):** their attacks miss until the misses add up to 30 damage, or 6 s pass (was 2 attacks). Two lights no
  longer clear it. Watch: close to Aegis (both soak an amount), but Steam works on their throws, Aegis on yours.
- **Sunfire:** still just damage and healing. Fine as a plain spell for now; revisit if it feels flat.

## Future ideas (no numbers)
- **Hail (Lightning + Ice combo):** shards drop after ~2 s and can be parried.
