// Style sim for rules v2 (plans/spell-redesign.md section 11): scripted, human-like players of three styles
// fight each other on the real engine. Not the Tower bots: simple policies with human-ish timing (guesses).
// Run from apps/web:
//   npx esbuild scripts/style-sim.ts --bundle --platform=node --format=esm --log-level=warning --outfile=node_modules/.cache/style-sim.mjs && node node_modules/.cache/style-sim.mjs [games]
import { Combat, reactionOf, REACTION_NAMES, V2 } from '../src/combat'
import { BEATS, SIGNATURE } from '../src/spells'

type Style = 'aggressor' | 'punisher' | 'controller'
interface Skill { name: string; parryNoise: number; draw: number; notice: number }
const SKILL: Record<string, Skill> = {
  equal: { name: 'equal', parryNoise: 45, draw: 1, notice: 350 },
  better: { name: 'better', parryNoise: 30, draw: 0.85, notice: 280 },
  worse: { name: 'worse', parryNoise: 65, draw: 1.2, notice: 420 },
}
const g = (m: number, s: number, lo = 50) => Math.max(lo, m + s * Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random()))
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
const ELS = ['F', 'I', 'W', 'L', 'E']
const beaterOf = (el: string) => Object.keys(BEATS).find((k) => BEATS[k] === el)!
const DRAW: Record<string, [number, number]> = { line: [750, 150], h: [1400, 350], circle: [900, 200], star: [1700, 350], hourglass: [1800, 350], aegis: [2000, 400], scythe: [1800, 350], veil: [2000, 400], blade: [2000, 400] }
const drawMs = (shape: string, k: number) => g(...(DRAW[shape] ?? [2200, 450]), 200) * k

class Player {
  q: { t: number; fn: () => void }[] = []
  busy = 0
  handled = new Set<number>()
  hold: { el: string; vs: string; until: number } | null = null
  foeCasts: Record<string, number> = {}
  seen = new Set<number>()
  empty = 0
  constructor(public id: string, public foe: string, public style: Style, public sk: Skill) {}

  /** Sign, draw and (unless held) throw. */
  cast(c: Combat, now: number, el: string, shape: string, hold = false) {
    if (c.pipsOf(this.id, el, now) < (SIGNATURE[el] === shape ? V2.sigPips : 1)) this.empty++
    const signAt = now
    const drawAt = signAt + g(450, 120)
    const doneAt = drawAt + drawMs(shape, this.sk.draw)
    this.q.push({ t: signAt, fn: () => c.sign(this.id, el, signAt) })
    this.q.push({ t: drawAt, fn: () => c.drawing(this.id, drawAt) })
    this.q.push({ t: doneAt, fn: () => c.drew(this.id, shape, doneAt) })
    if (!hold) this.pushAt(c, doneAt + 20, doneAt + 2900)
    this.busy = doneAt + 40
  }
  /** Throw, waiting out a static pulse (people see the sparks). */
  pushAt(c: Combat, t: number, last: number) {
    this.q.push({
      t,
      fn: () => {
        if (c.staticAt(this.id, t) === 'on' && t + 50 < last) this.pushAt(c, t + 50, last)
        else c.push(this.id, t)
      },
    })
  }

  tick(c: Combat, now: number) {
    const due = this.q.filter((x) => x.t <= now).sort((a, b) => a.t - b.t)
    this.q = this.q.filter((x) => x.t > now)
    for (const x of due) x.fn()
    if (c.isSilenced(this.id, now) || c.isLocked(this.id, now)) {
      this.q = []
      this.hold = null
      this.busy = now
      return
    }
    const v = c.view(now)
    // Watch what the foe throws (their habits).
    for (const b of v.bolts) if (b.by === this.foe && !this.seen.has(b.id)) {
      this.seen.add(b.id)
      if (b.el in BEATS) this.foeCasts[b.el] = (this.foeCasts[b.el] ?? 0) + 1
    }
    this.defend(c, v, now)
    // A held counter: throw it the moment they sign the element it beats.
    if (this.hold) {
      if (v.charge[this.foe] === this.hold.vs && v.ready[this.id]) {
        c.push(this.id, now)
        this.hold = null
        this.busy = now + 100
      } else if (now > this.hold.until || !v.ready[this.id] && now > this.busy + 200) this.hold = null
      return
    }
    if (now < this.busy || this.q.length) return
    this.decide(c, v, now)
  }

  /** Parry heavies and signatures flying at us (lights only by guessing). Each style tries at its own rate. */
  defend(c: Combat, v: ReturnType<Combat['view']>, now: number) {
    for (const b of v.bolts) {
      if (b.by !== this.foe || b.to !== this.id || !b.parryable || b.landed || this.handled.has(b.id)) continue
      if (now < b.t + this.sk.notice) continue
      this.handled.add(b.id)
      const rate = { aggressor: [0.05, 0.6, 0.75], punisher: [0.15, 0.9, 0.95], controller: [0.05, 0.7, 0.85] }[this.style][b.tier === 'light' ? 0 : b.tier === 'heavy' ? 1 : 2]
      // Attention is split (Nov 30): mid-cast (signing or drawing), people notice and try far less, and time it worse.
      const drawing = this.q.length > 0
      if (Math.random() > rate * (drawing ? 0.7 : 1)) continue
      const at = b.t + b.fly - (b.parryMs ?? V2.parryWindow) / 2 + g(0, this.sk.parryNoise * (drawing ? 1.5 : 1), -400)
      if (at <= now) continue
      this.q.push({ t: at, fn: () => c.parry(this.id, at) })
      this.busy = Math.max(this.busy, at + 50)
    }
  }

  has(c: Combat, el: string, now: number) {
    return c.pipsOf(this.id, el, now) >= 1
  }
  reactors(c: Combat, markEl: string, now: number) {
    return ELS.filter((e) => reactionOf(markEl, e) && this.has(c, e, now))
  }

  /** A thinking pause (people don't act every instant), then act. */
  decide(c: Combat, _v: ReturnType<Combat['view']>, now: number) {
    const think = { aggressor: 350, punisher: 550, controller: 500 }[this.style]
    const wait = g(think, think / 2, 0)
    this.busy = now + wait
    this.q.push({ t: now + wait, fn: () => this.act(c, c.view(now + wait), now + wait) })
  }

  act(c: Combat, v: ReturnType<Combat['view']>, now: number) {
    const fm = v.mark[this.foe]
    const foeOpen = v.silenced[this.foe] > 0 || v.locked[this.foe] > 0
    const rx = fm ? this.reactors(c, fm.el, now) : []
    const pipped = ELS.filter((e) => this.has(c, e, now))
    const light = (prefer?: string) => this.cast(c, now, prefer && this.has(c, prefer, now) ? prefer : pick(pipped.length ? pipped : ELS), 'line')
    if (this.style === 'aggressor') {
      if (rx.length) {
        const e = pick(rx)
        return this.cast(c, now, e, foeOpen || Math.random() < 0.15 ? SIGNATURE[e] : 'h')
      }
      if (!fm) return Math.random() < 0.15 && pipped.length ? this.cast(c, now, pick(pipped), SIGNATURE[pick(pipped)]) : light(Math.random() < 0.4 ? 'I' : undefined)
      return light()
    }
    if (this.style === 'punisher') {
      if (rx.length) {
        const e = pick(rx)
        return this.cast(c, now, e, foeOpen ? SIGNATURE[e] : 'h')
      }
            const fav = Object.entries(this.foeCasts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? pick(ELS)
      const beat = beaterOf(fav)
      if (this.has(c, beat, now) && Math.random() < 0.7) {
        this.cast(c, now, beat, 'circle', true)
        this.hold = { el: beat, vs: fav, until: this.busy + 2800 }
        return
      }
      return light()
    }
    // controller
    const myMark = v.mark[this.id]
    if (myMark && this.has(c, 'A', now) && v.charge[this.foe] && reactionOf(myMark.el, v.charge[this.foe]!)) return this.cast(c, now, 'A', 'star')
    if (v.hp[this.id] < 350 * 0.5 && this.has(c, 'A', now) && Math.random() < 0.4) return this.cast(c, now, 'A', 'hourglass')
    if (!v.shield[this.id] && this.has(c, 'A', now) && Math.random() < 0.25) return this.cast(c, now, 'A', 'aegis')
    if (fm?.el === 'W' && rx.length) return this.cast(c, now, pick(rx), 'h')
    if (!fm && this.has(c, 'W', now)) return light('W')
    if (rx.length) return this.cast(c, now, pick(rx), 'h')
    return light()
  }
}

function match(a: Style, b: Style, ska: Skill, skb: Skill) {
  const c = new Combat()
  const p = new Player('player', 'enemy', a, ska)
  const e = new Player('enemy', 'player', b, skb)
  const seen = new Set<number>()
  let reactions = 0
  let t = 0
  for (; t < 240000 && !c.view(t).over; t += 25) {
    c.update(t)
    p.tick(c, t)
    e.tick(c, t)
    for (const f of c.floats) if (!seen.has(f.id)) {
      seen.add(f.id)
      if (Object.values(REACTION_NAMES).some((n) => f.text === `${n}!`)) reactions++
    }
  }
  const s = c.stats
  return { winner: c.view(t).over, secs: t / 1000, reactions, parries: s.player.parries + s.enemy.parries, misses: s.player.parryMisses + s.enemy.parryMisses, counters: s.player.silences + s.enemy.silences, empty: p.empty + e.empty, casts: s.player.casts + s.enemy.casts }
}

const N = Number(process.argv[2] ?? 100)
// Try other numbers without editing the engine: e.g. heal=20 regen.amount=6 aegis=30
for (const arg of process.argv.slice(3)) {
  const [k, val] = arg.split('=')
  const path = k.split('.')
  let o: Record<string, unknown> = V2 as unknown as Record<string, unknown>
  for (const part of path.slice(0, -1)) o = o[part] as Record<string, unknown>
  o[path[path.length - 1]] = Number(val)
  console.log(`V2.${k} = ${val}`)
}
const rows: [Style, Style, string, string][] = [
  ['aggressor', 'punisher', 'equal', 'equal'],
  ['aggressor', 'controller', 'equal', 'equal'],
  ['punisher', 'controller', 'equal', 'equal'],
  ['aggressor', 'aggressor', 'equal', 'equal'],
  ['aggressor', 'aggressor', 'better', 'worse'],
  ['punisher', 'aggressor', 'better', 'worse'],
]
console.log(`Rules v2 style sim, ${N} games per row (sides swapped half the time)\n`)
console.log('Matchup                                win A   median   reactions   parries ok/miss   counters   no-pip fails')
for (const [a, b, sa, sb] of rows) {
  let winA = 0, draws = 0
  const secs: number[] = []
  let rx = 0, par = 0, mis = 0, cnt = 0, emp = 0, casts = 0
  for (let k = 0; k < N; k++) {
    const swap = k % 2 === 1
    const r = swap ? match(b, a, SKILL[sb], SKILL[sa]) : match(a, b, SKILL[sa], SKILL[sb])
    const aWon = r.winner === (swap ? 'enemy' : 'player')
    if (!r.winner) draws++
    else if (aWon) winA++
    secs.push(r.secs)
    rx += r.reactions; par += r.parries; mis += r.misses; cnt += r.counters; emp += r.empty; casts += r.casts
  }
  secs.sort((x, y) => x - y)
  const label = `${a} (${sa}) vs ${b} (${sb})`.padEnd(38)
  console.log(`${label} ${String(Math.round((winA / N) * 100)).padStart(4)}%   ${String(Math.round(secs[secs.length >> 1])).padStart(4)} s   ${(rx / N).toFixed(1).padStart(8)}   ${`${(par / N).toFixed(1)}/${(mis / N).toFixed(1)}`.padStart(14)}   ${(cnt / N).toFixed(1).padStart(8)}   ${String(Math.round((emp / casts) * 100)).padStart(8)}%${draws ? `   ${draws} draws` : ''}`)
}
