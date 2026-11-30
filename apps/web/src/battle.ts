// Arenas: what the Spells page fights in. Practice = an AI enemy in the browser; online = a real
// opponent through the server (online.ts). Both give the page the same Snapshot to draw.
//
// The practice bots are a placeholder (Nov 29): the old AI (counter reads, feints, habits, combos) was built
// for the first rules and was removed with them. The tower, its characters and their lines stay; the bots
// will be redesigned for marks and reactions (ask the plans/ai-new-spells.md questions first).
import { Combat, PARRY_POWER, reactionOf, type CombatView, type Fid, type Side, flightOf } from './combat'
import { BEATS, SIGNATURE, chargeInfo, spellName } from './spells'
import { samplePath } from './shapePaths'
import { spiralPoints } from './shapes'

export type { Side } from './combat'

export interface Pt01 {
  x: number
  y: number
}

/** The opponent's spell in progress, as you see it. */
export interface OppCast {
  el: string
  name: string | null // known once their spell is ready
  color: string
  phase: 'charge' | 'draw' | 'ready'
  shape?: string // the readied spell's shape (online), for short labels
  points: Pt01[] // their drawing so far, as fractions of `view`
  // The box the points are in: a player's visible camera view (width / height), shown filling your
  // panel the way their camera filled theirs ('cover'); the AI's square box, shown whole ('contain').
  view: { aspect: number; fit: 'cover' | 'contain' }
  progress: number | null // 0..1 through the cast (AI only: a real player has no fixed timing)
}

export interface Snapshot extends CombatView {
  enemyCast: OppCast | null
  running: boolean
  conn?: Record<Fid, 'away' | 'left'> // online: fighters whose player is disconnected (seat held) or gone
  names?: Record<Fid, string> // online: each player's name (shown instead of "You" / "Opponent")
  hint?: string | null // practice intro bots: the element that counters what it's charging
  say?: { key: Bark; n: number; i?: number } | null // practice: something it says (the text lives in Ladder.tsx); n counts up per line
}
/** When a practice opponent talks: at the start, now and then when its habit kicks in, once when it's low, at the end. */
export type Bark = 'start' | 'habit' | 'low' | 'win' | 'lose' | 'partnerLow' // partnerLow: Duo Tower, its partner is low
const BARK_GAP_MS = 15000 // at most one mid-match line this often

export interface Arena {
  update(now: number): Snapshot
  /** What your browser recognized. The fight's rules (combat.ts) decide what it does; online,
   *  that happens on the server only. */
  sign(el: string): void // a held letter that is an element
  stroke(points: Pt01[], aspect: number): void // points added since the last call: fractions of your visible (mirrored) view, which is `aspect` wide / tall
  drew(shape: string | null): void // a finished stroke, as recognized (null = not a spell shape)
  cleared(): void // a stroke too short to count
  push(): void // a push toward the camera
  parry(): void // both hands pushed at once
  uncharge(): void // an open hand held while charged, nothing drawn: drop the charge
  reset?(): void // training dummy: start over
  aim?(target: string | null): void // team fights: who your next throw goes to (null = your default target)
}

// ---- Practice: the tower ---------------------------------------------------------------------
// It casts like a player, slowed down so you can read it: charge (element shown), draw (shape
// traces itself), ready, throw.
export type Difficulty = 'pebble' | 'ember' | 'frost' | 'cleric' | 'hexer' | 'tide' | 'zealot' | 'warden' | 'adept' | 'magus' | 'archmage' | 'lich' | 'ascendant'

/** A tower bot's knobs (placeholder bots: only these are used). */
export interface AiStyle {
  every: number // ms between casts
  speed: number // multiplies charge/draw times (lower = faster)
  ramp?: boolean // gets a little faster as the fight goes on
  healBelow: number // heals when its HP is under this share
  healGap?: number // ms it waits between its own heals (default 6000)
  parry?: number // chance it tries to parry a heavy or signature (always on time when it tries)
  els?: string[] // elements it attacks with (default all 5)
  moves?: Record<string, number> // attack weights over line / h / signature
  magic?: string[] // Angelic/Unholy spells it may cast besides heals
  magicRate?: number // chance a cast is one of them
  hintMs?: number // shows the counter for its charge after this long (undefined = never)
  habitStrength?: number // how often it says a habit line (placeholder)
}
const LHS = { line: 35, h: 45, signature: 20 }
/** The tower, bottom to top: slower and simpler at the bottom, faster with more of the kit at the top. */
export const AI: Record<Difficulty, AiStyle> = {
  pebble: { every: 2600, speed: 1.0, healBelow: 0, els: ['E', 'W', 'F'], moves: { line: 15, h: 80, signature: 5 }, hintMs: 1200 },
  ember: { every: 1300, speed: 0.95, healBelow: 0, els: ['F', 'L', 'I'], moves: LHS, hintMs: 1500 },
  frost: { every: 1400, speed: 0.9, healBelow: 0, els: ['I', 'E', 'F'], moves: LHS },
  cleric: { every: 1330, speed: 0.9, healBelow: 0.45, els: ['W', 'I', 'E'], moves: LHS, magic: ['aegis'], magicRate: 0.15, parry: 0.1 },
  hexer: { every: 1060, speed: 0.85, healBelow: 0, els: ['E', 'L', 'I'], moves: LHS, magic: ['scythe', 'veil', 'blade'], magicRate: 0.3, parry: 0.12 },
  tide: { every: 1080, speed: 0.8, healBelow: 0.3, els: ['W', 'I', 'L'], moves: LHS, magic: ['aegis'], magicRate: 0.2, parry: 0.15 },
  zealot: { every: 980, speed: 0.78, healBelow: 0.25, els: ['F', 'E', 'W'], moves: LHS, magic: ['aegis', 'scythe', 'veil', 'blade'], magicRate: 0.3, parry: 0.18 },
  warden: { every: 1120, speed: 0.75, healBelow: 0.25, magic: ['aegis', 'scythe', 'blade'], magicRate: 0.1, parry: 0.2 },
  adept: { every: 800, speed: 0.68, healBelow: 0.3, magic: ['aegis', 'scythe', 'veil', 'blade'], magicRate: 0.1, parry: 0.22 },
  magus: { every: 760, speed: 0.62, healBelow: 0.33, magic: ['aegis', 'scythe', 'veil', 'blade'], magicRate: 0.12, parry: 0.3 },
  archmage: { every: 650, speed: 0.57, ramp: true, healBelow: 0.36, magic: ['aegis', 'scythe', 'veil', 'blade'], magicRate: 0.2, parry: 0.42 },
  lich: { every: 610, speed: 0.55, ramp: true, healBelow: 0.4, magic: ['aegis', 'scythe', 'veil', 'blade'], magicRate: 0.26, parry: 0.45 },
  ascendant: { every: 500, speed: 0.53, ramp: true, healBelow: 0.4, magic: ['aegis', 'scythe', 'veil', 'blade'], magicRate: 0.3, parry: 0.5 },
}
/** The practice ladder, in order. */
export const LADDER: { id: Difficulty; name: string }[] = [
  { id: 'pebble', name: 'Old Bram' },
  { id: 'ember', name: 'Pip' },
  { id: 'frost', name: 'Miss Hollis' },
  { id: 'cleric', name: 'Brother Alden' },
  { id: 'hexer', name: 'Morwen' },
  { id: 'tide', name: 'Master Ito' },
  { id: 'zealot', name: 'Nyx' },
  { id: 'warden', name: 'Proctor Vell' },
  { id: 'adept', name: 'Rook' },
  { id: 'magus', name: 'Gideon' },
  { id: 'archmage', name: 'Tamsin' },
  { id: 'lich', name: 'Lady Glass' },
  { id: 'ascendant', name: 'The Archwizard' },
]
const ENEMY_JITTER = 0.2 // +/- share of the gap between casts
const CHARGE_MS = 700
const READY_MS = 500
const LETTER_GAP_MS = 100 // the fastest it may sign
// How long a bot or dummy takes to draw each shape: longer shapes take longer, so they're easier to read.
const DRAW_MS: Record<string, number> = {
  line: 800,
  h: 2400,
  star: 1800,
  hourglass: 1800,
  flame: 2500,
  cage: 2000,
  zigzag7: 2200,
  battlements: 2400,
  spiral: 2200,
  circle: 900,
  aegis: 2000,
  scythe: 1800,
  veil: 2000,
  blade: 2400,
}
const ENEMY_ELEMENTS = ['F', 'I', 'W', 'E', 'L']
const ENEMY_MOVES = { line: 40, h: 30, signature: 14 }
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** The element that beats `el` (BEATS maps winner to loser). */
export const beaterOf = (el: string) => Object.keys(BEATS).find((k) => BEATS[k] === el)!

/** Corner points (any box; fitted to 0..1 later) for the straight-line shapes, in drawing order. */
const SHAPE_CORNERS: Record<string, [number, number][]> = {
  line: [[0.15, 0.85], [0.85, 0.15]],
  h: [[0.2, 0.12], [0.2, 0.88], [0.2, 0.5], [0.8, 0.5], [0.8, 0.12], [0.8, 0.88]],
  hourglass: [[0.2, 0.12], [0.8, 0.12], [0.2, 0.88], [0.8, 0.88], [0.2, 0.12]],
  star: Array.from({ length: 6 }, (_, k): [number, number] => {
    const a = -Math.PI / 2 + (k * 4 * Math.PI) / 5
    return [0.5 + 0.4 * Math.cos(a), 0.52 + 0.4 * Math.sin(a)]
  }),
  cage: [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0], [1, 1], [1, 0], [0, 1]],
  zigzag7: [0, 1, 0.25, 1, 0.25, 1, 0.25, 1].map((y, i): [number, number] => [i / 7, y]),
  battlements: [[0, 1], [0, 0.45], [0.2, 0.45], [0.2, 1], [0.4, 1], [0.4, 0.45], [0.6, 0.45], [0.6, 1], [0.8, 1], [0.8, 0.45], [1, 0.45], [1, 1]],
}

/** The shape's path in drawing order, fitted into the 0..1 box (keeping its proportions). */
function rawShape(shape: string): Pt01[] {
  if (shape === 'spiral') return spiralPoints()
  if (shape === 'circle') {
    const pts: Pt01[] = []
    // Null sign: round from the upper right, then the diagonal line through to the lower left.
    for (let i = 0; i <= 48; i++) pts.push({ x: Math.cos(-Math.PI / 4 + (2 * Math.PI * i) / 48), y: Math.sin(-Math.PI / 4 + (2 * Math.PI * i) / 48) })
    for (let i = 1; i <= 16; i++) pts.push({ x: Math.SQRT1_2 - (i / 16) * 2.3 * Math.SQRT1_2, y: -Math.SQRT1_2 + (i / 16) * 2.3 * Math.SQRT1_2 })
    return pts
  }
  const c = SHAPE_CORNERS[shape]
  if (!c) return samplePath(shape) // Angelic and Unholy shapes: along their guide path
  const pts: Pt01[] = []
  for (let i = 1; i < c.length; i++)
    for (let k = 0; k < 16; k++) {
      const t = k / 16
      pts.push({ x: c[i - 1][0] + t * (c[i][0] - c[i - 1][0]), y: c[i - 1][1] + t * (c[i][1] - c[i - 1][1]) })
    }
  const [x, y] = c[c.length - 1]
  pts.push({ x, y })
  return pts
}

export function shapePoints(shape: string): Pt01[] {
  const raw = rawShape(shape)
  const xs = raw.map((p) => p.x)
  const ys = raw.map((p) => p.y)
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)]
  const size = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0) || 1
  const [ox, oy] = [(1 - (Math.max(...xs) - x0) / size) / 2, (1 - (Math.max(...ys) - y0) / size) / 2]
  // A little hand wobble, so it looks drawn rather than printed.
  let dx = 0
  let dy = 0
  return raw.map((p) => {
    dx = 0.8 * dx + (Math.random() - 0.5) * 0.012
    dy = 0.8 * dy + (Math.random() - 0.5) * 0.012
    return { x: 0.1 + 0.8 * ((p.x - x0) / size + ox) + dx, y: 0.1 + 0.8 * ((p.y - y0) / size + oy) + dy }
  })
}

function pick<T>(items: { w: number; v: T }[]) {
  let r = Math.random() * items.reduce((t, m) => t + m.w, 0)
  return (items.find((m) => (r -= m.w) < 0) ?? items[0]).v
}

/** How much a faster opponent speeds up a drawing: fully for simple shapes (line, H, circle), half for the rest. */
const speedFor = (shape: string, speed: number) => (shape === 'line' || shape === 'h' || shape === 'circle' ? speed : lerp(speed, 1, 0.5))

/** Tower drawing times per floor: at the bottom (p = 0) a heavy takes 4 s and a signature ~5.5 s, at the top
 *  (p = 1) 1.2 s and ~2 s, easing down geometrically. `ramp` (< 1) is a top bot speeding up through the fight. */
const AI_DRAW = { heavy: [4000, 1200], signature: [5500, 2000] } as const
const SIG_AVG = 2200 // DRAW_MS average of the signatures and Angelic/Unholy shapes
function aiDrawMs(shape: string, p: number, ramp: number) {
  const ease = ([slow, fast]: readonly [number, number]) => slow * (fast / slow) ** p
  if (shape === 'h') return ease(AI_DRAW.heavy) * ramp
  if (shape === 'line') return (ease(AI_DRAW.heavy) / 3) * ramp
  if (shape === 'circle') return null
  return ease(AI_DRAW.signature) * Math.sqrt(DRAW_MS[shape] / SIG_AVG) * ramp
}

export function spellOf(el: string, shape: string, speed: number, chargeMs = CHARGE_MS * speed, ai?: { p: number; ramp: number }) {
  chargeMs = Math.max(chargeMs, LETTER_GAP_MS)
  const drawMs = (ai && aiDrawMs(shape, ai.p, ai.ramp)) ?? DRAW_MS[shape] * speedFor(shape, speed)
  // Placed like a player's drawing on a 16:9 camera frame: centered, kept square, 75% of the height.
  const points = shapePoints(shape).map((p) => ({ x: 0.5 + (p.x - 0.5) * 0.75 * (9 / 16), y: 0.5 + (p.y - 0.5) * 0.75 }))
  return { el, shape, name: spellName(el, shape), color: chargeInfo(el).color, points, chargeMs, drawMs, readyMs: READY_MS * speed }
}

/** Just a dummy spell's timing (ms), without its drawing: for showing cast times in settings. */
export function dummyTimes(_el: string, shape: string, pct: number) {
  return { chargeMs: CHARGE_MS * pct, drawMs: DRAW_MS[shape] * pct, readyMs: READY_MS * pct }
}
/** A tower wizard's whole cast (sign + draw + ready, ms) for any spell, as it casts at the start of a fight:
 *  for the Training dummy's "Match a wizard". */
export function wizardCastMs(difficulty: Difficulty, el: string, shape: string) {
  const style = AI[difficulty]
  const p = LADDER.findIndex((b) => b.id === difficulty) / (LADDER.length - 1)
  const sp = spellOf(el, shape, style.speed, CHARGE_MS * style.speed, { p, ramp: 1 })
  return sp.chargeMs + sp.drawMs + sp.readyMs
}
/** A training dummy's spell: the cast time % scales every drawing fully. */
export function dummySpell(el: string, shape: string, pct: number) {
  return { ...spellOf(el, shape, pct), drawMs: DRAW_MS[shape] * pct }
}

type EnemyCast = ReturnType<typeof spellOf> & { start: number; ends: number }

/** What a bot needs from the fight. A Combat, or a view of a team fight that shows it as a 1v1 (Duo Tower,
 *  duo.ts: the bot is always 'enemy' and whoever it's after is 'player'). */
export type FightLike = Pick<Combat, 'chargeOf' | 'clearCast' | 'cursed' | 'drawing' | 'drew' | 'isLocked' | 'isSilenced' | 'parry' | 'pipsOf' | 'push' | 'sign' | 'staticAt' | 'strokeCancelled' | 'strokeSince' | 'uncharge' | 'update' | 'view'> & {
  readonly winner: Side | null
}

/** A placeholder tower bot: rotates its elements (by pips), throws lights, heavies and signatures by its
 *  weights, cashes in a reaction when your mark allows one, heals when low, and sometimes parries. */
export class PracticeArena implements Arena {
  private combat: FightLike = new Combat()
  private running = false
  private enemy: EnemyCast | null = null
  private nextEnemyAt = 0
  private started = 0
  private style = AI.adept
  private p = 0 // its floor: 0 at the bottom of the tower, 1 at the top (drawing times)
  private healNext = false // Duo Tower: its partner is low; the next cast is a heal
  private lastHeal = -Infinity
  private knockedSeen = 0
  private parrySeen = new Set<number>()
  private parryAt: number | null = null
  private said: { key: Bark; n: number; i?: number } | null = null
  private lastBark = -Infinity
  private lowSaid = false
  /** Lines it never starts on its own (Duo Tower: a twin who only finishes sentences). */
  quiet = new Set<Bark>()

  /** `combat`: a shared fight (the ladder sim; Duo Tower's lens). */
  start(now: number, difficulty: Difficulty = 'pebble', combat?: FightLike) {
    this.startWith(now, AI[difficulty], LADDER.findIndex((b) => b.id === difficulty) / (LADDER.length - 1), combat)
  }
  /** Start with any style (Duo Tower bots). `p`: 0..1 up the tower. */
  startWith(now: number, style: AiStyle, p: number, combat?: FightLike) {
    this.p = p
    this.style = style
    this.combat = combat ?? new Combat()
    this.running = true
    this.enemy = null
    this.started = now
    this.nextEnemyAt = now + 3000
    this.healNext = false
    this.lastHeal = -Infinity
    this.knockedSeen = 0
    this.parrySeen.clear()
    this.parryAt = null
    this.said = null
    this.lastBark = -Infinity
    this.lowSaid = false
    this.bark('start', now)
  }

  /** Take back its last line (Duo Tower: the second of a pair waits for the first). */
  hush() {
    this.said = null
  }
  private bark(key: Bark, now: number) {
    if (this.quiet.has(key)) return
    const always = key === 'start' || key === 'win' || key === 'lose'
    if (!always && now - this.lastBark < BARK_GAP_MS) return
    this.say(key, now)
  }
  /** Say a line now, whatever the gap (Duo Tower: its partner's lines, a twin's echo). `i` picks which habit line. */
  say(key: Bark, now: number, i = Math.floor(Math.random() * 1000)) {
    this.lastBark = now
    this.said = { key, n: (this.said?.n ?? 0) + 1, i }
  }
  /** Its last line (n counts up with each one). */
  get saying() {
    return this.said
  }

  // ---- Duo Tower hooks (duo.ts): the pair brain nudges its timing and its next cast ----
  /** When its spell in progress will land (null = nothing in progress). */
  landsAt(): number | null {
    const e = this.enemy
    return e ? e.ends + flightOf(e.el, e.shape) : null
  }
  /** Hold its spell in progress so it lands at `t` or later (sync and stagger with its partner). */
  landAt(t: number) {
    const e = this.enemy
    if (e) e.ends = Math.max(e.ends, t - flightOf(e.el, e.shape))
  }
  /** Start its next cast now, if it's idle (a partner's setup just landed). */
  hurry(now: number) {
    if (!this.enemy) this.nextEnemyAt = Math.min(this.nextEnemyAt, now)
  }
  /** Its next cast is a heal (its partner is low; heals go to the most hurt on its side). */
  healSoon() {
    if (this.style.healBelow > 0) this.healNext = true
  }
  /** Busy casting (or about to throw). */
  get busy() {
    return this.enemy !== null
  }
  /** Its cast in progress, without the drawing (the game server sends this; the page draws it). */
  castInfo(now: number) {
    const e = this.enemy
    if (!e) return null
    const t = now - e.start
    const phase: OppCast['phase'] = t < e.chargeMs ? 'charge' : t < e.chargeMs + e.drawMs ? 'draw' : 'ready'
    return {
      id: e.start,
      el: e.el,
      shape: e.shape,
      name: phase === 'ready' ? e.name : null,
      phase,
      drawn: e.drawMs ? Math.max(0, Math.min(1, (t - e.chargeMs) / e.drawMs)) : 1,
      progress: Math.min(1, t / (e.ends - e.start)),
    }
  }

  stop() {
    this.running = false
    this.enemy = null
  }
  sign(el: string) {
    this.combat.sign('player', el, performance.now())
  }
  stroke() {
    this.combat.drawing('player', performance.now())
  }
  drew(shape: string | null) {
    this.combat.drew('player', shape, performance.now())
  }
  cleared() {
    this.combat.strokeCancelled('player')
  }
  uncharge() {
    this.combat.uncharge('player')
  }
  parry() {
    if (this.running) this.combat.parry('player', performance.now())
  }
  push() {
    this.combat.push('player', performance.now())
  }

  /** A little faster as the fight goes on (10% at most). */
  private speed(now: number) {
    const s = this.style
    return s.ramp ? s.speed / (1 + 0.1 * (1 - Math.exp(-(now - this.started) / 30000))) : s.speed
  }
  private has(el: string, now: number, n = 1) {
    return this.combat.pipsOf('enemy', el, now) >= n
  }
  /** What to cast next: heal when low; a reaction when your mark allows one; else an attack by its weights. */
  private nextSpell(now: number, v: CombatView) {
    const s = this.style
    const sp = this.speed(now)
    const cast = (el: string, shape: string) => spellOf(el, shape, sp, CHARGE_MS * sp, { p: this.p, ramp: sp / s.speed })
    const low = v.hp.enemy / v.maxHp.enemy < s.healBelow
    if ((this.healNext || low) && now - this.lastHeal > (s.healGap ?? 6000) && this.has('A', now)) {
      this.healNext = false
      this.lastHeal = now
      return cast('A', Math.random() < 0.5 ? 'star' : 'hourglass')
    }
    const els = s.els ?? ENEMY_ELEMENTS
    const pipped = els.filter((e) => this.has(e, now))
    const pool = pipped.length ? pipped : els
    // Your mark: a heavy of an element that reacts with it.
    const m = v.mark.player
    const rx = m ? pool.filter((e) => reactionOf(m.el, e)) : []
    if (rx.length && Math.random() < 0.6) return cast(rx[Math.floor(Math.random() * rx.length)], 'h')
    if (s.magic?.length && Math.random() < (s.magicRate ?? 0)) {
      const mg = s.magic[Math.floor(Math.random() * s.magic.length)]
      return cast(mg === 'aegis' ? 'A' : 'U', mg)
    }
    const el = pool[Math.floor(Math.random() * pool.length)]
    const moves = s.moves ?? ENEMY_MOVES
    let shape = pick(Object.entries(moves).map(([k, w]) => ({ w, v: k })))
    if (shape === 'signature') shape = this.has(el, now, 2) ? SIGNATURE[el] : 'h'
    return cast(el, shape)
  }

  /** Parry your heavies and signatures at its rate (decided once per spell, timed perfectly). */
  private parryCheck(now: number, v: CombatView) {
    const rate = this.style.parry ?? 0
    if (this.parryAt !== null && now >= this.parryAt) {
      this.parryAt = null
      this.combat.parry('enemy', now)
    }
    if (!rate) return
    for (const b of v.bolts) {
      if (b.to !== 'enemy' || !b.parryable || b.landed || b.parried || b.tier === 'light' || this.parrySeen.has(b.id)) continue
      this.parrySeen.add(b.id)
      if (Math.random() < rate && this.combat.pipsOf('enemy', PARRY_POWER, now) >= 1) this.parryAt = b.t + b.fly - 30
    }
  }

  update(now: number): Snapshot {
    if (this.running) {
      this.combat.update(now)
      let v = this.combat.view(now)
      this.parryCheck(now, v)
      // Knocked down, silenced or frozen: whatever it was casting is gone.
      if (v.knocked.enemy !== this.knockedSeen || this.combat.isSilenced('enemy', now) || this.combat.isLocked('enemy', now)) {
        this.knockedSeen = v.knocked.enemy
        if (this.enemy) this.nextEnemyAt = Math.max(this.nextEnemyAt, now + 600)
        this.enemy = null
      }
      if (!this.enemy && now >= this.nextEnemyAt && !this.combat.isSilenced('enemy', now) && !this.combat.isLocked('enemy', now)) {
        const sp = this.nextSpell(now, v)
        this.enemy = { ...sp, start: now, ends: now + sp.chargeMs + sp.drawMs + sp.readyMs }
        this.combat.sign('enemy', sp.el, now)
        if (Math.random() < 0.05) this.bark('habit', now)
      }
      const e = this.enemy
      if (e && now - e.start >= e.chargeMs) this.combat.drawing('enemy', now)
      // In a static pulse a throw would fizzle: hold the spell and throw in the next gap, like you'd have to.
      if (e && now >= e.ends && this.combat.staticAt('enemy', now) === 'on') e.ends = now + 30
      if (e && now >= e.ends) {
        this.enemy = null
        const after = e.shape === 'line' ? 0.6 : e.shape === 'h' ? 1 : 1.2
        const gap = this.style.every * (this.speed(now) / this.style.speed) * after
        this.nextEnemyAt = now + gap * (1 + (Math.random() * 2 - 1) * ENEMY_JITTER)
        this.combat.drew('enemy', e.shape, now)
        this.combat.push('enemy', now)
      }
      v = this.combat.view(now)
      if (!this.lowSaid && v.hp.enemy / v.maxHp.enemy < 0.3) {
        this.lowSaid = true
        this.bark('low', now)
      }
      if (this.combat.winner) {
        this.running = false
        this.enemy = null
        this.bark(this.combat.winner === 'enemy' ? 'win' : 'lose', now)
      }
    }
    return { ...this.combat.view(now), enemyCast: enemyView(this.enemy, now), running: this.running, hint: this.running ? this.hint(now) : null, say: this.said }
  }
  /** Intro bots: after a moment, the element that counters what it's charging. */
  private hint(now: number) {
    const e = this.enemy
    const ms = this.style.hintMs
    if (!e || ms === undefined || !(e.el in BEATS) || now - e.start < ms) return null
    return beaterOf(e.el)
  }
}

/** A bot's or dummy's cast in progress, as you see it (its drawing traces itself). */
function enemyView(e: EnemyCast | null, now: number): OppCast | null {
  if (!e) return null
  const t = now - e.start
  const phase = t < e.chargeMs ? 'charge' : t < e.chargeMs + e.drawMs ? 'draw' : 'ready'
  const drawn = e.drawMs ? Math.max(0, Math.min(1, (t - e.chargeMs) / e.drawMs)) : 1
  return {
    el: e.el,
    name: phase === 'ready' ? e.name : null,
    color: e.color,
    phase,
    points: e.points.slice(0, Math.max(0, Math.ceil(drawn * e.points.length))),
    view: { aspect: 1, fit: 'contain' },
    progress: t / (e.ends - e.start),
  }
}

// ---- Training dummy: infinite health. Attacks on: it throws spells from its pool at you (you can't be hurt
// either), so you can practice parries, counters and reactions without a real fight. ---------------
export const DUMMY_EVERY_MS = 2600 // default time between its casts
/** Training dummy parry: a spell about to hit a dummy is parried back (always on time) at this % chance.
 *  Rolled once per spell, so a back-and-forth chain goes on while each roll succeeds. */
export function dummyParry(combat: Combat, ids: Fid[], pct: number, seen: Set<number>, now: number) {
  if (pct <= 0) return
  for (const b of combat.view(now).bolts) {
    if (!ids.includes(b.to) || !b.parryable || b.parried || b.landed || seen.has(b.id) || b.t + b.fly - now > 60) continue
    seen.add(b.id)
    if (Math.random() * 100 < pct) combat.parry(b.to, now)
  }
}
/** A dummy's next spell from its pool. While Shrouded it attacks (no second Shroud), if it has anything else. */
export function dummyPick(pool: string[], shrouded: boolean): [string, string] {
  const attacks = shrouded ? pool.filter((k) => !k.endsWith(':veil')) : pool
  const from = attacks.length ? attacks : pool
  return from[Math.floor(Math.random() * from.length)].split(':') as [string, string]
}
/** Only spells that exist (a saved pool may hold old combo or interrupt keys). */
export const validPool = (pool: string[]) => pool.filter((k) => !k.endsWith(':jab') && k.split(':')[0] in BEATS)

export class DummyArena implements Arena {
  private combat = new Combat({ dummy: true, trainee: true, suddenDeath: false })
  attacking = false
  castPct = 100 // cast time, as a share of the default (charge + draw + ready); 50 = twice as fast
  spellPct: Record<string, number> = {} // each spell's own speed % ("el:shape", missing = 100); castPct scales on top
  gapMs = DUMMY_EVERY_MS // time between casts
  pool: string[] = [] // spells it may throw, as "element:shape" (set by the page)
  parryPct = 0 // chance it parries a spell thrown at it (always on time)
  private parrySeen = new Set<number>()
  private enemy: EnemyCast | null = null
  private nextEnemyAt = 0

  /** Tutorial: mark the dummy so a reaction can be tried right away. */
  practiceMark(el: string, pulses = 1) {
    this.combat.practiceMark('enemy', el, performance.now(), 'player', pulses)
  }
  reset() {
    this.combat = new Combat({ dummy: true, trainee: true, suddenDeath: false })
    this.enemy = null
    this.nextEnemyAt = performance.now() + 1000
  }
  setAttacking(on: boolean) {
    this.attacking = on
    this.enemy = null
    this.combat.clearCast('enemy') // stopped mid-cast: its charge and drawing go too
    this.nextEnemyAt = performance.now() + 1000
  }
  sign(el: string) {
    this.combat.sign('player', el, performance.now())
  }
  stroke() {
    this.combat.drawing('player', performance.now())
  }
  drew(shape: string | null) {
    this.combat.drew('player', shape, performance.now())
  }
  cleared() {
    this.combat.strokeCancelled('player')
  }
  uncharge() {
    this.combat.uncharge('player')
  }
  push() {
    this.combat.push('player', performance.now())
  }
  parry() {
    this.combat.parry('player', performance.now())
  }
  update(now: number): Snapshot {
    this.combat.update(now)
    dummyParry(this.combat, ['enemy'], this.parryPct, this.parrySeen, now)
    if (this.attacking) {
      // Silenced (or knocked down): its spell is gone; it starts over after the silence.
      if (this.enemy && (this.combat.isSilenced('enemy', now) || !this.combat.chargeOf('enemy'))) {
        this.enemy = null
        this.nextEnemyAt = now + this.gapMs / 2
      }
      const pool = validPool(this.pool)
      if (!this.enemy && now >= this.nextEnemyAt && !this.combat.isSilenced('enemy', now) && !this.combat.isLocked('enemy', now)) {
        const [el, shape] = dummyPick(pool.length ? pool : ['E:line'], this.combat.view(now).shroud.enemy > 0)
        const sp = dummySpell(el, shape, ((this.spellPct[`${el}:${shape}`] ?? 100) * this.castPct) / 10000)
        this.enemy = { ...sp, start: now, ends: now + sp.chargeMs + sp.drawMs + sp.readyMs }
        this.combat.sign('enemy', el, now)
      }
      const e = this.enemy
      if (e) this.combat.drawing('enemy', now)
      if (e && now >= e.ends) {
        this.enemy = null
        this.nextEnemyAt = now + this.gapMs * (1 + (Math.random() * 2 - 1) * ENEMY_JITTER)
        this.combat.drew('enemy', e.shape, now)
        this.combat.push('enemy', now)
      }
    }
    return { ...this.combat.view(now), enemyCast: enemyView(this.enemy, now), running: true }
  }
}
