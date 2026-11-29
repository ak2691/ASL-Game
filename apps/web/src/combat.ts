// Combat rules shared by practice mode (in the browser) and online matches (on the server).
// No DOM, no timers: the caller passes `now` (ms). Design: plans/reactions.md (the why) and
// plans/spell-redesign.md (kits, marks, reactions, numbers).
//
// Where this came from: the first version had castable combos (sign C + two elements + a drawing), a power
// "wear" that weakened spammed elements, chill bonuses and a sign-and-push interrupt. It leaned on memorizing
// combos and on doing math mid-fight. Now: lights leave marks, heavies and signatures set off reactions with
// them, and pips (3 per element) replace wear.
import { COUNTER, ELEMENTS, FORMS, PUNCHES, beats, chargeInfo, isValidSpell, spellName } from './spells'

export { isValidSpell }

export const MAX_HP = 350
const TICK_MS = 500 // burn and regen ticks
export const COUNTER_SILENCE_MS = 3000 // a landed counterspell: silenced until their next hit lands, at most this long
/** A fizzle (failed drawing, or a readied spell that faded) locks all throws this long; the charge goes. */
export const FIZZLE_LOCK_MS = 500
export const READY_LIFE_MS = 3000 // a readied spell fades (and fizzles) if not thrown
// Simple anti-cheat: a drawing only counts if its stroke has been arriving for this long. Stops a
// lag switch from sending charge + drawing + push in one burst (a cast the opponent never saw).
const MIN_DRAW_MS = 100
// Parry (plans/parry.md): a two-hand push in the last V.parryWindow ms of a spell's flight sends it back
// (V.reflect shares); parrying it again after that ends it. A reflection flies 1.5x faster.
// Too early, too late or with nothing coming: staggered (no throws and no parries for PARRY_MISS_MS).
export const PARRY_WINDOW_MS = 75 // a reflected spell's window
const REFLECT_SPEED = 1.5
export const PARRY_MISS_MS = 1000
export const PARRY_HINT_MS = 300 // a missed parry this close to a spell says Too early / Too late
export const PARRY_POWER = 'P' // the parry's own pips (alongside the elements')

/** The numbers (plans/spell-redesign.md section 10; tuned with scripts/style-sim.ts). */
export const V2 = {
  pips: 3, // per element, and for parry
  refillMs: 4000, // one pip comes back this often (per element)
  emptyPower: 0.3, // a cast from an empty element: this much damage, no effects
  markMs: 4000, // every mark, and Doomed
  chainMs: 3000, // a chain ends after this long without a reaction on that target
  chainScale: 0.6, // the second reaction in a chain
  heavyReaction: 0.6, // a heavy detonator sets off this much of the reaction (a signature: all of it)
  punch: { F: [6, 16], I: [5, 14], W: [5, 14], L: [5, 14], E: [8, 20] } as Record<string, [number, number]>,
  waterHeavyHeal: 6,
  sig: { flame: 30, cage: 22, spiral: 24, zigzag7: 26, battlements: 36 } as Record<string, number>,
  tidalHeal: 24,
  prisonSilenceMs: 1000,
  burnTicks: [1, 1, 1, 2, 2, 2, 2, 3], // Burning: 14 over 4 s, growing (every TICK_MS)
  lightningLightFly: 250,
  magma: 40, // burn over 4 s
  thermal: 32,
  shatter: 40,
  plasma: 18,
  extenderHit: 8,
  stormMs: 3000,
  freezeMs: 1200,
  mudMs: 3000,
  hailMs: 2500,
  heal: 25,
  regen: { amount: 7, ticks: 6 }, // 42 over 3 s
  aegis: 35,
  aegisDrain: 4, // armor drains this much per second
  blessedMs: 8000,
  doomDmg: 30,
  shroudMs: 5000,
  execute: { marked: 50, base: 15 },
  hpCost: { scythe: 12, veil: 8, blade: 15 } as Record<string, number>, // Unholy: paid in HP
  parryWindow: 75, // ms before impact, every tier (three 25 ms server ticks)
  chilledRefill: 0.5, // Chilled: pips refill at this speed
  rootedParry: 2, // Rooted: the foe's parry window against their spells is multiplied by this (75 -> 150 ms)
  sigPips: 2, // a signature costs this many pips (lights, heavies and counters 1)
  reflect: [1, 0.5], // a parried spell goes back at this share, then this; one more parry ends it
  suddenDeathMs: 120000, // after this long (0 = never): no more healing, and damage taken is multiplied
  suddenDeathDamage: 1.5,
}
/** Reactions: a heavy or signature of one element landing on another element's mark (either order). */
const REACTION: Record<string, string> = { EF: 'magma', FI: 'thermal', EI: 'shatter', FL: 'plasma', LW: 'storm', IW: 'freeze', EW: 'mudslide', IL: 'hailstorm' }
export const EXTENDERS = ['storm', 'freeze', 'mudslide', 'hailstorm']
export const reactionOf = (a: string, b: string): string | null => (a === b ? null : REACTION[[a, b].sort().join('')] ?? null)
export const REACTION_NAMES: Record<string, string> = { magma: 'Magma', thermal: 'Thermal', shatter: 'Shatter', plasma: 'Plasma', storm: 'Storm', freeze: 'Freeze', mudslide: 'Mudslide', hailstorm: 'Hailstorm' }
export const MARK_NAMES: Record<string, string> = { F: 'Burning', I: 'Chilled', W: 'Soaked', L: 'Static', E: 'Rooted' }

// Static pulse patterns: throws fizzle during "on".
const STATIC_PULSES: [number, number] = [1, 3] // a light's and a heavy's pulse count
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
}

export interface Float {
  id: number
  side: Fid
  text: string
  color: string
  t: number
}

type Tier = 'light' | 'heavy' | 'signature'
/** How long a thrown spell flies before it lands (its effects apply on landing). */
export const FLY_MS = { light: 320, heavy: 700, signature: 850 }
const tierOf = (el: string, shape: string): Tier => {
  const p = PUNCHES.indexOf(shape)
  return p === 0 ? 'light' : p === 1 || shape === COUNTER || el === 'A' || !shape ? 'heavy' : 'signature'
}
/** Counterspells are already hard to land, so they fly faster. */
const flyMs = (shape: string, tier: Tier) => (shape === COUNTER ? 240 : FLY_MS[tier])
/** How long a spell flies before it lands (Duo Tower: a pair times its landings, not its throws). */
export const flightOf = (el: string, shape: string) => flyMs(shape, tierOf(el, shape))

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
  tier: Tier // how big the impact looks
  fly: number // ms in the air
  landed?: boolean // set when it arrives (a counter's result is only known then)
  parryable?: boolean // a spell flying at someone that a parry can send back
  parried?: boolean // sent back (or ended) by a parry before it landed
  reflected?: boolean // this bolt is a parry's reflection (not a fresh throw)
  power?: number // share of its damage (1, or less once reflected or cast from empty)
  parryMs?: number // its parry window (ms before impact)
  t: number
}

interface Ticking {
  mark?: boolean // Burning's ticks (they end with the mark or a cleanse)
  side: Fid // who it applies to
  by: Fid // who caused it
  amount: number // negative = damage, positive = heal
  left: number
  next: number
  color: string
}

interface Static {
  start: number
  on: number
  off: number
  count: number
}

interface Flying {
  caster: Fid
  target: Fid
  el: string
  shape: string
  landAt: number
  bolt: Bolt
  power?: number
  reflects?: number
  empty?: boolean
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
  static: Record<Fid, 'on' | 'gap' | null> // a static pattern on that side
  burning: Record<Fid, boolean> // burn ticks still to come
  regen: Record<Fid, boolean> // hourglass heal ticks still to come
  knocked: Record<Fid, number> // counts knock-offs (a change = drop your charge)
  charge: Record<Fid, string | null> // charged element
  ready: Record<Fid, { el: string; shape: string } | null> // readied spell, waiting for a push
  fizzled: Record<Fid, number> // ms of fizzle lockout left (no throws)
  staggered: Record<Fid, number> // ms left of a missed parry's stagger (no parrying)
  locked: Record<Fid, number> // ms left of a lockout (Freeze: no signing, drawing or throwing)
  recover: Record<Fid, number> // ms left of a missed parry's recovery (no throws)
  shield: Record<Fid, number> // Aegis armor left (0 = none)
  doom: Record<Fid, number> // ms until Doom hits (0 = none)
  shroud: Record<Fid, number> // ms of Shroud left (the other side can't see your charge or drawing)
  mark: Record<Fid, { el: string; ms: number; spent?: boolean } | null> // the elemental mark on them, and ms left (spent: Soaked already washed one away)
  rooted: Record<Fid, boolean> // Rooted: spells they throw are easier to parry
  pips: Record<Fid, Record<string, number>> // pips per element (and 'P' parry), whole pips 0..V2.pips
  blessed: Record<Fid, number> // ms of Blessed left
  chain: Record<Fid, number> // reactions in the current chain on them
  noParry: Record<Fid, number> // ms of Hailstorm's no-parry left
  slowed: Record<Fid, number> // ms left in which Mudslide slows their next spell
  notes: Note[]
  dealt: Record<Fid, number> // total damage dealt (the dummy shows this)
  floats: Float[]
  bolts: Bolt[]
  over: Side | null // the winning team
}

/** One fighter's match, counted as it happens (saved with online match results; plans/accounts.md "Profile"). */
export interface FighterStats {
  casts: number // spells thrown (counterspells included)
  byElement: Record<string, number> // casts per element
  bySpell: Record<string, number> // casts per spell name ("Meteor", "Ice", ...)
  fastestMs: number | null // quickest charge-to-throw
  castMsTotal: number // for the average: castMsTotal / casts
  drawings: number // drawings read as a spell (readied)
  fizzles: number // drawings that fizzled (not a spell, wrong for the charge, too fast)
  parries: number // parries that caught a spell (reflected or destroyed)
  parryMisses: number
  silences: number // silences you landed (counterspells, Frozen Prison)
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
  hp: Record<Fid, number> = {}
  notes: Note[] = []
  floats: Float[] = []
  bolts: Bolt[] = []
  winner: Side | null = null
  private lastSpellOn: Record<Fid, string> = {} // the last spell that landed on each fighter
  private fighters: FighterSpec[]
  private ids: Fid[]
  private team: Record<Fid, Side> = {}
  private maxHp: Record<Fid, number> = {}
  private silencedUntil: Record<Fid, number> = {}
  private stunBy: Record<Fid, Fid | null> = {} // who silenced them (their next hit ends it)
  private fizzledUntil: Record<Fid, number> = {}
  private lockedUntil: Record<Fid, number> = {} // Freeze: no signing, drawing or throwing
  private parryLockUntil: Record<Fid, number> = {} // after a missed parry: no throws until then
  // active = last drawing/charging activity; since = when charged
  private charge: Record<Fid, { el: string; since: number; active: number } | null> = {}
  private ready: Record<Fid, { el: string; shape: string; at: number } | null> = {}
  private strokeStart: Record<Fid, number | null> = {} // when the current stroke began
  private static: Record<Fid, Static | null> = {}
  private knocked: Record<Fid, number> = {}
  private dealt: Record<Fid, number> = {}
  private shield: Record<Fid, { hp: number; at: number } | null> = {} // armor as of `at` (it drains)
  private doomAt: Record<Fid, number> = {}
  private doomBy: Record<Fid, Fid> = {}
  private shroudUntil: Record<Fid, number> = {}
  private aimAt: Record<Fid, Fid | null> = {} // who each fighter aims at (null = default target)
  private lastHitBy: Record<Fid, Fid | null> = {} // the last enemy that hit them (default target)
  private ticking: Ticking[] = []
  private flying: Flying[] = []
  private staggeredUntil: Record<Fid, number> = {} // a missed parry: no parrying again until then
  private lastParryable: Record<Fid, { at: number }> = {} // the last parryable spell that landed on each side (a late parry)
  private pipState: Record<Fid, Record<string, { n: number; at: number }>> = {} // pips as of `at` (they refill)
  private mark: Record<Fid, { el: string; until: number; by: Fid; spent?: boolean; at: number } | null> = {}
  private blessedUntil: Record<Fid, number> = {}
  private chainOn: Record<Fid, { n: number; at: number; ext: boolean } | null> = {}
  private noParryUntil: Record<Fid, number> = {}
  private slowUntil: Record<Fid, number> = {}
  // The spell landing right now:
  private landScale = 1 // its power (a reflected or empty one hits softer)
  private pendingEmpty = false // cast from an empty element (no effects)
  private pendingWeak = false // a counterspell cast from an empty element (it does nothing)
  private landTier: Tier = 'heavy'
  private by: Fid | null = null // who caused the damage being dealt right now
  private startAt: number | null = null // the first update (sudden death counts from here)
  private sdOn: boolean // false: never (training)
  private nextId = 0

  /** 1v1: `dummy`: the enemy can't be hurt (training dummy, infinite health). `trainee`: nor can you.
   *  Team modes: pass `fighters` (each with its own team and max HP). `suddenDeath: false` for training. */
  constructor(opts: { dummy?: boolean; trainee?: boolean; fighters?: FighterSpec[]; suddenDeath?: boolean } = {}) {
    this.sdOn = opts.suddenDeath ?? true
    this.fighters = opts.fighters ?? [
      { id: 'player', team: 'player', maxHp: opts.trainee ? Infinity : MAX_HP },
      { id: 'enemy', team: 'enemy', maxHp: opts.dummy ? Infinity : MAX_HP },
    ]
    this.ids = this.fighters.map((f) => f.id)
    for (const f of this.fighters) {
      const id = f.id
      this.team[id] = f.team
      this.maxHp[id] = f.maxHp
      this.hp[id] = f.maxHp
      this.stats[id] = newStats()
      for (const t of [this.silencedUntil, this.fizzledUntil, this.parryLockUntil, this.lockedUntil, this.knocked, this.dealt, this.doomAt, this.shroudUntil, this.staggeredUntil, this.blessedUntil, this.noParryUntil, this.slowUntil]) t[id] = 0
      for (const t of [this.stunBy, this.charge, this.ready, this.strokeStart, this.static, this.shield, this.aimAt, this.lastHitBy, this.mark, this.chainOn] as Record<Fid, unknown>[]) t[id] = null
      this.pipState[id] = {}
    }
  }

  /** Sudden death: the fight has gone on long enough that healing stops and damage grows. */
  suddenDeath(now: number) {
    return this.sdOn && V2.suddenDeathMs > 0 && this.startAt !== null && now - this.startAt >= V2.suddenDeathMs
  }

  // ---- Pips ----
  /** Pips `side` has for `el` right now, with refill progress (e.g. 1.5 = one pip and halfway to the next). */
  pipsOf(side: Fid, el: string, now: number) {
    const p = this.pipState[side]?.[el]
    if (!p) return V2.pips
    // Chilled: the stretch of time under it refills slower.
    const m = this.mark[side]
    const chill = m?.el === 'I' ? Math.max(0, Math.min(now, m.until) - Math.max(p.at, m.at)) : 0
    return Math.min(V2.pips, p.n + (now - p.at - chill * (1 - V2.chilledRefill)) / V2.refillMs)
  }
  /** The power `side`'s next spell of `el` would have: 1 with a pip, V2.emptyPower without. */
  powerOf(side: Fid, el: string, now: number) {
    return this.pipsOf(side, el, now) >= 1 ? 1 : V2.emptyPower
  }
  /** Spend `n` pips of `el`; returns whether there were enough (a cast from empty still spends the refill progress). */
  private spendPip(side: Fid, el: string, now: number, n = 1) {
    const cur = this.pipsOf(side, el, now)
    this.pipState[side][el] = { n: Math.max(0, cur - n), at: now }
    return cur >= n
  }
  /** Lock in every pip's refill so far (before Chilled starts or ends, which changes the speed). */
  private settlePips(side: Fid, now: number) {
    for (const el of Object.keys(this.pipState[side] ?? {})) this.pipState[side][el] = { n: this.pipsOf(side, el, now), at: now }
  }

  // ---- Marks and reactions ----
  /** Practice (tutorial): put mark `el` on `target` as if `by` had landed a light. */
  practiceMark(target: Fid, el: string, now: number, by: Fid = 'player') {
    if (!this.winner) this.putMark(target, el, by, now)
  }
  /** The elemental mark on `side` right now (null if none or faded). */
  markOn(side: Fid, now: number) {
    const m = this.mark[side]
    return m && m.until > now ? m : null
  }
  /** Soaked: the next mark `side` would leave is washed away (once; the Soaked mark itself stays for reactions).
   *  Returns true if it blocked this one. */
  private soaked(side: Fid, now: number) {
    const m = this.markOn(side, now)
    if (m?.el !== 'W' || m.spent) return false
    m.spent = true
    this.float(side, 'Washed away', ELEMENTS.W.color, now)
    return true
  }
  /** Remove `side`'s mark and whatever it was doing (Burning's ticks, Static's pulses, Chilled's slow refill). */
  private endMark(side: Fid, now: number) {
    const m = this.mark[side]
    if (!m) return
    if (m.el === 'I') this.settlePips(side, now)
    if (m.el === 'F') this.ticking = this.ticking.filter((t) => !(t.side === side && t.mark))
    if (m.el === 'L') this.static[side] = null
    this.mark[side] = null
  }
  /** Put mark `el` on `target` (replacing any), with its effect. `pulses`: Static's count. `double`: Meteor's bigger burn. */
  private putMark(target: Fid, el: string, by: Fid, now: number, pulses = 1, double = false, tight = false) {
    this.endMark(target, now)
    if (el === 'I') this.settlePips(target, now)
    this.mark[target] = { el, until: now + V2.markMs, by, at: now }
    const color = ELEMENTS[el].color
    if (el === 'F') V2.burnTicks.forEach((a, k) => this.ticking.push({ side: target, by, amount: -a * (double ? 2 : 1), left: 1, next: now + TICK_MS * (k + 1), color, mark: true }))
    if (el === 'L') this.static[target] = { start: now, ...(tight ? THUNDERBOLT_STATIC : PUNCH_STATIC), count: tight ? THUNDERBOLT_STATIC.count : pulses }
    this.float(target, MARK_NAMES[el], color, now)
  }

  /** A spell of `el` lands on `target`: it marks them, or sets off a reaction with their mark.
   *  Lights only mark an unmarked target; heavies and signatures react, refresh (same element) or replace. */
  private markOrReact(caster: Fid, target: Fid, el: string, tier: Tier, now: number, pulses = 1) {
    const m = this.markOn(target, now)
    if (m && tier !== 'light') {
      const r = reactionOf(m.el, el)
      if (r) return this.react(target, r, tier, now)
    }
    if (m && tier === 'light') return
    if (this.soaked(caster, now)) return // Soaked: the next mark they'd leave washes away
    this.putMark(target, el, caster, now, pulses)
  }

  /** A reaction on `target`: uses up their mark, then hits (scaled by the detonator and the chain). */
  private react(target: Fid, r: string, tier: Tier, now: number) {
    this.endMark(target, now)
    const name = REACTION_NAMES[r]
    const color = '#ffffff'
    // Blessed (Aegis) fizzles the next reaction on them; Shatter breaks it instead.
    if (r !== 'shatter' && this.blessedUntil[target] > now) {
      this.blessedUntil[target] = 0
      this.float(target, `${name} fizzled (Blessed)`, ELEMENTS.A.color, now)
      this.note(target, 'Blessed!', `${name} fizzled`, ELEMENTS.A.color, true, now)
      return
    }
    let c = this.chainOn[target]
    if (!c || now - c.at > V2.chainMs) c = { n: 0, at: now, ext: false }
    const ext = EXTENDERS.includes(r)
    const extUsed = ext && c.ext
    const scale = (tier === 'signature' ? 1 : V2.heavyReaction) * (c.n === 0 ? 1 : V2.chainScale)
    this.chainOn[target] = { n: c.n + 1, at: now, ext: c.ext || ext }
    const amt = (x: number) => Math.round(x * scale)
    const ms = (x: number) => Math.round(x * (tier === 'signature' ? 1 : 2 / 3))
    this.float(target, `${name}!`, color, now)
    this.note(target, `${name}!`, c.n ? `chain ${c.n + 1}` : 'reaction', color, false, now)
    switch (r) {
      case 'magma':
        this.burn(target, amt(V2.magma), 8, ELEMENTS.F.color, now)
        break
      case 'thermal':
        this.hit(target, amt(V2.thermal), color, now)
        break
      case 'shatter':
        if (this.shield[target] || this.blessedUntil[target] > now) this.float(target, 'Shattered!', color, now)
        this.shield[target] = null
        this.blessedUntil[target] = 0
        this.hit(target, amt(V2.shatter), color, now)
        break
      case 'plasma': {
        // Stand-in effect for now: knocks their charge off and empties that element.
        this.hit(target, amt(V2.plasma), color, now)
        const el = this.charge[target]?.el ?? this.ready[target]?.el
        if (el && el in ELEMENTS) this.pipState[target][el] = { n: 0, at: now }
        this.charge[target] = null
        this.ready[target] = null
        this.knocked[target]++
        break
      }
      default: {
        // Extenders: a small hit and a window (only one window per chain).
        this.hit(target, amt(V2.extenderHit), color, now)
        if (extUsed) {
          this.note(target, name, 'no second extender in a chain', color, false, now)
          break
        }
        if (r === 'storm') this.static[target] = { start: now, on: 500, off: 600, count: Math.ceil(ms(V2.stormMs) / 1100) }
        if (r === 'freeze') this.lock(target, ms(V2.freezeMs), now)
        if (r === 'mudslide') this.slowUntil[target] = now + ms(V2.mudMs)
        if (r === 'hailstorm') {
          this.noParryUntil[target] = now + ms(V2.hailMs)
          this.static[target] = { start: now, ...PUNCH_STATIC, count: Math.ceil(ms(V2.hailMs) / 1500) }
        }
      }
    }
  }

  // ---- Fighters and targets ----
  /** Out of the fight (no HP left). Out fighters can't act or be targeted. */
  isOut(id: Fid) {
    return this.hp[id] <= 0
  }
  teamOf(id: Fid): Side {
    return this.team[id]
  }
  /** Everyone in the fight (the server's ids), without building a whole view. */
  get roster(): readonly FighterSpec[] {
    return this.fighters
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
    // Shroud: on a teammate you aim at, else on yourself.
    if (shape === 'veil') return a && a !== id && this.team[a] === this.team[id] && !this.isOut(a) ? a : id
    if (el === 'A' && shape !== COUNTER) {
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
  /** Set who `id` aims at (null = their default target). */
  aim(id: Fid, target: Fid | null) {
    this.aimAt[id] = target
  }

  private bolt(by: Fid, to: Fid, name: string, color: string, kind: Bolt['kind'], now: number, el = '', shape = '') {
    const tier = tierOf(el, shape)
    const b: Bolt = { id: this.nextId++, from: this.team[by], by, to, name, color, kind, el, shape, tier, fly: flyMs(shape, tier), t: now }
    this.bolts.push(b)
    return b
  }
  private note(side: Fid, name: string, detail: string, color: string, ok: boolean, now: number) {
    this.notes.push({ id: this.nextId++, side, name, detail, color, ok, t: now })
  }
  private float(side: Fid, text: string, color: string, now: number) {
    this.floats.push({ id: this.nextId++, side, text, color, t: now })
  }

  /** Change HP; returns the HP actually lost (negative for a heal). */
  private changeHp(side: Fid, delta: number, color: string, now: number): number {
    if (this.winner || delta === 0 || this.isOut(side)) return 0
    if (delta > 0 && (this.doomAt[side] > now || this.suddenDeath(now))) {
      this.float(side, 'No healing', ELEMENTS.U.color, now)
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
      this.stats[side].taken -= moved
      if (by && this.stats[by] && this.team[by] !== this.team[side]) this.stats[by].dealt -= moved
    } else if (moved > 0) this.stats[side].healed += moved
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

  /** A direct hit on `target` (scaled by the landing spell's power and sudden death; armor soaks it first). */
  private hit(target: Fid, amount: number, color: string, now: number): number {
    amount = Math.round(amount * this.landScale * (this.suddenDeath(now) ? V2.suddenDeathDamage : 1))
    const armor = this.armor(target, now)
    if (armor > 0 && amount > 0) {
      const soak = Math.min(Math.floor(armor), amount)
      amount -= soak
      this.shield[target] = armor - soak >= 1 ? { hp: armor - soak, at: now } : null
      this.float(target, `Blocked ${soak}`, ELEMENTS.A.color, now)
    }
    return Math.max(0, this.changeHp(target, -amount, color, now))
  }

  /** A mark or Doom on `side` right now (Execute cashes these in). */
  cursed(side: Fid, now: number) {
    return !!this.markOn(side, now) || this.doomAt[side] > now
  }
  /** Aegis armor left on `side` (it drains over time). */
  private armor(side: Fid, now: number) {
    const sh = this.shield[side]
    return sh ? Math.max(0, sh.hp - (V2.aegisDrain * (now - sh.at)) / 1000) : 0
  }

  /** Freeze: no signing, drawing or throwing. */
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
    this.stats[side].fizzles++
    this.fizzledUntil[side] = now + FIZZLE_LOCK_MS
    this.charge[side] = null
  }
  /** Shroud is up on this side (its charge and drawing stay hidden). */
  shrouded(side: Fid, now: number) {
    return this.shroudUntil[side] > now
  }

  // ---- Inputs: what a fighter's browser recognized -------------------------------------------

  /** A held letter was recognized as an element. Returns true if it (newly) charged. */
  sign(side: Fid, el: string, now: number): boolean {
    if (this.winner || this.isOut(side) || !ELEMENTS[el] || this.isSilenced(side, now) || this.isLocked(side, now) || this.ready[side]) return false
    const c = this.charge[side]
    if (c?.el === el) {
      c.active = now
      return false
    }
    this.charge[side] = { el, since: now, active: now }
    return true
  }
  /** An open hand held while charged (nothing drawn or readied): drop the charge. Returns true if it did. */
  uncharge(side: Fid): boolean {
    if (!this.charge[side] || this.ready[side] || this.strokeStart[side] !== null) return false
    this.charge[side] = null
    return true
  }
  /** Drop whatever `side` has going (charge, drawing, readied spell), with no penalty. For a
   *  training dummy whose attacks were switched off mid-cast. */
  clearCast(side: Fid) {
    this.charge[side] = null
    this.ready[side] = null
    this.strokeStart[side] = null
  }
  /** The charged element right now. */
  chargeOf(side: Fid) {
    return this.charge[side]?.el ?? null
  }
  /** A stroke is being drawn: keeps the charge alive. Drawing while a spell is readied abandons it
   *  (a fizzle). Returns true if a readied spell was dropped. */
  drawing(side: Fid, now: number): boolean {
    if (this.isOut(side) || this.isLocked(side, now)) return false
    const c = this.charge[side]
    if (c) c.active = now
    this.strokeStart[side] ??= now
    const r = this.ready[side]
    if (!r) return false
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
    if (shape && c && isValidSpell(c.el, shape)) {
      this.ready[side] = { el: c.el, shape, at: now }
      this.stats[side].drawings++
      return { el: c.el, shape }
    }
    if (shape && !c) this.note(side, 'Fizzle', 'No element charged', '#888', false, now)
    else if (shape && c) this.note(side, 'Fizzle', `${chargeInfo(c.el).name} can't use ${FORMS[shape] ?? shape}`, '#888', false, now)
    this.fizzle(side, now)
    return null
  }
  /** When `side`'s current stroke started (null = not drawing). */
  strokeSince(side: Fid): number | null {
    return this.strokeStart[side] ?? null
  }
  /** A stroke too short to count ended (the next stroke starts its own clock). */
  strokeCancelled(side: Fid) {
    this.strokeStart[side] = null
  }

  /** A push toward the camera: throws the readied spell. Returns null if there was nothing to throw. */
  push(side: Fid, now: number): CastResult | null {
    if (this.winner || this.isOut(side)) return null
    if (this.parryLockUntil[side] > now || this.isLocked(side, now)) return null // recovering from a parry, or locked out
    if (this.fizzledUntil[side] > now) {
      this.charge[side] = null // any throw uses up your charge, even one that can't go yet
      return 'fizzled'
    }
    const r = this.ready[side]
    return r ? this.cast(side, r.el, r.shape, now) : null
  }

  /** `caster` throws a spell (or a counterspell). */
  private cast(caster: Fid, el: string, shape: string, now: number): CastResult {
    if (this.winner || !isValidSpell(el, shape)) return 'invalid'
    if (this.isSilenced(caster, now)) return 'silenced'
    if (this.fizzledUntil[caster] > now || this.parryLockUntil[caster] > now || this.isLocked(caster, now)) return 'fizzled'
    if (this.staticAt(caster, now) === 'on') {
      // Static: the throw fizzles. The spell and the charge are lost.
      this.bolt(caster, caster, 'Fizzled', ELEMENTS.L.color, 'fizzle', now, 'L')
      this.note(caster, 'Fizzled (static)', 'Wait for the gap', ELEMENTS.L.color, false, now)
      this.ready[caster] = null
      this.charge[caster] = null
      return 'static'
    }
    const target = this.targetOf(caster, el, shape)
    if (!target) return 'invalid' // nobody left to hit
    // Unholy: forbidden pacts are paid in your own HP (you need more than the cost).
    const hpCost = el === 'U' ? V2.hpCost[shape] ?? 0 : 0
    if (hpCost && this.maxHp[caster] !== Infinity) {
      if (this.hp[caster] <= hpCost) {
        this.note(caster, 'Not enough HP', `${spellName(el, shape)} costs ${hpCost}`, ELEMENTS.U.color, false, now)
        return 'invalid'
      }
      this.hp[caster] -= hpCost
      this.float(caster, `-${hpCost}`, ELEMENTS.U.color, now)
    }
    const color = chargeInfo(el).color
    const st = this.stats[caster]
    const since = this.charge[caster]?.since
    st.casts++
    bump(st.byElement, el)
    bump(st.bySpell, spellName(el, shape))
    if (since !== undefined) {
      st.castMsTotal += now - since
      st.fastestMs = Math.min(st.fastestMs ?? Infinity, now - since)
    }
    this.charge[caster] = null // throwing uses up your charge
    this.ready[caster] = null
    this.note(caster, spellName(el, shape), FORMS[shape] ?? '', color, true, now)
    const self = (el === 'A' && shape !== COUNTER) || shape === 'veil' // spells on yourself (Angelic, and Shroud); an Angelic counterspell flies
    const kind = shape === COUNTER ? 'counter' : self ? 'heal' : 'hit'
    const bolt = this.bolt(caster, target, spellName(el, shape), color, kind, now, el, shape)
    if (el === 'L' && shape === 'line') bolt.fly = V2.lightningLightFly
    // Mudslide: their next spell flies at half speed.
    if (!self && this.slowUntil[caster] > now) {
      bolt.fly *= 2
      this.slowUntil[caster] = 0
    }
    const landAt = self ? now : now + bolt.fly
    if (kind === 'hit') bolt.parryable = true
    // Pips: lights, heavies and counters cost one, signatures two (Unholy pays HP instead). From empty: weak, no effects.
    const empty = el !== 'U' && !this.spendPip(caster, el, now, bolt.tier === 'signature' ? V2.sigPips : 1)
    if (empty && kind !== 'counter') bolt.power = V2.emptyPower
    // Thermal: a Fire or Ice heavy or signature on the other's mark can't be parried.
    const m = this.markOn(target, now)
    if (kind === 'hit' && shape !== 'line' && m && reactionOf(m.el, el) === 'thermal') bolt.parryable = false
    // Doom: any spell cast with a pip lifts it.
    if (this.doomAt[caster]) {
      if (!empty) {
        this.doomAt[caster] = 0
        this.float(caster, 'Doom lifted', ELEMENTS.U.color, now)
      } else this.float(caster, 'Too weak to lift Doom', ELEMENTS.U.color, now)
    }
    // Rooted: the foe's parry window against this spell is wider.
    if (bolt.parryable) bolt.parryMs = V2.parryWindow * (this.markOn(caster, now)?.el === 'E' ? V2.rootedParry : 1)
    this.flying.push({ caster, target, el, shape, landAt, bolt, power: empty && kind !== 'counter' ? V2.emptyPower : 1, empty })
    this.update(now)
    return 'ok'
  }

  /** A missed parry within PARRY_HINT_MS of a spell: "Too early, " or "Too late, " ('' if not close). */
  private parryOff(side: Fid, now: number): string {
    const next = this.flying.filter((x) => x.target === side && x.caster !== side && x.bolt.parryable).sort((a, b) => a.landAt - b.landAt)[0]
    const early = next ? next.landAt - now - (next.bolt.parryMs ?? V2.parryWindow) : Infinity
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
    if (this.noParryUntil[side] > now) {
      this.float(side, 'Frozen: no parry', ELEMENTS.I.color, now)
      return null
    }
    this.update(now) // anything already due lands first
    // Committing to a parry gives up your own cast: the readied spell and the charge are gone, hit or miss.
    if (this.ready[side] || this.charge[side]) {
      const r = this.ready[side]
      if (r) this.note(side, 'Spell dropped', `${spellName(r.el, r.shape)} lost to the parry`, '#888', false, now)
      this.ready[side] = null
      this.charge[side] = null
      this.strokeStart[side] = null
    }
    // Every parryable spell flying at `side` inside its window right now (one push parries them all).
    const window = (b: Bolt) => (b.reflected ? PARRY_WINDOW_MS : b.parryMs ?? V2.parryWindow)
    const caught = this.flying.filter((x) => x.target === side && x.caster !== side && x.bolt.parryable && x.landAt - now <= window(x.bolt)).sort((a, b) => a.landAt - b.landAt)
    if (!caught.length) {
      this.parryLockUntil[side] = Math.max(this.parryLockUntil[side], now + PARRY_MISS_MS)
      this.staggeredUntil[side] = now + PARRY_MISS_MS
      this.spendPip(side, PARRY_POWER, now) // every push counts, so spamming it costs you
      this.float(side, 'Parry missed', '#999', now)
      this.note(side, 'Parry missed', `${this.parryOff(side, now)}staggered ${PARRY_MISS_MS / 1000} s`, '#999', false, now)
      this.stats[side].parryMisses++
      return 'missed'
    }
    const parryPower = this.spendPip(side, PARRY_POWER, now) ? 1 : V2.emptyPower
    let result: 'reflected' | 'ended' = 'ended'
    for (const f of caught) {
      this.flying = this.flying.filter((x) => x !== f)
      f.bolt.kind = 'missed'
      f.bolt.parried = true
      // A parry from empty lets most of it through.
      if (parryPower < 1) this.leak(f, side, 1 - parryPower, now)
      if (this.winner) return null // what got through ended it
      const reflects = f.reflects ?? 0
      if (reflects >= V2.reflect.length) {
        this.float(side, 'Destroyed!', '#ffffff', now)
        this.note(side, 'Destroyed!', `${f.bolt.name} broke apart`, '#ffffff', true, now)
        continue
      }
      const power = V2.reflect[reflects] * parryPower
      const back = this.bolt(side, f.caster, f.bolt.name, f.bolt.color, 'hit', now, f.el, f.shape)
      back.parryable = true
      back.reflected = true
      back.power = power
      back.fly = Math.round(back.fly / REFLECT_SPEED)
      back.parryMs = PARRY_WINDOW_MS
      this.flying.push({ caster: side, target: f.caster, el: f.el, shape: f.shape, landAt: now + back.fly, bolt: back, power: power * (f.power ?? 1), reflects: reflects + 1, empty: f.empty })
      this.float(side, 'Reflected!', '#ffffff', now)
      this.note(side, 'Reflected!', `${f.bolt.name} sent back at ${Math.round(power * 100)}%${parryPower < 1 ? `, ${Math.round((1 - parryPower) * 100)}% got through` : ''}`, '#ffffff', true, now)
      result = 'reflected'
    }
    this.stats[side].parries++
    return result
  }

  /** Part of a parried spell gets through a weak parry: only its direct damage, at `share` of its power. */
  private leak(f: Flying, side: Fid, share: number, now: number) {
    const dmg = this.directDamage(f.el, f.shape, side, now)
    if (dmg <= 0) return
    const b = this.bolt(f.caster, side, f.bolt.name, f.bolt.color, 'hit', now, f.el, f.shape)
    b.fly = 0
    b.power = share
    b.landed = true
    this.landScale = (f.power ?? 1) * share
    this.by = f.caster
    this.hit(side, dmg, chargeInfo(f.el).color, now)
    this.by = null
    this.landScale = 1
  }

  /** A spell's direct hit on `target` (before scaling), without its effects. Kept in step with land(). */
  private directDamage(el: string, shape: string, target: Fid, now: number): number {
    if (el === 'U') return shape === 'blade' ? (this.cursed(target, now) ? V2.execute.marked : V2.execute.base) : 0
    const q = PUNCHES.indexOf(shape)
    if (q === 0 || q === 1) return V2.punch[el]?.[q] ?? 0
    return V2.sig[shape] ?? 0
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
    const fx = !this.pendingEmpty // an empty element's spell only does its (weak) damage
    if (shape === COUNTER) {
      // Lands if the target is charged with (or has readied) the element ours beats. Any counter stops healing.
      const c = this.charge[target]
      const r = this.ready[target]
      const theirs = c?.el ?? r?.el
      const weak = this.pendingWeak
      const healing = !weak && (theirs === 'A' || this.ticking.some((t) => t.side === target && t.amount > 0))
      const caught = !weak && !!theirs && beats(el, theirs)
      if (caught || healing) {
        if (r?.shape === 'blade') {
          const back = Math.round((this.cursed(target, now) ? V2.execute.marked : V2.execute.base) / 2)
          this.hit(target, back, ELEMENTS.U.color, now)
          this.note(target, 'Execute backfired!', `took ${back}`, ELEMENTS.U.color, false, now)
        }
        this.ticking = this.ticking.filter((t) => !(t.side === target && t.amount > 0))
        this.silence(target, COUNTER_SILENCE_MS, now, caster)
        this.float(target, 'Countered!', color, now)
        this.note(target, 'Countered!', 'silenced until their next hit', color, false, now)
        // A landed counter leaves its element's mark (an unmarked target only): the punisher's opener.
        if (el in MARK_NAMES && !this.markOn(target, now) && !this.soaked(caster, now)) this.putMark(target, el, caster, now)
      } else {
        bolt.kind = 'missed'
        this.float(caster, weak ? 'Too weak to counter' : 'Counter missed', '#999', now)
      }
      return
    }

    // A spell from whoever silenced them lands: the silence ends (before this spell's own effects).
    if (this.stunBy[target] === caster && this.silencedUntil[target] > now) {
      this.silencedUntil[target] = now
      this.stunBy[target] = null
    }

    if (el === 'A') {
      if (shape === 'star') {
        // Heal, then cleanse (with a pip): the mark, Doom, static, Hailstorm and Mudslide.
        this.changeHp(target, Math.round(V2.heal * this.landScale), color, now)
        if (fx) {
          this.endMark(target, now)
          this.ticking = this.ticking.filter((t) => !(t.side === target && t.amount < 0))
          this.static[target] = null
          if (this.doomAt[target]) this.float(target, 'Doom cleansed', color, now)
          this.doomAt[target] = 0
          this.noParryUntil[target] = 0
          this.slowUntil[target] = 0
        }
      } else if (shape === 'hourglass') {
        this.ticking.push({ side: target, by: caster, amount: Math.round(V2.regen.amount * this.landScale), left: V2.regen.ticks, next: now, color })
      } else if (shape === 'aegis') {
        if (this.armor(target, now) > 0) this.float(target, 'Armor still up', color, now)
        else {
          this.shield[target] = { hp: Math.round(V2.aegis * this.landScale), at: now }
          if (fx) this.blessedUntil[target] = now + V2.blessedMs
          this.float(target, fx ? 'Aegis + Blessed' : 'Aegis', color, now)
        }
      }
      return
    }

    if (shape === 'veil') {
      this.shroudUntil[target] = now + V2.shroudMs
      this.float(target, 'Shrouded', color, now)
      return
    }

    if (el === 'U') {
      if (shape === 'scythe') {
        this.doomAt[target] = now + V2.markMs
        this.doomBy[target] = caster
        this.float(target, 'Doomed!', color, now)
        this.note(target, 'Doomed!', `land a spell within ${V2.markMs / 1000} s; no healing`, color, false, now)
      } else if (shape === 'blade') {
        // Execute: the wildcard detonator. Uses up any mark (elemental first, else Doom) for a big hit.
        const m = this.markOn(target, now)
        const doomed = this.doomAt[target] > now
        if ((m || doomed) && this.blessedUntil[target] > now) {
          this.blessedUntil[target] = 0
          if (m) this.endMark(target, now)
          else this.doomAt[target] = 0
          this.float(target, 'Execute fizzled (Blessed)', ELEMENTS.A.color, now)
          return
        }
        if (m) this.endMark(target, now)
        else if (doomed) this.doomAt[target] = 0
        this.hit(target, m || doomed ? V2.execute.marked : V2.execute.base, color, now)
      }
      return
    }

    const p = PUNCHES.indexOf(shape)
    const tier = this.landTier
    if (p === 0 || p === 1) {
      this.hit(target, V2.punch[el]?.[p] ?? 0, color, now)
      if (el === 'W' && p === 1 && fx) this.changeHp(caster, Math.round(V2.waterHeavyHeal * this.landScale), color, now)
      if (fx) this.markOrReact(caster, target, el, tier, now, STATIC_PULSES[p])
      return
    }

    // Signatures: a big hit plus a verb.
    this.hit(target, V2.sig[shape] ?? 0, color, now)
    if (!fx) return
    const m = this.markOn(target, now)
    switch (shape) {
      case 'flame': // Meteor: on Burning, the burn doubles and refreshes (extend); otherwise it marks or reacts
        if (m?.el === 'F') this.putMark(target, 'F', caster, now, 1, true)
        else this.markOrReact(caster, target, 'F', tier, now)
        break
      case 'cage': // Frozen Prison: a short silence, then Chilled (or a reaction)
        this.silence(target, V2.prisonSilenceMs, now, caster)
        this.float(target, 'Frozen!', color, now)
        this.markOrReact(caster, target, 'I', tier, now)
        break
      case 'zigzag7': // Thunderbolt: keeps their current mark from fading (extend); unmarked, a long Static
        if (m) {
          m.until = now + V2.markMs
          this.float(target, `${MARK_NAMES[m.el]} refreshed`, color, now)
        } else if (!this.soaked(caster, now)) this.putMark(target, 'L', caster, now, THUNDERBOLT_STATIC.count, false, true)
        break
      case 'battlements': // Earthquake: knocks their charge off, then Rooted (or a reaction)
        this.charge[target] = null
        this.ready[target] = null
        this.knocked[target]++
        this.float(target, 'Knocked down!', color, now)
        this.markOrReact(caster, target, 'E', tier, now)
        break
      case 'spiral': // Tidal Wave: heals you, and turns their mark into Soaked (convert)
        this.changeHp(caster, Math.round(V2.tidalHeal * this.landScale), color, now)
        if (!this.soaked(caster, now)) this.putMark(target, 'W', caster, now)
        break
    }
  }

  /** Split `total` damage over `ticks` ticks (every TICK_MS, starting on the next tick). */
  private burn(target: Fid, total: number, ticks: number, color: string, now: number) {
    total = Math.round(total * this.landScale)
    // Whole numbers that add up exactly (e.g. 4 over 3 ticks = 2, 1, 1).
    for (let k = 0; k < ticks; k++) {
      const amount = Math.floor(total / ticks) + (k < total % ticks ? 1 : 0)
      this.ticking.push({ side: target, by: this.by ?? target, amount: -amount, left: 1, next: now + TICK_MS * (k + 1), color })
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
    if (this.startAt !== null) this.startAt += ms
    for (const s of this.ids) {
      for (const t of [this.silencedUntil, this.fizzledUntil, this.parryLockUntil, this.lockedUntil, this.staggeredUntil, this.doomAt, this.shroudUntil, this.blessedUntil, this.noParryUntil, this.slowUntil]) if (t[s]) t[s] += ms
      const c = this.charge[s]
      if (c) {
        c.since += ms
        c.active += ms
      }
      const r = this.ready[s]
      if (r) r.at += ms
      const ss = this.strokeStart[s]
      if (ss !== null) this.strokeStart[s] = ss + ms
      const st = this.static[s]
      if (st) st.start += ms
      const sh = this.shield[s]
      if (sh) sh.at += ms
      for (const p of Object.values(this.pipState[s])) p.at += ms
      const mk = this.mark[s]
      if (mk) {
        mk.until += ms
        mk.at += ms
      }
      const ch = this.chainOn[s]
      if (ch) ch.at += ms
    }
    for (const t of this.ticking) t.next += ms
    for (const f of this.flying) f.landAt += ms
  }

  /** Advance time: readied spells fade, Doom hits, marks fade, spells land, burns and heals tick. */
  update(now: number) {
    this.startAt ??= now
    for (const s of this.ids) {
      const r = this.ready[s]
      if (r && now - r.at > READY_LIFE_MS) {
        this.ready[s] = null
        this.note(s, 'Fizzle', `${spellName(r.el, r.shape)} faded (no push)`, '#888', false, now)
        this.fizzle(s, now)
      }
      if (this.doomAt[s] && now >= this.doomAt[s] && !this.winner) {
        this.doomAt[s] = 0
        this.note(s, 'Doom!', `no spell thrown in ${V2.markMs / 1000} s`, ELEMENTS.U.color, false, now)
        this.by = this.doomBy[s] ?? null
        this.hit(s, V2.doomDmg, ELEMENTS.U.color, now)
        this.by = null
      }
      const m = this.mark[s]
      if (m && m.until <= now) this.endMark(s, now)
      if (this.shield[s] && this.armor(s, now) < 1) this.shield[s] = null
    }
    // Spells land in arrival order (a fast light can beat a slow signature thrown earlier);
    // a finished match drops whatever is still in the air.
    this.flying.sort((x, y) => x.landAt - y.landAt)
    while (this.flying.length && this.flying[0].landAt <= now && !this.winner) {
      const f = this.flying.shift()!
      if (f.bolt.parryable) this.lastParryable[f.target] = { at: f.landAt }
      this.landScale = f.power ?? 1
      this.by = f.caster
      this.pendingEmpty = !!f.empty
      this.pendingWeak = !!f.empty && f.shape === COUNTER
      this.landTier = f.bolt.tier
      this.land(f.caster, f.target, f.el, f.shape, f.landAt, f.bolt)
      this.pendingEmpty = false
      this.pendingWeak = false
      this.by = null
      this.landScale = 1
    }
    if (this.winner) this.flying = []
    for (const t of this.ticking) {
      while (t.left > 0 && now >= t.next && !this.winner) {
        this.by = t.by
        this.changeHp(t.side, Math.round(t.amount), t.color, now)
        this.by = null
        t.left--
        t.next += TICK_MS
      }
    }
    this.ticking = this.ticking.filter((t) => t.left > 0 && !this.winner)
    this.floats = this.floats.filter((f) => now - f.t < 1200)
    this.notes = this.notes.filter((n) => now - n.t < 2000)
    this.bolts = this.bolts.filter((b) => now - b.t < b.fly + 2000) // its flight, then the impact
  }

  view(now: number): CombatView {
    const tick = (s: Fid, sign: number) => this.ticking.some((t) => t.side === s && t.left > 0 && Math.sign(t.amount) === sign)
    const per = <T,>(fn: (s: Fid) => T): Record<Fid, T> => Object.fromEntries(this.ids.map((s) => [s, fn(s)]))
    const left = (t: Record<Fid, number>) => per((s) => Math.max(0, (t[s] ?? 0) - now))
    return {
      fighters: this.fighters.map((f) => ({ ...f })),
      aim: { ...this.aimAt },
      hp: { ...this.hp },
      maxHp: { ...this.maxHp },
      silenced: left(this.silencedUntil),
      static: per((s) => this.staticAt(s, now)),
      burning: per((s) => tick(s, -1)),
      regen: per((s) => tick(s, 1)),
      knocked: { ...this.knocked },
      charge: per((s) => this.charge[s]?.el ?? null),
      ready: per((s) => {
        const r = this.ready[s]
        return r && { el: r.el, shape: r.shape }
      }),
      fizzled: left(this.fizzledUntil),
      staggered: left(this.staggeredUntil),
      locked: left(this.lockedUntil),
      recover: left(this.parryLockUntil),
      shield: per((s) => Math.round(this.armor(s, now))),
      doom: per((s) => (this.doomAt[s] ? Math.max(0, this.doomAt[s] - now) : 0)),
      shroud: left(this.shroudUntil),
      mark: per((s) => {
        const m = this.markOn(s, now)
        return m && { el: m.el, ms: m.until - now, spent: !!m.spent }
      }),
      rooted: per((s) => this.markOn(s, now)?.el === 'E'),
      pips: per((s) => Object.fromEntries([...Object.keys(ELEMENTS).filter((e) => e !== 'U'), PARRY_POWER].map((e) => [e, Math.floor(this.pipsOf(s, e, now))] as const))),
      blessed: left(this.blessedUntil),
      chain: per((s) => {
        const c = this.chainOn[s]
        return c && now - c.at <= V2.chainMs ? c.n : 0
      }),
      noParry: left(this.noParryUntil),
      slowed: left(this.slowUntil),
      notes: [...this.notes],
      dealt: { ...this.dealt },
      floats: [...this.floats],
      bolts: [...this.bolts],
      over: this.winner,
    }
  }
}
