// Combat rules shared by practice mode (in the browser) and online matches (on the server).
// No DOM, no timers: the caller passes `now` (ms). Design: Overview.md; numbers below.
import { COMBO, COMBOS_ON, COMBO_CHARGES, COMBO_MIX, COUNTER, ELEMENTS, FORMS, MIXABLE, PUNCHES, QUICK, beats, chargeInfo, comboOf, isMixCounter, isValidSpell, mixBeats, mixCounter, spellName } from './spells'

export { isValidSpell }

export const MAX_HP = 350
const TICK_MS = 500
// Stuns (counterspell, Frozen Prison) last their full time at most, and end early when the
// player who stunned you hits you: a stun guarantees one follow-up, not a free combo.
export const COUNTER_SILENCE_MS = 3000 // a landed counterspell: stunned until their next hit lands, at most this long
// Interrupts (Nov 25, removed Nov 30; the lock stays for old views): a landed one makes their spell fizzle and locks them out completely (no signing,
// drawing or throwing) for INTERRUPT_LOCK_MS. A missed one ("Whiffed") locks out its caster for WHIFF_MS:
// mashing interrupts loses, a sure read wins. (A missed counterspell has no extra lock: the drawing was the price.)
export const INTERRUPT_LOCK_MS = 750
export const WHIFF_MS = 1000
export const PRISON_SILENCE_MS = 1000 // Frozen Prison (works on any element, so shorter)
export const CHILL_MS = 4000 // an Ice light's chill (Thermal's too)
export const CHILL_HEAVY_MS = 5000 // Nov 25: an Ice heavy's and Frozen Prison's: room to land a heavy after it
export const PRISON_CHILL = 0.6 // Frozen Prison also chills: +60% on the next hit they take within CHILL_MS
// Angelic buffs, Unholy curses, combos. First guesses, to tune in playtests.
// Aegis (Dec 3: a stored reflect; was armor that drained). It starts empty and stores the direct-hit damage you
// take, up to AEGIS_HP (scaled by its power); once full, hits pass through. It lasts AEGIS_MS (fixed); unreleased,
// the stored damage is lost. A push with nothing readied releases it: a burst of AEGIS_RETURN of what it stored,
// flying like a heavy (parryable). An Unholy counterspell shatters it: the stored damage hits the holder. Under
// Grave it stores nothing. Can't be recast while one is up.
export const AEGIS_HP = 45
export const AEGIS_MS = 6000
export const AEGIS_RETURN = 0.8
export const AEGIS_BURST = 'burst' // the released burst's shape key
export const MIRROR_MS = 4000 // Mirror: the next direct-damage spell within this time flies back
export const DOOM_MS = 2500 // Doom: land a cast within this time...
export const DOOM_DMG = 30 // ...or take this
export const DOOM_LIFT = 0.7 // ...and the cast that lifts it must be at this power or more
export const SHROUD_MS = 6000 // Shroud: they can't see your charge or your drawing (Nov 24: was 5 s; now shrunk by low power)
export const SHROUD_MIN_MS = 3000 // a weak Shroud never drops below this
// Execute (Nov 24): no longer about HP (it took over every late game). Double damage on a cursed target:
// burning, chilled, static, Doomed, Exposed, fogged or no-heal when it lands. Low power still shrinks it.
export const EXECUTE = { base: 30, cursed: 60 }
// (a readied Execute hit by a counterspell backfires: the caster takes half of what it would do to them)
// Combos (plans/combos.md). First guesses, to tune in playtests.
// Nov 23 buff: a combo (C + 2 letters + a hard drawing) takes ~2-3x a heavy, so each should be worth ~2x one.
// Nov 24 buff (~+30%, plans/balance.md): a combo is a ~4 s cast, so it should out-damage a signature per second.
export const MAGMA: [number, number] = [45, 45] // hit, then burn over 5 s
export const STORM = { hit: 25, pulse: 10, zap: 15, count: 5 } // 0.35 s on / 0.6 s off; a throw in a pulse fizzles and takes `zap`
export const GLACIER_MS = 6000 // Advancing Glacier: creeps this long, then crushes...
export const GLACIER_DMG = 100 // ...for this. A Fire counterspell (plain, Nov 30) or a Fire + Ice combo counterspell stops it.
export const TWILIGHT_MS = 6000 // Dec 3: was 8 s (its % now scales with power, its time doesn't). you take 50% less, they take 100% more (stacks with chill)
export const TWILIGHT_GUARD = 0.5 // you take this much less
export const TWILIGHT_EXPOSE = 1 // they take this much more (Nov 23 buff: was 0.5)
// Steam (Dec 3): attacks they throw within STEAM_MS miss for sure until the misses add up to STEAM_SOAK damage
// (scaled by Steam's power; each miss counts what it would have hit for). Counted on the throw: spells already
// flying still land. Counterspells aren't attacks and get through. (Nov 24 to Dec 3: 2 attacks.)
export const STEAM_MS = 6000
export const STEAM_SOAK = 30
export const STEAM_HIT = 40
export const THERMAL = { hit: 38, burn: 22, chill: 0.75, chillMs: 6000 } // a hit, a burn and the strongest chill (Nov 26: was +50% for 4 s)
// Plasma (Nov 24): no stun. It knocks their charge off like Earthquake and drops every one of their
// elements to `cap` power at most (lower ones stay where they are).
export const PLASMA = { hit: 46, burn: 20, cap: 0.5, cutoff: 0.7 } // cap: what full power drops them to (weaker: less); cutoff: no knockdown below this
export const SUNFIRE: [number, number] = [20, 55] // hit, then a 6 s burn that heals you what it deals
export const GRAVE = { hit: 34, ms: 10000 } // no healing or armor from anything (Water's mend, regen, Aegis, Sunfire included); a Heal clears it but heals nothing
// Nov 30 (plans/sequences.md gaps): Water and Angelic get payoffs.
// Soaked: a Water hit leaves it; the next Lightning hit within SOAK.ms conducts for +bonus and uses it up.
export const SOAK = { ms: 4000, bonus: 0.5 }
// Blessed: a Heal leaves it on whoever it heals; their next direct hit within BLESS.ms does +bonus.
export const BLESS = { ms: 4000, bonus: 0.3 }
export const TIDAL_HEAL = 28 // Tidal Wave heals its caster this much
export const TIDAL_WASH_CUTOFF = 0.7 // ...and at this power washes away their buffs (Dec 3)
export const HEAL = 42 // Angelic star: right away, and cleanses (Nov 25: was 34)
export const REGEN = { amount: 12, ticks: 5 } // Angelic hourglass: every 0.5 s (Nov 25: was 9; the big slow heal, star is the cleanse)
// Casting rules. The browser only reports what it recognized (a held letter, a finished shape, a
// push); these decide what that does. Online, only the server runs them.
/** A fizzle (failed drawing, or a readied spell that faded) locks all throws this long; the charge stays. */
export const FIZZLE_LOCK_MS = 500
export const READY_LIFE_MS = 5000 // Dec 3: was 3 s (room for a full Lob hold) // a readied spell fades (and fizzles) if not thrown
// Simple anti-cheat: a drawing only counts if its stroke has been arriving for this long. Stops a
// lag switch from sending charge + drawing + push in one burst (a cast the opponent never saw).
const MIN_DRAW_MS = 100
// Parry (plans/parry.md, plans/balance.md): a two-hand push in the last part of a spell's flight (its parry
// window: bigger spells are easier to parry) sends it back: 100%, then 50% of its power (REFLECT_POWER);
// parrying it after that just ends it. A reflection flies 1.5x faster and has the light window.
// Too early, too late or with nothing coming: a stagger (no throws and no parries for PARRY_MISS_MS).
export const PARRY_WINDOW_MS = 100 // lights, and anything reflected
export const PARRY_WINDOWS = { light: 100, heavy: 150, signature: 200, combo: 100 } // Dec 3: bigger spells easier to parry again; combos stay 100 (hard to draw, a parried combo is devastating). Nov 25 to Dec 3: all 100
const REFLECT_SPEED = 1.5
export const PARRY_MISS_MS = 1000
// Online lag (Dec 2): a parry is judged at the moment the player pushed, not when it reached the server. The
// server measures each player's round trip and rewinds by it, up to LAG_CAP_MS (more lag than that plays on
// server time). Parryable spells aimed at that player land that much later on the server, so the rewound
// parry can still catch them; the flight on screen is unchanged. Offline the lag is 0.
export const LAG_CAP_MS = 150
const REFLECT_POWER = [1, 0.5] // Nov 25: was [0.5, 0.35]
/** Signature direct hits (land() uses these). */
export const SIG_HIT: Record<string, number> = { flame: 32, cage: 24, zigzag7: 28, battlements: 38, spiral: 25 }
/** Combo direct hits (land() uses the same constants); Twilight has none. */
const COMBO_HIT: Record<string, number> = { magma: MAGMA[0], storm: STORM.hit, glacier: GLACIER_DMG, steam: STEAM_HIT, thermal: THERMAL.hit, plasma: PLASMA.hit, sunfire: SUNFIRE[0], grave: GRAVE.hit }
export const PARRY_HINT_MS = 300 // a missed parry this close to a spell says Too early / Too late
export const PARRY_POWER = 'P' // the parry's own power key (alongside the elements')
// Power (Nov 24 balance pass, plans/balance.md): each throw of an element lowers its power. A weakened element's
// spells do less (damage, burns, heals): -POWER_STEP (30%) per throw, down to POWER_FLOOR. 30% recovers every
// POWER_DECAY_MS. Spamming one element sinks fast; rotating 3 elements stays at full power.
// A light takes 15%. A counterspell takes 15% (Dec 3: was 30%). A combo hits at the average of its two elements'
// power and takes 30% from each. (Internally power loss is counted in POWER_STEP units: 1 = 30%.)
export const POWER_STEP = 0.3
export const POWER_FLOOR = 0.25 // Dec 3: was 0.3 (Nov 24: 0.4)
export const POWER_DECAY_MS = 10000 // Nov 24: was 8000, before that 5000 (two elements alternated recovered fully; three in rotation still do)
const POWER_MAX_STEPS = (1 - POWER_FLOOR) / POWER_STEP // loss (in POWER_STEP units) that reaches the floor
// Low power also shrinks effects (Nov 24): chill %, stun and silence lengths (never below STUN_MIN_MS), timed
// effects (no-heal, Shroud), Doom and Storm damage, and the % of Twilight, Soaked and Blessed (Dec 3; their time is fixed). Lightning is the exception: below
// STATIC_CUTOFF power its hits still land but add no static. Earthquake's knockdown and Doom's timer don't change.
export const STATIC_CUTOFF = 0.7
export const COUNTER_CUTOFF = 0.7 // counterspells and interrupts need this power (before the cast) to work (Nov 26)
export const STUN_MIN_MS = 500
// Grounded (Dec 3, Earth; replaced the Rocked plan): every Earth hit stops the target's power recovery (all elements
// and parry) for a while. On/off, so its time scales with power. A new hit only takes over if its time is longer
// than what's left. A full Heal cleanses it; it counts as a curse for Execute.
export const GROUNDED_MS = { light: 1500, heavy: 3000, quake: 4000 }
// A landed counterspell (Dec 3) drains the element(s) they were charging by this many POWER_STEPs (1 = 30%).
export const COUNTER_DRAIN = 1

// Attack damage per element: [light, heavy]. Numbers are a first guess, to tune in playtests.
export const PUNCH: Record<string, [number, number]> = {
  E: [9, 21], // hardest direct hits + Grounded (Dec 3: was 10, 24)
  F: [7, 18], // + burn
  W: [6, 16], // + mend
  L: [5, 16], // + static
  I: [5, 12], // + chill
}
export const BURN: [number, number] = [4, 8] // Fire: extra damage over ~1.5 s
export const CHILL: [number, number] = [0.25, 0.5] // Ice (light, heavy): the next hit they take does this much more
export const STATIC_PULSES: [number, number] = [1, 3] // Lightning: pulses of 0.5 s, 1 s gaps

// Static pulse patterns: throws fizzle during "on".
const PUNCH_STATIC = { on: 500, off: 1000 }
const THUNDERBOLT_STATIC = { on: 500, off: 800, count: 3 } // tighter rhythm, more pulses

/** A team. In 1v1 each team has one fighter, whose id is the team's name. */
export type Side = 'player' | 'enemy'
export const other = (s: Side): Side => (s === 'player' ? 'enemy' : 'player')
/** A fighter. 1v1: 'player' and 'enemy'. Team modes add more (e.g. 'ally', 'enemy2'). */
export type Fid = string
export interface FighterSpec {
  id: Fid
  team: Side
  maxHp: number // Infinity = can't be hurt (training dummy)
}

/** A line for a fighter's cast log (what their casting did). */
export interface Note {
  id: number
  side: Fid
  name: string
  detail: string
  color: string
  ok: boolean
  t: number
  lob?: number // a spell that could be lobbed: how full the hold was (lobK; 0 = a plain throw)
}

export interface Float {
  id: number
  side: Fid
  text: string
  color: string
  t: number
}

/** How long a thrown spell flies before it lands (its effects apply on landing). */
export const FLY_MS = { light: 320, heavy: 700, signature: 850 }
const COMBO_FLY_MS = 900
// Lob (Dec 3, replaced Super; "charge" is the element you sign): pull the hand back with a heavy or bigger attack
// ready, hold, then push. A timing tool, not a power move: no extra damage and a normal power cost. It scales with
// the hold, from LOB_MIN_MS (k = 1/4) up to LOB_PULL_MS (k = 1, full): flight x (1 + hold in s), so up to LOB_FLY
// slower, and a parry window up to LOB_PARRY_MS wider (+50 ms at the shortest hold). Shorter holds: a plain throw.
// Getting hit while pulling changes nothing; a parried Lob comes back at normal speed and window.
export const LOB_PULL_MS = 2000
export const LOB_MIN_MS = 500
/** How much of a Lob a hold of `heldMs` gives: 0 (none), else LOB_MIN_MS / LOB_PULL_MS up to 1. */
export const lobK = (heldMs: number) => (heldMs < LOB_MIN_MS ? 0 : Math.min(1, heldMs / LOB_PULL_MS))
export const LOB_FLY = 3
export const LOB_PARRY_MS = 200 // the parry window's extra at a full hold (scales with k: +50 ms at k = 1/4)
/** Attacks only, heavy and up: no lights, counterspells, Angelic (heals, Regen, Aegis), Shroud, Twilight (no damage) or Glacier. */
export const canLob = (el: string, shape: string) =>
  !!shape && shape !== 'line' && shape !== QUICK && shape !== COUNTER && shape !== 'veil' && el !== 'glacier' && el !== 'A' && el !== 'twilight'
/** Counters are already hard to land, so they fly faster: the counterspell 2×, the quick interrupt 3×. */
const flyMs = (shape: string, tier: keyof typeof FLY_MS, el: string) => (shape === COUNTER ? 240 : shape === QUICK ? 160 : el in COMBO_CHARGES ? COMBO_FLY_MS : FLY_MS[tier])
/** How long a spell flies before it lands (Duo Tower: a pair times its landings, not its throws). */
export function flightOf(el: string, shape: string) {
  if (el === 'glacier') return GLACIER_MS
  const p = PUNCHES.indexOf(shape)
  const tier: keyof typeof FLY_MS = p === 0 || shape === QUICK ? 'light' : p === 1 || shape === COUNTER || el === 'A' || !shape ? 'heavy' : 'signature'
  return flyMs(shape, tier, el)
}
/** How long before impact a parry catches this spell. */
export const parryMs = (b: Pick<Bolt, 'tier' | 'el' | 'reflected'> & { lobK?: number }) => {
  if (b.reflected) return PARRY_WINDOW_MS
  const base = b.el in COMBO_CHARGES ? PARRY_WINDOWS.combo : PARRY_WINDOWS[b.tier]
  return b.lobK ? Math.round(base + LOB_PARRY_MS * b.lobK) : base
}

/** A thrown spell, for the cast animation (its name flies from the caster to the target). */
export interface Bolt {
  id: number
  from: Side // the caster's team (which half it flies from)
  by: Fid // who threw it
  to: Fid // who it's aimed at (the caster, for spells on yourself)
  name: string
  color: string
  kind: 'hit' | 'heal' | 'counter' | 'missed' | 'fizzle'
  el: string
  shape: string // what was drawn ('' for a static fizzle)
  tier: 'light' | 'heavy' | 'signature' // how big the impact looks
  fly: number // ms in the air
  landed?: boolean // set when it arrives (a counter's result is only known then)
  parryable?: boolean // a spell flying at someone that a parry can send back
  parried?: boolean // sent back (or ended) by a parry before it landed
  reflected?: boolean // this bolt is a parry's reflection (not a fresh throw)
  power?: number // share of its damage (1, or less once reflected or weakened)
  charged?: boolean // a Lob (pulled back before the throw): slower, wider parry window
  lobK?: number // how much of a Lob (see lobK)
  parryMs?: number // its parry window (ms before impact)
  t: number
}

interface Ticking {
  leech?: boolean // Sunfire: the caster heals what each tick deals
  side: Fid // who it applies to
  by: Fid // who caused it
  amount: number // negative = damage, positive = heal
  left: number
  next: number
  color: string
}

interface Static {
  dmg?: number // Storm: damage each pulse
  zap?: number // Storm: damage when a throw fizzles in a pulse
  soft?: boolean // Storm under STATIC_CUTOFF power (Dec 3): pulses still hurt, but throws don't fizzle
  hits?: number // pulses that already did damage
  by?: Fid
  start: number
  on: number
  off: number
  count: number
}

/** Result of a throw. 'static' = it fizzled in a static pulse (spell and charge lost). */
export type CastResult = 'ok' | 'invalid' | 'silenced' | 'static' | 'fizzled'

/** What a client needs to draw the fight, from one side's point of view. */
export interface CombatView {
  fighters: FighterSpec[] // everyone in the fight, in order (1v1: player, enemy)
  aim: Record<Fid, Fid | null> // who each fighter is aiming at (null = their default target)
  hp: Record<Fid, number>
  maxHp: Record<Fid, number> // Infinity = the training dummy
  silenced: Record<Fid, number> // ms of silence left (0 = free)
  static: Record<Fid, 'on' | 'gap' | null> // a Lightning static pattern on that side
  chill: Record<Fid, number> // pending Ice chill on their next hit taken, in % (0 = none)
  chillMs: Record<Fid, number> // ms that chill lasts (if no hit takes it first)
  burning: Record<Fid, boolean> // Fire burn ticks still to come
  regen: Record<Fid, boolean> // hourglass heal ticks still to come
  knocked: Record<Fid, number> // counts Earthquake knock-offs (a change = drop your charge)
  charge: Record<Fid, string | null> // charged element ('C' = mixing a combo, or a locked combo)
  mix: Record<Fid, string[]> // elements mixed into a 'C' combo so far
  ready: Record<Fid, { el: string; shape: string } | null> // readied spell, waiting for a push
  fizzled: Record<Fid, number> // ms of fizzle lockout left (no throws)
  staggered: Record<Fid, number> // ms left of a missed parry's stagger (no parrying)
  locked: Record<Fid, number> // ms left of an interrupt or whiff lockout (no signing, drawing or throwing)
  recover: Record<Fid, number> // ms left of a missed parry's recovery (no throws); a landed parry has none
  shield: Record<Fid, number> // Aegis: damage it can still store (0 = none or full)
  aegisStored: Record<Fid, number> // Aegis: damage stored so far
  aegisMs: Record<Fid, number> // Aegis: ms left before it fades
  mirror: Record<Fid, number> // ms of Mirror left
  doom: Record<Fid, number> // ms until Doom hits (0 = none)
  shroud: Record<Fid, number> // ms of Shroud left (the other side can't see your charge or drawing)
  guard: Record<Fid, number> // ms of Twilight's guard left (takes less damage)
  exposed: Record<Fid, number> // ms of Twilight's curse left (takes more damage)
  soaked: Record<Fid, number> // ms of Soaked left (next Lightning hit does more)
  grounded: Record<Fid, number> // ms of Grounded left (no power recovery)
  blessed: Record<Fid, number> // ms of Blessed left (their next direct hit does more)
  fog: Record<Fid, number> // ms of Steam left (0 once its misses are used up)
  fogShots: Record<Fid, number> // damage Steam's fog will still make miss
  noHeal: Record<Fid, number> // ms of Grave left (can't heal)
  power: Record<Fid, Record<string, number>> // weakened elements only: their power now, in % (POWER_FLOOR..99)
  glacier: Record<Fid, number> // ms until an Advancing Glacier reaches them (0 = none)
  storm: Record<Fid, boolean> // a Storm (combo) is raining on them: its static pulses hurt
  notes: Note[]
  dealt: Record<Fid, number> // total damage dealt (the dummy shows this)
  floats: Float[]
  bolts: Bolt[]
  over: Side | null // the winning team
}

/** One fighter's match, counted as it happens (saved with online match results; plans/accounts.md "Profile"). */
export interface FighterStats {
  casts: number // spells thrown (counterspells and interrupts included)
  byElement: Record<string, number> // casts per charge (element, or combo)
  bySpell: Record<string, number> // casts per spell name ("Meteor", "Ice", ...)
  fastestMs: number | null // quickest charge-to-throw
  castMsTotal: number // for the average: castMsTotal / casts
  drawings: number // drawings read as a spell (readied)
  fizzles: number // drawings that fizzled (not a spell, wrong for the charge, too fast)
  parries: number // parries that caught a spell (reflected or destroyed)
  parryMisses: number
  silences: number // stuns you landed (counterspells, interrupts)
  dealt: number
  taken: number
  healed: number
}
const newStats = (): FighterStats => ({ casts: 0, byElement: {}, bySpell: {}, fastestMs: null, castMsTotal: 0, drawings: 0, fizzles: 0, parries: 0, parryMisses: 0, silences: 0, dealt: 0, taken: 0, healed: 0 })
const bump = (r: Record<string, number>, k: string) => (r[k] = (r[k] ?? 0) + 1)

export class Combat {
  /** Per-fighter match stats (online results). */
  stats: Record<Fid, FighterStats> = {}
  /** The spell that knocked out the last fighter (the result's "finished with"). */
  finisher: string | null = null
  private lastSpellOn: Record<Fid, string> = {} // the last spell that landed on each fighter
  hp: Record<Fid, number> = {}
  private fighters: FighterSpec[]
  private ids: Fid[]
  private team: Record<Fid, Side> = {}
  private maxHp: Record<Fid, number> = {}
  private silencedUntil: Record<Fid, number> = {}
  private stunBy: Record<Fid, Fid | null> = {} // who stunned them (their next hit ends it)
  private fizzledUntil: Record<Fid, number> = {}
  private lockedUntil: Record<Fid, number> = {} // interrupted or whiffed: no signing, drawing or throwing
  private parryLockUntil: Record<Fid, number> = {} // after a parry (landed or missed): no throws until then. Not a fizzle.
  // active = last drawing/charging activity (idle fade); since = when charged
  private charge: Record<Fid, { el: string; since: number; active: number; mix?: string[] } | null> = {}
  private ready: Record<Fid, { el: string; shape: string; at: number } | null> = {}
  private loss: Record<Fid, Record<string, { n: number; at: number }>> = {}
  private strokeStart: Record<Fid, number | null> = {} // when the current stroke began
  notes: Note[] = []
  private static: Record<Fid, Static | null> = {}
  private chill: Record<Fid, { pct: number; until: number } | null> = {}
  private knocked: Record<Fid, number> = {}
  private dealt: Record<Fid, number> = {}
  private shield: Record<Fid, { cap: number; stored: number; until: number } | null> = {} // Aegis (see AEGIS_HP)
  private landBurst: number | null = null // the Aegis burst landing right now: its damage
  private mirrorUntil: Record<Fid, number> = {}
  private doomAt: Record<Fid, number> = {}
  private doomBy: Record<Fid, Fid> = {}
  private shroudUntil: Record<Fid, number> = {}
  private guardUntil: Record<Fid, number> = {}
  private exposedUntil: Record<Fid, number> = {}
  private soakedUntil: Record<Fid, number> = {}
  private groundedUntil: Record<Fid, number> = {} // power recovery stopped until then (see lossOf)
  private blessedUntil: Record<Fid, number> = {}
  // Dec 3: the power of the spell that left each bonus (Twilight's guard/expose, Soaked, Blessed): the % scales, the time doesn't.
  private fxPower: Record<string, number> = {}
  private fxp = (k: string, side: Fid) => this.fxPower[`${k}:${side}`] ?? 1
  private landEl: string | null = null // the element of the spell landing right now (Soaked checks for Lightning)
  private fogUntil: Record<Fid, number> = {}
  private fogShots: Record<Fid, number> = {}
  private noHealUntil: Record<Fid, number> = {}
  private aimAt: Record<Fid, Fid | null> = {} // who each fighter aims at (null = default target)
  private lastHitBy: Record<Fid, Fid | null> = {} // the last enemy that hit them (default target)
  private ticking: Ticking[] = []
  private flying: { caster: Fid; target: Fid; el: string; shape: string; landAt: number; bolt: Bolt; power?: number; castPower?: number; reflects?: number; miss?: boolean; weak?: boolean; burst?: number }[] = []
  private staggeredUntil: Record<Fid, number> = {} // a missed parry: no parrying again until then
  private lag: Record<Fid, number> = {} // online: each player's round trip, capped (see LAG_CAP_MS)
  private lastParryable: Record<Fid, { at: number }> = {} // the last parryable spell that landed on each side (a late parry)
  private pendingWeak = false // the counterspell / interrupt landing right now was cast under COUNTER_CUTOFF power
  private pendingMiss = false // the spell landing right now was thrown from Steam's fog: it misses
  private landScale = 1 // the power of the spell landing right now (a reflected one hits softer)
  private landCastPower = 1 // just the cast-power part of landScale (Lightning's static cutoff)
  private doomScale: Record<Fid, number> = {} // a Doom's power when it landed
  private by: Fid | null = null // who caused the damage being dealt right now
  floats: Float[] = []
  bolts: Bolt[] = []
  private nextId = 0
  winner: Side | null = null

  /** 1v1: `dummy`: the enemy can't be hurt (training dummy, infinite health). `trainee`: nor can you.
   *  Team modes: pass `fighters` (each with its own team and max HP). */
  constructor(opts: { dummy?: boolean; trainee?: boolean; fighters?: FighterSpec[] } = {}) {
    this.fighters = opts.fighters ?? [
      { id: 'player', team: 'player', maxHp: opts.trainee ? Infinity : MAX_HP },
      { id: 'enemy', team: 'enemy', maxHp: opts.dummy ? Infinity : MAX_HP },
    ]
    this.ids = this.fighters.map((f) => f.id)
    for (const f of this.fighters) {
      this.team[f.id] = f.team
      this.maxHp[f.id] = f.maxHp
      this.hp[f.id] = f.maxHp
      this.silencedUntil[f.id] = 0
      this.stunBy[f.id] = null
      this.fizzledUntil[f.id] = 0
      this.parryLockUntil[f.id] = 0
      this.lockedUntil[f.id] = 0
      this.charge[f.id] = null
      this.ready[f.id] = null
      this.strokeStart[f.id] = null
      this.static[f.id] = null
      this.chill[f.id] = null
      this.knocked[f.id] = 0
      this.dealt[f.id] = 0
      this.stats[f.id] = newStats()
      this.shield[f.id] = null
      this.mirrorUntil[f.id] = 0
      this.doomAt[f.id] = 0
      this.shroudUntil[f.id] = 0
      this.guardUntil[f.id] = 0
      this.exposedUntil[f.id] = 0
      this.soakedUntil[f.id] = 0
      this.groundedUntil[f.id] = 0
      this.blessedUntil[f.id] = 0
      this.fogUntil[f.id] = 0
      this.fogShots[f.id] = 0
      this.noHealUntil[f.id] = 0
      this.aimAt[f.id] = null
      this.lastHitBy[f.id] = null
      this.staggeredUntil[f.id] = 0
      this.loss[f.id] = {}
    }
  }

  /** Power lost on `side`'s element right now, in POWER_STEP units (it recovers over time). */
  private lossOf(side: Fid, el: string, now: number) {
    const w = this.loss[side][el]
    return w ? Math.max(0, w.n - Math.max(0, now - Math.max(w.at, this.groundedUntil[side] ?? 0)) / POWER_DECAY_MS) : 0
  }
  /** Writes down every loss as it stands now, so a change to Grounded only affects what comes after. */
  private rebaseLoss(side: Fid, now: number) {
    for (const e of Object.keys(this.loss[side])) this.loss[side][e] = { n: this.lossOf(side, e, now), at: now }
  }
  /** Grounded for `ms` (already scaled): only if that's longer than what's left. */
  private ground(side: Fid, ms: number, color: string, now: number) {
    if (now + ms <= (this.groundedUntil[side] ?? 0)) return
    this.rebaseLoss(side, now)
    this.groundedUntil[side] = now + ms
    this.float(side, 'Grounded', color, now)
  }
  /** Lowers `side`'s power on each of `els` by `steps` POWER_STEPs (down to the floor). */
  private drain(side: Fid, els: string[], steps: number, now: number) {
    for (const e of els) this.loss[side][e] = { n: Math.min(POWER_MAX_STEPS, this.lossOf(side, e, now) + steps), at: now }
  }
  /** When each weakened element is back to full power (for the server: unlike the power, these hold still between casts). */
  powerEnds(now: number): Record<Fid, Record<string, number>> {
    const end = (s: Fid, w: { n: number; at: number }) => Math.max(w.at, this.groundedUntil[s] ?? 0) + w.n * POWER_DECAY_MS
    return Object.fromEntries(this.ids.map((s) => [s, Object.fromEntries(Object.entries(this.loss[s]).map(([e, w]) => [e, end(s, w)] as const).filter(([, t]) => t > now))]))
  }
  /** The power `side`'s next spell of `el` would have (1 = fresh). */
  powerOf(side: Fid, el: string, now: number) {
    return Math.max(POWER_FLOOR, 1 - POWER_STEP * this.lossOf(side, el, now))
  }

  /** Out of the fight (no HP left). Out fighters can't act or be targeted. */
  isOut(id: Fid) {
    return this.hp[id] <= 0
  }
  teamOf(id: Fid): Side {
    return this.team[id]
  }
  private foes(id: Fid) {
    return this.ids.filter((x) => this.team[x] !== this.team[id] && !this.isOut(x))
  }
  private friends(id: Fid) {
    return this.ids.filter((x) => this.team[x] === this.team[id] && !this.isOut(x))
  }
  /** Who `id`'s spell goes to. A set aim (still valid) wins; else heals and buffs go to the most hurt
   *  ally (you on a tie), attacks to whoever last hit you, else the enemy with the least HP. */
  targetOf(id: Fid, el: string, shape: string): Fid | null {
    const a = this.aimAt[id]
    // Shroud (Nov 27): on a teammate you aim at, else on yourself.
    if (shape === 'veil') return a && a !== id && this.team[a] === this.team[id] && !this.isOut(a) ? a : id
    if (el === 'A' && shape !== COUNTER && shape !== AEGIS_BURST) { // the Aegis burst flies at a foe
      if (a && this.team[a] === this.team[id] && !this.isOut(a)) return a
      const share = (x: Fid) => (this.maxHp[x] === Infinity ? 1 : this.hp[x] / this.maxHp[x])
      return this.friends(id).sort((p, q) => share(p) - share(q) || (p === id ? -1 : q === id ? 1 : 0))[0] ?? id
    }
    const foes = this.foes(id)
    if (a && foes.includes(a)) return a
    const last = this.lastHitBy[id]
    if (last && foes.includes(last)) return last
    return foes.sort((p, q) => this.hp[p] - this.hp[q])[0] ?? null
  }
  /** Online: `id`'s measured round trip (the server sets it; capped at LAG_CAP_MS). */
  setLag(id: Fid, ms: number) {
    this.lag[id] = Math.max(0, Math.min(LAG_CAP_MS, Math.round(ms) || 0))
  }
  /** Set who `id` aims at (null = their default target). */
  aim(id: Fid, target: Fid | null) {
    this.aimAt[id] = target
  }

  private bolt(by: Fid, to: Fid, name: string, color: string, kind: Bolt['kind'], now: number, el = '', shape = '') {
    const p = PUNCHES.indexOf(shape)
    const tier: Bolt['tier'] = p === 0 || shape === QUICK ? 'light' : p === 1 || shape === COUNTER || el === 'A' || !shape ? 'heavy' : 'signature'
    const b: Bolt = { id: this.nextId++, from: this.team[by], by, to, name, color, kind, el, shape, tier, fly: flyMs(shape, tier, el), t: now }
    this.bolts.push(b)
    return b
  }

  private note(side: Fid, name: string, detail: string, color: string, ok: boolean, now: number, sup?: number) {
    this.notes.push({ id: this.nextId++, side, name, detail, color, ok, t: now, ...(sup !== undefined ? { lob: sup } : {}) })
  }

  private float(side: Fid, text: string, color: string, now: number) {
    this.floats.push({ id: this.nextId++, side, text, color, t: now })
  }

  /** Change HP; returns the damage actually dealt (for Water's mend). */
  private changeHp(side: Fid, delta: number, color: string, now: number): number {
    if (this.winner || delta === 0 || this.isOut(side)) return 0
    if (delta > 0 && this.noHealUntil[side] > now) {
      this.float(side, 'No healing', COMBO_CHARGES.grave.color, now)
      return 0
    }
    this.float(side, delta < 0 ? `${delta}` : `+${delta}`, color, now)
    const by = this.by ?? this.foes(side)[0] ?? null
    if (delta < 0 && by) {
      this.dealt[by] += -delta
      if (this.team[by] !== this.team[side]) this.lastHitBy[side] = by
    }
    if (this.maxHp[side] === Infinity) return -delta // the dummy takes no damage
    const before = this.hp[side]
    this.hp[side] = Math.max(0, Math.min(this.maxHp[side], before + delta))
    const moved = this.hp[side] - before
    if (moved < 0) {
      if (this.stats[side]) this.stats[side].taken -= moved
      if (by && this.stats[by] && this.team[by] !== this.team[side]) this.stats[by].dealt -= moved
    } else if (moved > 0 && this.stats[side]) this.stats[side].healed += moved
    if (this.hp[side] <= 0) this.knockOut(side, now)
    return before - this.hp[side]
  }

  /** `side` is out: everything they had going stops. A team with nobody left loses. */
  private knockOut(side: Fid, now: number) {
    this.charge[side] = null
    this.ready[side] = null
    this.strokeStart[side] = null
    this.ticking = this.ticking.filter((t) => t.side !== side)
    if (this.ids.length > 2) this.float(side, 'Out!', '#999', now)
    const t = this.team[side]
    if (this.ids.every((x) => this.team[x] !== t || this.isOut(x))) {
      this.winner = other(t)
      this.finisher = this.lastSpellOn[side] ?? null
    }
  }

  /** A direct hit on `target`: Ice's chill mark adds its bonus and is used up. */
  private hit(target: Fid, amount: number, color: string, now: number): number {
    amount = Math.round(amount * this.landScale)
    const c = this.chill[target]
    if (c && c.until > now && amount > 0) {
      amount = Math.round(amount * (1 + c.pct))
      this.chill[target] = null
    }
    if (amount > 0 && this.landEl === 'L' && this.soakedUntil[target] > now) {
      amount = Math.round(amount * (1 + SOAK.bonus * this.fxp('soak', target)))
      this.soakedUntil[target] = 0
      this.float(target, 'Conducted!', ELEMENTS.L.color, now)
    }
    const by = this.landEl ? this.by : null
    if (amount > 0 && by && this.blessedUntil[by] > now) {
      amount = Math.round(amount * (1 + BLESS.bonus * this.fxp('bless', by)))
      this.blessedUntil[by] = 0
    }
    if (amount > 0 && this.exposedUntil[target] > now) amount = Math.round(amount * (1 + TWILIGHT_EXPOSE * this.fxp('expose', target)))
    if (amount > 0 && this.guardUntil[target] > now) amount = Math.round(amount * (1 - TWILIGHT_GUARD * this.fxp('guard', target)))
    const room = this.armor(target, now)
    const sh = this.shield[target]
    if (sh && room > 0 && amount > 0 && !(this.noHealUntil[target] > now)) {
      const soak = Math.min(room, amount)
      amount -= soak
      sh.stored += soak
      this.float(target, `Stored ${soak}`, ELEMENTS.A.color, now)
    }
    return Math.max(0, this.changeHp(target, -amount, color, now))
  }

  /** Any curse on `side` right now: burning, chilled, static, Doomed, Exposed, fogged or no-heal (Execute doubles). */
  cursed(side: Fid, now: number) {
    const c = this.chill[side]
    return (
      this.ticking.some((t) => t.side === side && t.left > 0 && t.amount < 0) ||
      (!!c && c.until > now) ||
      this.staticAt(side, now) !== null ||
      this.doomAt[side] > now ||
      this.exposedUntil[side] > now ||
      this.soakedUntil[side] > now ||
      (this.groundedUntil[side] ?? 0) > now ||
      (this.fogUntil[side] > now && this.fogShots[side] > 0) ||
      this.noHealUntil[side] > now
    )
  }

  /** What an Execute does to `side`: double on a cursed target. */
  private executeDmg(side: Fid, now: number) {
    return this.cursed(side, now) ? EXECUTE.cursed : EXECUTE.base
  }
  /** Aegis armor left on `side` (it drains over time). */
  /** How much more damage `side`'s Aegis can store (0 = none, faded or full). */
  private armor(side: Fid, now: number) {
    const sh = this.shield[side]
    return sh && sh.until > now ? Math.max(0, sh.cap - sh.stored) : 0
  }

  /** Chill doesn't stack: one at a time. A stronger (or equal) chill replaces it and restarts the clock;
   *  a weaker one changes nothing. */
  private chillOn(side: Fid, pct: number, now: number, ms = CHILL_MS) {
    pct *= this.landScale
    const c = this.chill[side]
    if (c && c.until > now && c.pct > pct) return
    this.chill[side] = { pct, until: now + ms }
  }

  /** An effect's length, shrunk by the landing spell's power, never below `min`. */
  private dur(ms: number, min = 0) {
    return Math.max(min, Math.round(ms * Math.min(1, this.landScale))) // a charged spell never lasts longer
  }

  /** Interrupted or whiffed: no signing, drawing or throwing. */
  isLocked(side: Fid, now: number) {
    return this.lockedUntil[side] > now
  }
  private lock(side: Fid, ms: number, now: number) {
    this.lockedUntil[side] = Math.max(this.lockedUntil[side], now + ms)
    this.charge[side] = null
    this.ready[side] = null
    this.strokeStart[side] = null
  }

  isSilenced(side: Fid, now: number) {
    return this.silencedUntil[side] > now
  }

  /** Where a side is in a static pattern right now. */
  staticAt(side: Fid, now: number): 'on' | 'gap' | null {
    const s = this.static[side]
    if (!s) return null
    const t = now - s.start
    const period = s.on + s.off
    if (t < 0 || t >= s.count * period - s.off) return null
    return t % period < s.on ? 'on' : 'gap'
  }

  private silence(side: Fid, ms: number, now: number, by: Fid | null = null) {
    if (by && this.stats[by] && by !== side) this.stats[by].silences++
    this.silencedUntil[side] = Math.max(this.silencedUntil[side], now + ms)
    this.stunBy[side] = by
    this.charge[side] = null
    this.ready[side] = null
    this.strokeStart[side] = null
  }

  /** A fizzle: no throws for a moment, and the charge is lost (sign again, any element). */
  private fizzle(side: Fid, now: number) {
    if (this.stats[side]) this.stats[side].fizzles++
    this.fizzledUntil[side] = now + FIZZLE_LOCK_MS
    this.charge[side] = null
  }

  // ---- Inputs: what a fighter's browser recognized -------------------------------------------

  /** A held letter was recognized as an element. Returns true if it (newly) charged. */
  sign(side: Fid, el: string, now: number): boolean {
    if (this.winner || this.isOut(side) || !(ELEMENTS[el] || (el === COMBO && COMBOS_ON)) || this.isSilenced(side, now) || this.isLocked(side, now) || this.ready[side]) return false
    const c = this.charge[side]
    // Mixing a combo: element letters go into the mix instead of replacing the charge.
    if (c?.el === COMBO && MIXABLE.includes(el)) {
      c.active = now
      if (c.mix!.includes(el) || c.mix!.length >= 2) return false
      c.mix!.push(el)
      // The second element locks the mix into its combo charge (no combo: it stays C, for a combo counterspell).
      if (c.mix!.length === 2) this.charge[side] = { el: comboOf(c.mix!) ?? COMBO, since: now, active: now, mix: c.mix }
      return true
    }
    // Still holding a letter of a locked combo's mix (e.g. E after C, U, E), or C again: the combo stays.
    if (c?.el === el || c?.mix?.includes(el) || (el === COMBO && c?.mix?.length === 2)) {
      c.active = now
      return false
    }
    this.charge[side] = el === COMBO ? { el, since: now, active: now, mix: [] } : { el, since: now, active: now }
    return true
  }

  /** An open hand held while charged (nothing drawn or readied): drop the charge. Returns true if it did. */
  uncharge(side: Fid): boolean {
    if (!this.charge[side] || this.ready[side] || this.strokeStart[side] !== null) return false
    this.charge[side] = null
    return true
  }

  /** Drop whatever `side` has going (charge, combo mix, drawing, readied spell), with no penalty. For a
   *  training dummy whose attacks were switched off mid-cast. */
  clearCast(side: Fid) {
    this.charge[side] = null
    this.ready[side] = null
    this.strokeStart[side] = null
  }

  /** The charged element (or combo) right now. */
  /** Everyone in the fight (the server's ids), without building a whole view. */
  get roster(): readonly FighterSpec[] {
    return this.fighters
  }
  /** Shroud is up on this side (its charge and drawing stay hidden). */
  shrouded(side: Fid, now: number) {
    return this.shroudUntil[side] > now
  }

  chargeOf(side: Fid) {
    return this.charge[side]?.el ?? null
  }

  /** A stroke is being drawn: keeps the charge alive. Drawing while a spell is readied abandons it
   *  (a fizzle). Returns true if a readied spell was dropped. */
  drawing(side: Fid, now: number): boolean {
    if (this.isOut(side) || this.isLocked(side, now)) return false
    const c = this.charge[side]
    if (c) c.active = now
    // A combo still being mixed (fewer than 2 elements) ignores drawing: the hand passing through a
    // pointing shape between two letters (W to L) must not drop it. Open your hand to drop it.
    if (c?.el === COMBO && c.mix!.length < 2) return false
    this.strokeStart[side] ??= now
    const r = this.ready[side]
    if (!r) return false
    // A readied spell is a commitment: drawing again abandons it, and that fizzles (lockout, charge lost).
    this.ready[side] = null
    this.note(side, 'Fizzle', `${spellName(r.el, r.shape)} abandoned (redraw)`, '#888', false, now)
    this.fizzle(side, now)
    return true
  }

  /** A finished stroke, as recognized (null = not a spell shape; the browser says why). A spell
   *  that fits the charge is readied; anything else fizzles. Returns the readied spell, or null. */
  drew(side: Fid, shape: string | null, now: number): { el: string; shape: string } | null {
    if (this.winner || this.isOut(side) || this.isSilenced(side, now)) return null
    if (this.isLocked(side, now)) {
      this.strokeStart[side] = null
      return null
    }
    const c = this.charge[side]
    if (c) c.active = now
    const start = this.strokeStart[side]
    this.strokeStart[side] = null
    if (shape && (start === null || now - start < MIN_DRAW_MS)) {
      this.note(side, 'Fizzle', 'Drawn too fast', '#888', false, now)
      this.fizzle(side, now)
      return null
    }
    // C + two elements + a circle: a combo counterspell (its two elements must beat the combo's two).
    if (shape === COUNTER && c?.mix?.length === 2) {
      const el = mixCounter(c.mix)
      this.ready[side] = { el, shape, at: now }
      this.stats[side].drawings++
      return { el, shape }
    }
    if (shape && shape !== QUICK && c && isValidSpell(c.el, shape)) {
      this.ready[side] = { el: c.el, shape, at: now }
      this.stats[side].drawings++
      return { el: c.el, shape }
    }
    if (shape && !c) this.note(side, 'Fizzle', 'No element charged', '#888', false, now)
    else if (shape && c?.el === COMBO) this.note(side, 'Fizzle', 'Not a combo', '#888', false, now)
    else if (shape && c) this.note(side, 'Fizzle', `${chargeInfo(c.el).name} can't use ${FORMS[shape] ?? shape}`, '#888', false, now)
    this.fizzle(side, now)
    return null
  }

  /** Releases `side`'s Aegis: a burst of what it stored flies at the opponent like a heavy (parryable). */
  private release(side: Fid, now: number): CastResult | null {
    const sh = this.shield[side]
    if (!sh || sh.until <= now || sh.stored < 1 || this.isSilenced(side, now)) return null
    const target = this.targetOf(side, 'A', AEGIS_BURST)
    if (!target) return null
    const burst = Math.round(sh.stored * AEGIS_RETURN)
    this.shield[side] = null
    const color = ELEMENTS.A.color
    this.note(side, 'Aegis released', `${burst} back`, color, true, now)
    const bolt = this.bolt(side, target, 'Aegis burst', color, 'hit', now, 'A', AEGIS_BURST)
    bolt.parryable = true
    this.flying.push({ caster: side, target, el: 'A', shape: AEGIS_BURST, landAt: now + bolt.fly, bolt, burst })
    return 'ok'
  }

  /** When `side`'s current stroke started (null = not drawing). The AI reads this the way you see a drawing begin. */
  strokeSince(side: Fid): number | null {
    return this.strokeStart[side] ?? null
  }

  /** A stroke too short to count ended (the next stroke starts its own clock). */
  strokeCancelled(side: Fid) {
    this.strokeStart[side] = null
  }

  /** A push toward the camera: throws the readied spell. Returns null if there was nothing to throw.
   *  (The quick interrupt, a push with no drawing, was removed Nov 30.) */
  push(side: Fid, now: number, heldMs = 0): CastResult | null {
    if (this.winner || this.isOut(side)) return null
    if (this.parryLockUntil[side] > now || this.isLocked(side, now)) return null // recovering from a parry, or locked out
    if (this.fizzledUntil[side] > now) {
      this.charge[side] = null // any throw uses up your charge, even one that can't go yet
      return 'fizzled'
    }
    const r = this.ready[side]
    let el: string, shape: string
    if (r) [el, shape] = [r.el, r.shape]
    else return this.release(side, now) // nothing readied: releases an Aegis, if one holds anything
    return this.cast(side, el, shape, now, canLob(el, shape) ? lobK(heldMs) : 0)
  }

  /** `caster` throws a spell (or a counterspell). */
  private cast(caster: Fid, el: string, shape: string, now: number, k = 0): CastResult {
    if (this.winner || !isValidSpell(el, shape)) return 'invalid'
    if (this.isSilenced(caster, now)) return 'silenced'
    if (this.fizzledUntil[caster] > now || this.parryLockUntil[caster] > now || this.isLocked(caster, now)) return 'fizzled'
    if (this.staticAt(caster, now) === 'on' && !this.static[caster]?.soft) {
      // Lightning static: the throw fizzles. The spell and the charge are lost.
      this.bolt(caster, caster, 'Fizzled', ELEMENTS.L.color, 'fizzle', now, 'L')
      this.note(caster, 'Fizzled (static)', 'Wait for the gap', ELEMENTS.L.color, false, now)
      const st = this.static[caster]
      if (st?.zap) {
        this.by = st.by ?? null
        this.changeHp(caster, -st.zap, COMBO_CHARGES.storm.color, now)
        this.by = null
      }
      this.ready[caster] = null
      this.charge[caster] = null // any throw uses up your charge
      return 'static'
    }
    const target = this.targetOf(caster, el, shape)
    if (!target) return 'invalid' // nobody left to hit
    const color = chargeInfo(el).color
    const st = this.stats[caster]
    const since = this.charge[caster]?.since
    if (st) {
      st.casts++
      bump(st.byElement, el)
      bump(st.bySpell, spellName(el, shape))
      if (since !== undefined) {
        st.castMsTotal += now - since
        st.fastestMs = Math.min(st.fastestMs ?? Infinity, now - since)
      }
    }
    this.charge[caster] = null // throwing uses up your charge
    this.ready[caster] = null
    this.note(caster, spellName(el, shape), FORMS[shape] ?? '', color, true, now, canLob(el, shape) ? k : undefined)
    const self = (el === 'A' && shape !== COUNTER) || shape === 'veil' // spells on yourself (Angelic, and Shroud); a Angelic counterspell flies
    const kind = shape === COUNTER || shape === QUICK ? 'counter' : self ? 'heal' : 'hit'
    const bolt = this.bolt(caster, target, spellName(el, shape), color, kind, now, el, shape)
    // Heals take effect at once; everything else flies across and acts when it lands.
    if (el === 'glacier') bolt.fly = GLACIER_MS // it creeps across, and no parry stops it
    if (k) {
      bolt.charged = true
      bolt.lobK = k
      bolt.fly = Math.round(bolt.fly * (1 + (LOB_FLY - 1) * k))
    }
    const landAt = self ? now : now + bolt.fly
    if (kind === 'hit' && el !== 'glacier') bolt.parryable = true
    // Steam: an attack thrown from the fog misses, and uses up what it would have hit for.
    const miss = kind === 'hit' && this.fogUntil[caster] > now && this.fogShots[caster] > 0
    // Power: the spell is weakened by its element's power (a combo: the average of its two), then lowers it.
    let castPower = 1
    if (kind !== 'counter') {
      const els = el in COMBO_MIX ? COMBO_MIX[el] : el in ELEMENTS ? [el] : []
      if (els.length) castPower = els.reduce((t, e) => t + this.powerOf(caster, e, now), 0) / els.length
      // Capped at the floor: 30% is the bottom, and recovery starts right away (no hidden loss under it).
      // Lights and Angelic (heal, regen, Aegis: one element, nothing to rotate to; Nov 25) take 15%.
      const step = shape === 'line' || el === 'A' ? 0.5 : 1
      for (const e of els) this.loss[caster][e] = { n: Math.min(POWER_MAX_STEPS, this.lossOf(caster, e, now) + step), at: now }
      if (castPower < 1) bolt.power = castPower
    }
    if (miss) {
      this.fogShots[caster] = Math.max(0, this.fogShots[caster] - Math.round(this.directDamage(el, shape, target, now) * castPower))
    }
    // Counterspells and interrupts (Nov 26) lower their element's power too (Dec 3: a counterspell 15%, like a light,
    // to encourage countering; a combo counterspell 15% from both of its elements), but their stun and lock times never shrink. Instead
    // they need COUNTER_CUTOFF power, judged before this cast: below it they land and do nothing. Watch their
    // power chips: drain the element that beats yours and they can't stop you for a few seconds.
    let counterPower = 1
    if (kind === 'counter') {
      const els = isMixCounter(el) ? [el[1], el[2]] : el in ELEMENTS ? [el] : []
      if (els.length) counterPower = els.reduce((t, e) => t + this.powerOf(caster, e, now), 0) / els.length
      const step = 0.5 // Dec 3: was 1 (30%)
      for (const e of els) this.loss[caster][e] = { n: Math.min(POWER_MAX_STEPS, this.lossOf(caster, e, now) + step), at: now }
    }
    const weak = kind === 'counter' && counterPower < COUNTER_CUTOFF
    // Doom (Nov 25): only a spell at DOOM_LIFT power or more lifts it (a combo: its average power). Spamming one
    // weak element can't save you. A counterspell is judged by its element's power before the cast, like any spell.
    const liftPower = kind === 'counter' ? counterPower : castPower
    if (this.doomAt[caster]) {
      if (liftPower >= DOOM_LIFT) {
        this.doomAt[caster] = 0
        this.float(caster, 'Doom lifted', ELEMENTS.U.color, now)
      } else this.float(caster, 'Too weak to lift Doom', ELEMENTS.U.color, now)
    }
    if (bolt.parryable) bolt.parryMs = parryMs(bolt)
    this.flying.push({ caster, target, el, shape, landAt, bolt, miss, castPower, weak })
    this.update(now)
    return 'ok'
  }

  /** A missed parry within PARRY_HINT_MS of a spell: "Too early, " or "Too late, " ('' if not close). */
  private parryOff(side: Fid, now: number): string { // `now`: the moment judged (rewound for lag)
    const next = this.flying.filter((x) => x.target === side && x.caster !== side && x.bolt.parryable).sort((a, b) => a.landAt - b.landAt)[0]
    const early = next ? next.landAt - now - parryMs(next.bolt) : Infinity
    const last = this.lastParryable[side]
    const late = last ? now - last.at : Infinity
    if (early <= late && early <= PARRY_HINT_MS) return 'Too early, '
    if (late <= PARRY_HINT_MS) return 'Too late, '
    return ''
  }

  /** A two-hand push: parry the spell about to hit `side`. Returns what happened (null = match over). */
  parry(side: Fid, now: number): 'reflected' | 'ended' | 'missed' | null {
    if (this.winner || this.isOut(side)) return null
    if (this.staggeredUntil[side] > now) return null // still staggered from a missed parry: no spamming
    this.update(now) // anything already due lands first
    const at = now - (this.lag[side] ?? 0) // judged when they pushed (online lag, capped)
    // Committing to a parry gives up your own cast: the readied spell and the charge are gone, hit or miss.
    if (this.ready[side] || this.charge[side]) {
      const r = this.ready[side]
      if (r) this.note(side, 'Spell dropped', `${spellName(r.el, r.shape)} lost to the parry`, '#888', false, now)
      this.ready[side] = null
      this.charge[side] = null
      this.strokeStart[side] = null
    }
    // Every parryable spell flying at `side` that's inside its window right now (Nov 26: two foes' spells
    // arriving together are both parried by one push). One outside its window just lands as usual.
    const caught = this.flying
      .filter((x) => x.target === side && x.caster !== side && x.bolt.parryable && x.landAt >= at && x.landAt - at <= parryMs(x.bolt))
      .sort((a, b) => a.landAt - b.landAt)
    if (!caught.length) {
      this.parryLockUntil[side] = Math.max(this.parryLockUntil[side], now + PARRY_MISS_MS)
      this.staggeredUntil[side] = now + PARRY_MISS_MS
      // A miss lowers your parry's power too (Nov 25): every push counts, so spamming it costs you.
      this.loss[side][PARRY_POWER] = { n: Math.min(POWER_MAX_STEPS, this.lossOf(side, PARRY_POWER, now) + 1), at: now }
      this.float(side, 'Parry missed', '#999', now)
      this.note(side, 'Parry missed', `${this.parryOff(side, at)}staggered ${PARRY_MISS_MS / 1000} s`, '#999', false, now)
      this.stats[side].parryMisses++
      return 'missed'
    }
    // Parry power (Nov 25): each landed parry lowers your parry's power like casting lowers an element's, so the next
    // reflect goes back weaker (same step, floor and recovery as element power). Each push takes 30%.
    const parryPower = this.powerOf(side, PARRY_POWER, now)
    this.loss[side][PARRY_POWER] = { n: Math.min(POWER_MAX_STEPS, this.lossOf(side, PARRY_POWER, now) + 1), at: now }
    let result: 'reflected' | 'ended' = 'ended'
    // Dec 3: one push caught more than one spell: a single callout instead of stacked "Parried!"s.
    const multi = caught.length > 1
    if (multi) this.float(side, caught.length === 2 ? 'Double parry!' : `${caught.length}× parry!`, '#ffffff', now)
    for (const f of caught) {
      this.flying = this.flying.filter((x) => x !== f)
      f.bolt.kind = 'missed'
      f.bolt.parried = true
      // A weak parry lets the rest through: at 70% parry power, 30% of the spell still hits you.
      if (parryPower < 1) this.leak(f, side, 1 - parryPower, now)
      if (this.winner) return null // what got through ended it
      const reflects = f.reflects ?? 0
      if (reflects >= REFLECT_POWER.length) {
        // The last parry of a chain: the spell is destroyed (nothing goes back).
        this.float(side, 'Destroyed!', '#ffffff', now)
        this.note(side, 'Destroyed!', `${f.bolt.name} broke apart`, '#ffffff', true, now)
        continue
      }
      const power = REFLECT_POWER[reflects] * parryPower
      const back = this.bolt(side, f.caster, f.bolt.name, f.bolt.color, 'hit', now, f.el, f.shape)
      back.parryable = true
      back.reflected = true
      back.power = power
      back.fly = Math.round(back.fly / REFLECT_SPEED)
      back.parryMs = PARRY_WINDOW_MS
      this.flying.push({ caster: side, target: f.caster, el: f.el, shape: f.shape, landAt: now + back.fly, bolt: back, power, castPower: f.castPower, reflects: reflects + 1, burst: f.burst })
      if (!multi) this.float(side, 'Parried!', '#ffffff', now)
      this.note(side, 'Parried!', `${f.bolt.name} sent back at ${Math.round(power * 100)}%${parryPower < 1 ? `, ${Math.round((1 - parryPower) * 100)}% got through` : ''}`, '#ffffff', true, now)
      result = 'reflected'
    }
    this.stats[side].parries++
    return result
  }

  /** Part of a parried spell gets through a weak parry: only its direct damage, at `share` of its power, lands
   *  on `side` now. No effects (burn, chill, silence, knock-off, curses...): the parry still won the exchange. */
  private leak(f: { caster: Fid; el: string; shape: string; bolt: Bolt; power?: number; castPower?: number; burst?: number }, side: Fid, share: number, now: number) {
    const dmg = f.burst ?? this.directDamage(f.el, f.shape, side, now)
    if (dmg <= 0) return
    const b = this.bolt(f.caster, side, f.bolt.name, f.bolt.color, 'hit', now, f.el, f.shape)
    b.fly = 0
    b.power = share
    b.landed = true
    this.landScale = (f.power ?? 1) * (f.castPower ?? 1) * share
    this.by = f.caster
    this.hit(side, dmg, chargeInfo(f.el).color, now)
    this.by = null
    this.landScale = 1
  }

  /** A spell's direct hit on `target` (before scaling), without its effects. Kept in step with land(). */
  private directDamage(el: string, shape: string, target: Fid, now: number): number {
    if (el === 'U') return shape === 'blade' ? this.executeDmg(target, now) : 0
    if (el in COMBO_CHARGES) return COMBO_HIT[el] ?? 0
    const p = PUNCHES.indexOf(shape)
    if (p === 0 || p === 1) return PUNCH[el]?.[p] ?? 0
    return SIG_HIT[shape] ?? 0
  }

  /** A thrown spell arrives: damage and effects happen now, in time with its impact animation. */
  private land(caster: Fid, target: Fid, el: string, shape: string, now: number, bolt: Bolt) {
    bolt.landed = true
    this.lastSpellOn[target] = bolt.name
    // Team modes: its target went out while it flew. It goes on to one of their teammates, if any.
    if (this.isOut(target)) {
      const next = this.ids.find((x) => this.team[x] === this.team[target] && !this.isOut(x))
      if (!next) {
        bolt.kind = 'missed'
        return
      }
      target = next
      bolt.to = next
    }
    const color = chargeInfo(el).color


    if (shape === COUNTER || shape === QUICK) {
      // Lands if the target is (still) charged with the element ours beats, however fresh the charge.
      // Dec 4: only an Unholy counterspell stops healing (a Heal charge, or an hourglass still ticking).
      // A combo (mixing or locked) needs a combo counterspell whose two elements beat both of its own.
      const c = this.charge[target]
      const mixed = isMixCounter(el)
      const weak = this.pendingWeak // too weak (under COUNTER_CUTOFF): it lands and does nothing
      const healing = !weak && shape === COUNTER && !mixed && el === 'U' && (c?.el === 'A' || this.ticking.some((t) => t.side === target && t.amount > 0))
      const caught = !weak && (mixed ? !!c?.mix && mixBeats(el, c.mix) : !!c && !c.mix && beats(el, c.el))
      // Fire + Ice also shatters any Advancing Glacier the target has on its way.
      let shattered = false
      // Dec 3: an Unholy counterspell shatters an Aegis: what it stored hits its holder.
      const sh = this.shield[target]
      if (!weak && shape === COUNTER && el === 'U' && sh && sh.until > now) {
        this.shield[target] = null
        shattered = true
        this.float(target, 'Aegis shattered!', color, now)
        this.note(target, 'Aegis shattered!', `took ${sh.stored}`, color, false, now)
        if (sh.stored > 0) this.hit(target, sh.stored, color, now)
      }
      if (!weak && (mixed ? mixBeats(el, COMBO_MIX.glacier) : el === 'F' && shape === COUNTER)) { // Nov 30: a plain Fire counterspell melts it too
        const gs = this.flying.filter((f) => f.caster === target && f.el === 'glacier')
        for (const g of gs) {
          g.bolt.kind = 'missed'
          g.bolt.parried = true
        }
        if (gs.length) {
          shattered = true
          this.flying = this.flying.filter((f) => !gs.includes(f))
          this.float(target, 'Glacier shattered!', color, now)
          this.note(target, 'Glacier shattered!', mixed ? 'Fire + Ice' : 'Fire', color, false, now)
        }
      }
      if (caught || healing) {
        // A readied Execute caught by a counterspell (not a quick interrupt) backfires on its caster.
        if (shape === COUNTER && this.ready[target]?.shape === 'blade') {
          const back = Math.round(this.executeDmg(target, now) / 2)
          this.hit(target, back, ELEMENTS.U.color, now)
          this.note(target, 'Execute backfired!', `took ${back}`, ELEMENTS.U.color, false, now)
        }
        this.ticking = this.ticking.filter((t) => !(t.side === target && t.amount > 0))
        if (shape === COUNTER) {
          // Dec 3: it hits their element, so it drains it (a combo: both of its elements).
          const drained = c ? (c.mix ?? (c.el in COMBO_MIX ? COMBO_MIX[c.el] : c.el in ELEMENTS ? [c.el] : [])) : []
          this.drain(target, drained, COUNTER_DRAIN, now)
          this.silence(target, COUNTER_SILENCE_MS, now, caster)
          this.float(target, 'Countered!', color, now)
          this.note(target, 'Countered!', 'stunned until their next hit', color, false, now)
        } else {
          // Interrupt: their spell fizzles and they're locked out for a moment.
          this.lock(target, INTERRUPT_LOCK_MS, now)
          this.note(target, 'Interrupted!', `spell fizzled, locked ${INTERRUPT_LOCK_MS / 1000} s`, color, false, now)
        }
      } else if (!shattered) {
        bolt.kind = 'missed'
        if (shape === QUICK) {
          // A missed interrupt leaves you open.
          this.lock(caster, WHIFF_MS, now)
          this.note(caster, 'Whiffed!', weak ? `too weak to interrupt, locked ${WHIFF_MS / 1000} s` : `interrupt missed, locked ${WHIFF_MS / 1000} s`, '#999', false, now)
        } else this.float(caster, weak ? 'Too weak to counter' : 'Counter missed', '#999', now)
      }
      return
    }

    if (this.pendingMiss) {
      bolt.kind = 'missed'
      this.float(target, 'Missed (steam)', COMBO_CHARGES.steam.color, now)
      return
    }

    // A spell from whoever stunned them lands: the stun ends (before this spell's own effects, so a
    // second Prison stuns again).
    if (this.stunBy[target] === caster && this.silencedUntil[target] > now) {
      this.silencedUntil[target] = now
      this.stunBy[target] = null
    }

    if (shape === AEGIS_BURST) {
      this.hit(target, this.landBurst ?? 0, color, now)
      return
    }
    if (el === 'A') {
      // Grave (Nov 25): no healing or armor from anything while it lasts; other Angelic spells still work.
      const graved = this.noHealUntil[target] > now
      // On yourself, or (team modes) on a teammate.
      // Low power (landScale) weakens heals too.
      if (shape === 'star') {
        // Cleanse (Nov 25): only at full Angelic power (100%), so spamming heals can't keep you clean.
        // It clears every debuff: burns, chill, static, Doom, Exposed, fog and Grave. Against Grave it clears
        // the Grave but heals nothing (the heal lands while it's still on).
        const cleanse = this.landCastPower >= 1
        if (graved) this.float(target, cleanse ? 'Grave cleared' : 'No healing', COMBO_CHARGES.grave.color, now)
        else {
          this.changeHp(target, Math.round(HEAL * this.landScale), color, now)
          this.blessedUntil[target] = now + BLESS.ms
          this.fxPower[`bless:${target}`] = this.landCastPower
          this.float(target, 'Blessed', color, now)
        }
        if (cleanse) {
        this.ticking = this.ticking.filter((t) => !(t.side === target && t.amount < 0))
        this.chill[target] = null
        this.static[target] = null
        this.doomAt[target] = 0
        this.exposedUntil[target] = 0
        this.soakedUntil[target] = 0
        if ((this.groundedUntil[target] ?? 0) > now) {
          this.rebaseLoss(target, now)
          this.groundedUntil[target] = 0
        }
        this.fogUntil[target] = 0
        this.fogShots[target] = 0
        this.noHealUntil[target] = 0
        }
      }
      else if (shape === 'hourglass') this.ticking.push({ side: target, by: caster, amount: Math.round(REGEN.amount * this.landScale), left: REGEN.ticks, next: now, color })
      else if (shape === 'aegis') {
        // One at a time: a new Aegis only takes once the old one is gone (released, shattered or faded).
        // Under Grave it still goes up, but stores nothing while the Grave lasts.
        if (this.shield[target] && this.shield[target]!.until > now) this.float(target, 'Aegis still up', color, now)
        else {
          this.shield[target] = { cap: Math.round(AEGIS_HP * Math.min(1, this.landScale)), stored: 0, until: now + AEGIS_MS }
          this.float(target, 'Aegis', color, now)
        }
      } else if (shape === 'mirror') {
        this.mirrorUntil[target] = now + MIRROR_MS
        this.float(target, 'Mirror', color, now)
      }
      return
    }

    if (shape === 'veil') {
      this.shroudUntil[target] = now + this.dur(SHROUD_MS, SHROUD_MIN_MS)
      this.float(target, 'Shrouded', color, now)
      return
    }

    // Mirror: a spell that hits directly turns around and flies back at its caster.
    const direct = !(el === 'U' && shape === 'scythe')
    if (direct && this.mirrorUntil[target] > now) {
      this.mirrorUntil[target] = 0
      this.float(target, 'Reflected!', ELEMENTS.A.color, now)
      this.note(target, 'Reflected!', `${spellName(el, shape)} sent back`, ELEMENTS.A.color, true, now)
      const back = this.bolt(target, caster, spellName(el, shape), color, 'hit', now, el, shape)
      this.flying.push({ caster: target, target: caster, el, shape, landAt: now + back.fly, bolt: back })
      bolt.kind = 'missed'
      return
    }

    if (el === 'U') {
      if (shape === 'scythe') {
        this.doomAt[target] = now + DOOM_MS
        this.doomBy[target] = caster
        this.doomScale[target] = this.landScale
        this.float(target, 'Doomed!', color, now)
        this.note(target, 'Doomed!', `throw a spell within ${DOOM_MS / 1000} s`, color, false, now)
      } else if (shape === 'blade') {
        const cursed = this.cursed(target, now)
        this.hit(target, this.executeDmg(target, now), color, now)
        // The tutorial's Slow spell combo watches for this (lob: how slow it was).
        if (cursed) this.note(caster, 'Cursed Execute', `${EXECUTE.cursed} damage`, color, true, now, bolt.lobK)
      }
      return
    }

    if (el in COMBO_CHARGES) {
      this.combo(caster, target, el, color, now)
      return
    }

    const p = PUNCHES.indexOf(shape)
    if (p === 0 || p === 1) {
      // An attack (light or heavy): element damage, plus the element's on-hit effect.
      const dealt = this.hit(target, PUNCH[el][p], color, now)
      if (el === 'F') this.burn(target, BURN[p], 3, color, now)
      if (el === 'W') {
        this.changeHp(caster, Math.floor(dealt / 2), color, now)
        this.soakedUntil[target] = now + SOAK.ms
        this.fxPower[`soak:${target}`] = this.landCastPower
      }
      if (el === 'I') this.chillOn(target, CHILL[p], now, p ? CHILL_HEAVY_MS : CHILL_MS)
      if (el === 'E') this.ground(target, this.dur(p ? GROUNDED_MS.heavy : GROUNDED_MS.light), color, now)
      // Static doesn't chain: a hit while it's still running does damage but doesn't restart it.
      if (el === 'L' && this.landCastPower >= STATIC_CUTOFF && !this.staticAt(target, now)) this.static[target] = { start: now, ...PUNCH_STATIC, count: STATIC_PULSES[p] }
      return
    }

    // Signatures.
    switch (shape) {
      case 'flame': // Meteor: the biggest total damage
        this.hit(target, SIG_HIT.flame, color, now)
        this.burn(target, 18, 5, color, now)
        break
      case 'cage': // Frozen Prison: a short silence on any element
        this.hit(target, SIG_HIT.cage, color, now)
        this.silence(target, this.dur(PRISON_SILENCE_MS, STUN_MIN_MS), now, caster)
        this.chillOn(target, PRISON_CHILL, now, CHILL_HEAVY_MS) // and chilled
        this.float(target, 'Frozen!', color, now)
        break
      case 'zigzag7': // Thunderbolt: a long, tight static rhythm
        this.hit(target, SIG_HIT.zigzag7, color, now)
        if (this.landCastPower >= STATIC_CUTOFF && !this.staticAt(target, now)) this.static[target] = { start: now, ...THUNDERBOLT_STATIC }
        break
      case 'battlements': // Earthquake: huge hit; knocks their charge off only at full Earth power (Nov 25)
        this.hit(target, SIG_HIT.battlements, color, now)
        this.ground(target, this.dur(GROUNDED_MS.quake), color, now)
        if (this.landCastPower < 1) break
        this.charge[target] = null
        this.ready[target] = null
        this.knocked[target]++
        this.note(target, 'Knocked down!', 'Earthquake: re-sign your element', color, false, now)
        this.float(target, 'Knocked down!', color, now)
        break
      case 'spiral': // Tidal Wave: big hit, big heal
        this.hit(target, SIG_HIT.spiral, color, now)
        this.changeHp(caster, Math.round(TIDAL_HEAL * this.landScale), color, now)
        // Dec 3: at TIDAL_WASH_CUTOFF power it also washes away their buffs: Blessed, Regen, Twilight's guard (not Aegis).
        if (this.landCastPower >= TIDAL_WASH_CUTOFF) {
          const had = this.blessedUntil[target] > now || this.guardUntil[target] > now || this.ticking.some((t) => t.side === target && t.amount > 0)
          this.blessedUntil[target] = 0
          this.guardUntil[target] = 0
          this.ticking = this.ticking.filter((t) => !(t.side === target && t.amount > 0))
          if (had) this.float(target, 'Washed away!', color, now)
        }
        break
    }
  }

  /** A combo lands (plans/combos.md). */
  private combo(caster: Fid, target: Fid, el: string, color: string, now: number) {
    switch (el) {
      case 'magma': // a big hit and a long burn
        this.hit(target, MAGMA[0], color, now)
        this.burn(target, MAGMA[1], 10, color, now)
        break
      case 'storm': // 5 s of damaging static; a throw in a pulse fizzles and gets zapped
        this.hit(target, STORM.hit, color, now)
        this.static[target] = { start: now, on: 350, off: 600, count: STORM.count, dmg: Math.round(STORM.pulse * this.landScale), zap: Math.round(STORM.zap * this.landScale), hits: 0, by: caster, soft: this.landCastPower < STATIC_CUTOFF }
        this.float(target, 'Storm!', color, now)
        break
      case 'glacier': // it took GLACIER_MS to get here
        this.hit(target, GLACIER_DMG, color, now)
        break
      case 'twilight': // you take less, they take more
        // Dec 3: full length at any power; the guard and expose % scale instead.
        this.guardUntil[caster] = now + TWILIGHT_MS
        this.exposedUntil[target] = now + TWILIGHT_MS
        this.fxPower[`guard:${caster}`] = this.landCastPower
        this.fxPower[`expose:${target}`] = this.landCastPower
        this.float(target, 'Exposed!', color, now)
        this.float(caster, 'Guarded', color, now)
        break
      case 'steam': // fog: their attacks miss until the misses add up to STEAM_SOAK
        this.hit(target, STEAM_HIT, color, now)
        this.fogUntil[target] = now + STEAM_MS // Dec 3: fixed time; the soak amount scales
        this.fogShots[target] = Math.round(STEAM_SOAK * this.landScale)
        this.float(target, 'Fogged!', color, now)
        break
      case 'thermal': {
        // Hot and cold at once: a hit, then a burn and a chill.
        this.hit(target, THERMAL.hit, color, now)
        this.burn(target, THERMAL.burn, 4, color, now)
        this.chillOn(target, THERMAL.chill, now, THERMAL.chillMs)
        break
      }
      case 'plasma': { // knocks their charge off and drops all their elements' power to PLASMA.cap
        this.hit(target, PLASMA.hit, color, now)
        this.burn(target, PLASMA.burn, 4, color, now)
        // Dec 3: the knockdown needs its two elements to average PLASMA.cutoff; the drop works at any power, scaled.
        if (this.landCastPower >= PLASMA.cutoff) {
          this.charge[target] = null
          this.ready[target] = null
          this.knocked[target]++
        }
        const n = ((1 - PLASMA.cap) * this.landCastPower) / POWER_STEP // a weaker Plasma drops them less
        for (const e of [...Object.keys(ELEMENTS), PARRY_POWER]) if (this.lossOf(target, e, now) < n) this.loss[target][e] = { n, at: now }
        this.note(target, 'Overloaded!', `Plasma: your elements and parry above ${Math.round((1 - n * POWER_STEP) * 100)}% drop to it`, color, false, now)
        this.float(target, 'Overloaded!', color, now)
        break
      }
      case 'sunfire': // a long burn that heals you
        this.hit(target, SUNFIRE[0], color, now)
        this.burn(target, SUNFIRE[1], 12, color, now, true)
        break
      case 'grave': // no healing for a while
        this.hit(target, GRAVE.hit, color, now)
        this.noHealUntil[target] = now + this.dur(GRAVE.ms)
        this.float(target, 'No healing!', color, now)
        break
    }
  }

  /** Split `total` damage over `ticks` ticks (every TICK_MS, starting on the next tick). */
  private burn(target: Fid, total: number, ticks: number, color: string, now: number, leech = false) {
    total = Math.round(total * this.landScale)
    // Whole numbers that add up exactly (e.g. 4 over 3 ticks = 2, 1, 1).
    for (let k = 0; k < ticks; k++) {
      const amount = Math.floor(total / ticks) + (k < total % ticks ? 1 : 0)
      this.ticking.push({ side: target, by: this.by ?? target, amount: -amount, left: 1, next: now + TICK_MS * (k + 1), color, leech })
    }
  }

  /** `side` gives up: the other side wins. */
  forfeit(side: Fid) {
    if (!this.winner) this.winner = other(this.team[side])
  }

  /** Team modes: `id` left the match for good. They're out; their team fights on (and loses if nobody's left). */
  leave(id: Fid, now: number) {
    if (this.winner || this.isOut(id) || !(id in this.hp)) return
    this.hp[id] = 0
    this.knockOut(id, now)
  }

  /** Pause support: push every running timer `ms` into the future. */
  shift(ms: number) {
    for (const s of this.ids) {
      if (this.silencedUntil[s]) this.silencedUntil[s] += ms
      this.fizzledUntil[s] += ms
      this.parryLockUntil[s] += ms
      this.lockedUntil[s] += ms
      this.staggeredUntil[s] += ms
      const c = this.charge[s]
      if (c) {
        c.since += ms
        c.active += ms
      }
      const r = this.ready[s]
      if (r) r.at += ms
      for (const w of Object.values(this.loss[s])) w.at += ms
      const ss = this.strokeStart[s]
      if (ss !== null) this.strokeStart[s] = ss + ms
      const st = this.static[s]
      if (st) st.start += ms
      const ch = this.chill[s]
      if (ch) ch.until += ms
      const sh = this.shield[s]
      if (sh) sh.until += ms
      if (this.mirrorUntil[s]) this.mirrorUntil[s] += ms
      if (this.doomAt[s]) this.doomAt[s] += ms
      if (this.shroudUntil[s]) this.shroudUntil[s] += ms
      for (const t of [this.guardUntil, this.exposedUntil, this.soakedUntil, this.groundedUntil, this.blessedUntil, this.fogUntil, this.noHealUntil]) if (t[s]) t[s] += ms
    }
    for (const t of this.ticking) t.next += ms
    for (const f of this.flying) f.landAt += ms
  }

  /** Advance damage/heal over time. */
  update(now: number) {
    for (const s of this.ids) {
      const r = this.ready[s]
      if (r && now - r.at > READY_LIFE_MS) {
        this.ready[s] = null
        this.note(s, 'Fizzle', `${spellName(r.el, r.shape)} faded (no push)`, '#888', false, now)
        this.fizzle(s, now)
      }
      if (this.doomAt[s] && now >= this.doomAt[s] && !this.winner) {
        this.doomAt[s] = 0
        this.note(s, 'Doom!', `no spell thrown in ${DOOM_MS / 1000} s`, ELEMENTS.U.color, false, now)
        this.by = this.doomBy[s] ?? null
        this.landScale = this.doomScale[s] ?? 1
        this.hit(s, DOOM_DMG, ELEMENTS.U.color, now)
        this.landScale = 1
        this.by = null
      }
      if (this.shield[s] && this.shield[s]!.until <= now) this.shield[s] = null // faded: what it stored is lost
      // Storm: each pulse hurts as it starts.
      const st = this.static[s]
      if (st?.dmg && now >= st.start) {
        const due = Math.min(st.count, Math.floor((now - st.start) / (st.on + st.off)) + 1)
        while ((st.hits ?? 0) < due && !this.winner) {
          st.hits = (st.hits ?? 0) + 1
          this.by = st.by ?? null
          this.changeHp(s, -st.dmg, COMBO_CHARGES.storm.color, now)
          this.by = null
        }
      }
    }
    // Spells land in arrival order (a fast punch can beat a slow signature thrown earlier);
    // a finished match drops whatever is still in the air.
    // Online: a parryable spell lands its target's lag later on the server (see LAG_CAP_MS).
    this.flying.sort((x, y) => x.landAt - y.landAt)
    const due = (f: (typeof this.flying)[number]) => f.landAt + (f.bolt.parryable ? this.lag[f.target] ?? 0 : 0) <= now
    while (!this.winner) {
      const i = this.flying.findIndex(due)
      if (i < 0) break
      const f = this.flying.splice(i, 1)[0]
      if (f.bolt.parryable) this.lastParryable[f.target] = { at: f.landAt }
      this.landScale = (f.power ?? 1) * (f.castPower ?? 1)
      this.landCastPower = f.castPower ?? 1
      this.by = f.caster
      this.pendingMiss = !!f.miss
      this.pendingWeak = !!f.weak
      this.landEl = f.el
      this.landBurst = f.burst ?? null
      this.land(f.caster, f.target, f.el, f.shape, f.landAt, f.bolt)
      this.landBurst = null
      this.pendingMiss = false
      this.pendingWeak = false
      this.by = null
      this.landEl = null
      this.landScale = 1
      this.landCastPower = 1
    }
    if (this.winner) this.flying = []
    for (const t of this.ticking) {
      while (t.left > 0 && now >= t.next && !this.winner) {
        this.by = t.by
        const dealt = this.changeHp(t.side, Math.round(t.amount), t.color, now)
        this.by = null
        if (t.leech && dealt > 0) this.changeHp(t.by, dealt, t.color, now)
        t.left--
        t.next += TICK_MS
      }
    }
    this.ticking = this.ticking.filter((t) => t.left > 0 && !this.winner)
    this.floats = this.floats.filter((f) => now - f.t < 1200)
    this.notes = this.notes.filter((n) => now - n.t < 2000)
    this.bolts = this.bolts.filter((b) => now - b.t < b.fly + 2000) // its flight (5 s for a Glacier), then the impact
  }

  view(now: number): CombatView {
    const chill = (s: Fid) => {
      const c = this.chill[s]
      return c && c.until > now ? Math.round(c.pct * 100) : 0
    }
    const tick = (s: Fid, sign: number) => this.ticking.some((t) => t.side === s && t.left > 0 && Math.sign(t.amount) === sign)
    const per = <T,>(fn: (s: Fid) => T): Record<Fid, T> => Object.fromEntries(this.ids.map((s) => [s, fn(s)]))
    return {
      fighters: this.fighters.map((f) => ({ ...f })),
      aim: { ...this.aimAt },
      hp: { ...this.hp },
      maxHp: { ...this.maxHp },
      silenced: per((s) => Math.max(0, this.silencedUntil[s] - now)),
      static: per((s) => this.staticAt(s, now)),
      chill: per(chill),
      chillMs: per((s) => (chill(s) ? Math.max(0, this.chill[s]!.until - now) : 0)),
      burning: per((s) => tick(s, -1)),
      regen: per((s) => tick(s, 1)),
      knocked: { ...this.knocked },
      charge: per((s) => this.charge[s]?.el ?? null),
      mix: per((s) => [...(this.charge[s]?.mix ?? [])]),
      ready: per((s) => {
        const r = this.ready[s]
        return r && { el: r.el, shape: r.shape }
      }),
      fizzled: per((s) => Math.max(0, this.fizzledUntil[s] - now)),
      staggered: per((s) => Math.max(0, (this.staggeredUntil[s] ?? 0) - now)),
      locked: per((s) => Math.max(0, this.lockedUntil[s] - now)),
      recover: per((s) => Math.max(0, (this.parryLockUntil[s] ?? 0) - now)),
      shield: per((s) => Math.round(this.armor(s, now))),
      aegisStored: per((s) => (this.shield[s] && this.shield[s]!.until > now ? this.shield[s]!.stored : 0)),
      aegisMs: per((s) => (this.shield[s] ? Math.max(0, this.shield[s]!.until - now) : 0)),
      mirror: per((s) => Math.max(0, this.mirrorUntil[s] - now)),
      doom: per((s) => (this.doomAt[s] ? Math.max(0, this.doomAt[s] - now) : 0)),
      shroud: per((s) => Math.max(0, this.shroudUntil[s] - now)),
      guard: per((s) => Math.max(0, this.guardUntil[s] - now)),
      exposed: per((s) => Math.max(0, this.exposedUntil[s] - now)),
      soaked: per((s) => Math.max(0, this.soakedUntil[s] - now)),
      grounded: per((s) => Math.max(0, (this.groundedUntil[s] ?? 0) - now)),
      blessed: per((s) => Math.max(0, this.blessedUntil[s] - now)),
      fog: per((s) => (this.fogShots[s] > 0 ? Math.max(0, this.fogUntil[s] - now) : 0)),
      fogShots: per((s) => (this.fogUntil[s] > now ? this.fogShots[s] : 0)),
      noHeal: per((s) => Math.max(0, this.noHealUntil[s] - now)),
      power: per((s) => Object.fromEntries(Object.keys(this.loss[s]).map((e) => [e, Math.floor(this.powerOf(s, e, now) * 100)] as const).filter(([, p]) => p < 100))),
      storm: per((s) => !!this.static[s]?.dmg && this.staticAt(s, now) !== null),
      glacier: per((s) => {
        const g = this.flying.filter((f) => f.target === s && f.el === 'glacier').map((f) => f.landAt - now)
        return g.length ? Math.max(0, Math.min(...g)) : 0
      }),
      notes: [...this.notes],
      dealt: { ...this.dealt },
      floats: [...this.floats],
      bolts: [...this.bolts],
      over: this.winner,
    }
  }
}

