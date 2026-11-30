// Tutorial (rules: plans/combos.md). Short cards, pictures first: as little text as possible, big enough to read
// from arm's length on a phone. "Try it" shrinks the card to a bar so you can see the dummy, sets it up and waits.
// Hands-free (TutHands): close both fists = try it / next page (a button: open them to press again). On a card,
// a drawing-hand fist scrolls down and a signing-hand fist up. Spells only work while trying.
// Numbers come from combat.ts (V2).
import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import { Chevron, HomeButton } from './HomeCorner'
import { SHAPE_PATHS, SHAPE_STARTS } from './shapePaths'
import { ELEMENTS, SIGNATURE } from './spells'
import { MARK_NAMES, REACTION_NAMES, V2, reactionOf } from './combat'
import { iconPath, type RowIcon } from './statusIcons'
import type { Snapshot } from './battle'
import type { Hand } from './recognition'

/** What the camera loop asks the tutorial: both fists (next), fist scrolling (px), and whether spells work. */
export interface TutHands {
  next: () => void
  scroll: (px: number) => void
  canCast: () => boolean
}

const s = (ms: number) => `${ms / 1000} s`
const CH = {
  basics: { name: 'Basics', color: '#ff9f1c' },
  sizes: { name: 'Spell sizes', color: '#6c63ff' },
  marks: { name: 'Marks', color: '#f783ac' },
  reactions: { name: 'Reactions', color: '#2ec4b6' },
  defense: { name: 'Defense', color: '#4dabf7' },
  magic: { name: 'Angelic & Unholy', color: '#ffd23f' },
}
const MARK_ICON: Record<string, RowIcon> = { F: 'burn', I: 'chill', W: 'soak', L: 'static', E: 'root' }

/** What "Try it" sets up and waits for. */
type Try =
  | { kind: 'charge' } // sign any element and hold it
  | { kind: 'mark'; el: string } // a light of `el`: its mark shows up on the dummy
  | { kind: 'replace'; from: string; el: string } // the dummy wears `from`; a heavy of `el` replaces it
  | { kind: 'react'; mark: string; el: string } // the dummy wears `mark`; a heavy of `el` sets off the reaction
  | { kind: 'chain' } // the dummy is Soaked: set off two reactions in a row
  | { kind: 'parry' } // the dummy throws heavy Earth; parry one
  | { kind: 'counter' } // the dummy slowly draws Meteor; counter it with Water

interface Ctx {
  signHand: string // 'Left' or 'Right'
  drawHand: string
}
interface Card {
  title: string
  ch: { name: string; color: string }
  cast?: [string, string] // element, drawing: the two-moment cast picture
  vis?: (c: Ctx) => ReactNode
  lines?: string[]
  rows?: [ReactNode, string, string][] // icon or name, what it does, color
  try?: Try
}

// ---- pictures ----

/** ASL hand pictures (public domain, Wikimedia): the "5" (open), "1" (pointing) and S (fist). */
const HAND_IMG = { open: '/hands/asl-five.svg', point: '/hands/asl-one.svg', fist: '/asl/S.svg' }
function HandImg({ kind, push = false }: { kind: keyof typeof HAND_IMG; push?: boolean }) {
  return <img className={`tv-sign tv-hand ${push ? 'tv-pushing' : ''}`} src={HAND_IMG[kind]} alt="" />
}
function Shape({ shape, el }: { shape: string; el: string }) {
  return (
    <svg viewBox="0 0 40 40" className="tv-ico tv-shape" style={{ color: ELEMENTS[el].color }} aria-hidden>
      <path d={SHAPE_PATHS[shape]} className="tut-ghost" />
      <path d={SHAPE_PATHS[shape]} pathLength={1} className="tut-draw" />
      <circle cx={SHAPE_STARTS[shape][0]} cy={SHAPE_STARTS[shape][1]} r="2" fill="currentColor" />
    </svg>
  )
}
function MarkIcon({ el }: { el: string }) {
  return (
    <svg viewBox="0 0 24 24" className="tv-mark" style={{ color: ELEMENTS[el].color }} aria-hidden>
      <path d={iconPath(MARK_ICON[el])} />
    </svg>
  )
}
function Sign({ el }: { el: string }) {
  return <img className="tv-sign" src={`/asl/${el}.svg`} alt={`ASL ${el}`} />
}

/** How to cast, in two moments, each hand labelled: [sign + draw] › [open the signing hand and push]. */
function Cast({ el, shape, c }: { el: string; shape: string; c: Ctx }) {
  const signLeft = c.signHand === 'Left' // the signing hand's picture on its own side
  const fig = (who: string, pic: ReactNode, what: string) => (
    <figure key={who + what}>
      <figcaption className="tv-which">{who}</figcaption>
      {pic}
      <figcaption>{what}</figcaption>
    </figure>
  )
  const drawWhat = shape === 'line' ? 'Draw a line' : shape === 'h' ? 'Draw an H' : shape === 'circle' ? 'Draw a circle' : 'Draw'
  const sign = fig(c.signHand, <Sign el={el} />, `Sign ${el}`)
  const draw = fig(c.drawHand, <Shape shape={shape} el={el} />, drawWhat)
  const push = fig(c.signHand, <HandImg kind="open" push />, 'Open, push')
  return (
    <div className="tv-cast">
      <div className="tv-group">{signLeft ? [sign, draw] : [draw, sign]}</div>
      <span className="tv-arrow">›</span>
      <div className="tv-group">{push}</div>
    </div>
  )
}

/** Who beats who: the five elements in a ring, each arrow pointing at the one it beats. */
const RING = ['W', 'F', 'I', 'E', 'L'] // each beats the next
function BeatsRing() {
  const at = (k: number) => {
    const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5
    return { x: 80 + 52 * Math.cos(a), y: 70 + 52 * Math.sin(a) }
  }
  return (
    <svg viewBox="0 0 160 140" className="tv-ring" role="img" aria-label="Water beats Fire, Fire beats Ice, Ice beats Earth, Earth beats Lightning, Lightning beats Water">
      <defs>
        <marker id="tv-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0 0L10 5L0 10z" fill="#3d3350" />
        </marker>
      </defs>
      {RING.map((e, k) => {
        const p = at(k)
        const q = at((k + 1) % 5)
        const dx = q.x - p.x
        const dy = q.y - p.y
        const r = 17 / Math.hypot(dx, dy)
        return <line key={e} x1={p.x + dx * r} y1={p.y + dy * r} x2={q.x - dx * r} y2={q.y - dy * r} stroke="#3d3350" strokeWidth="2.5" markerEnd="url(#tv-head)" />
      })}
      {RING.map((e, k) => {
        const p = at(k)
        return (
          <g key={e}>
            <circle cx={p.x} cy={p.y} r="14" fill={ELEMENTS[e].color} stroke="#3d3350" strokeWidth="2" />
            <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize="14" fontWeight="900" fill="#2a2238">
              {e}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function Pips({ n, of = V2.pips }: { n: number; of?: number }) {
  return (
    <span className="tv-pips" aria-label={`${n} pips`}>
      {Array.from({ length: of }, (_, k) => (
        <i key={k} className={k < n ? 'on' : ''} />
      ))}
    </span>
  )
}

// ---- cards ----

const REACTIONS: { mark: string; el: string; does: string }[] = [
  { mark: 'F', el: 'E', does: `Burns ${V2.magma} over 4 s` },
  { mark: 'F', el: 'I', does: `${V2.thermal} damage. Steam hides your casting ${s(V2.steamMs)}` },
  { mark: 'I', el: 'E', does: `${V2.shatter} damage. Breaks Aegis` },
  { mark: 'L', el: 'F', does: `${V2.plasma} damage. Your next spell is free` },
  { mark: 'W', el: 'L', does: `Static ${s(V2.stormMs)}. Leaves no mark` },
  { mark: 'I', el: 'W', does: 'Chilled again' },
  { mark: 'W', el: 'E', does: 'A mud wall blocks their next spell' },
  { mark: 'I', el: 'L', does: `A hailstone falls ${s(V2.hailDelayMs)} later, like an Ice heavy` },
]
const rxName = (a: string, b: string) => REACTION_NAMES[reactionOf(a, b)!]
const REACTION_TEXT = new Set(Object.values(REACTION_NAMES).map((n) => `${n}!`))
const markRow = (el: string, does: string): [ReactNode, string, string] => [
  <>
    <MarkIcon el={el} /> {MARK_NAMES[el]}
  </>,
  does,
  ELEMENTS[el].color,
]

const dmg = (k: 0 | 1) => {
  const v = Object.values(V2.punch).map((p) => p[k])
  return `${Math.min(...v)}–${Math.max(...v)} damage`
}
const sigDmg = `${Math.min(...Object.values(V2.sig))}–${Math.max(...Object.values(V2.sig))} damage`

const CARDS: Card[] = [
  // Basics: hands, casting, pips
  {
    title: 'Your hands',
    ch: CH.basics,
    vis: (c) => (
      <div className="tv-hands">
        <figure>
          <figcaption className="tv-which">{c.signHand}</figcaption>
          <Sign el="F" />
          <figcaption>Signs</figcaption>
        </figure>
        <figure>
          <figcaption className="tv-which">{c.drawHand}</figcaption>
          <HandImg kind="point" />
          <figcaption>Draws</figcaption>
        </figure>
      </div>
    ),
    lines: ['Sign F and hold it'],
    try: { kind: 'charge' },
  },
  { title: 'Cast', ch: CH.basics, cast: ['F', 'line'], try: { kind: 'mark', el: 'F' } },
  {
    title: 'Pips',
    ch: CH.basics,
    vis: () => (
      <table className="tv-table">
        <tbody>
          <tr>
            <td>Each element</td>
            <td>
              <Pips n={V2.pips} />
            </td>
          </tr>
          <tr>
            <td>Light, Heavy</td>
            <td>
              <Pips n={1} of={1} />
            </td>
          </tr>
          <tr>
            <td>Signature</td>
            <td>
              <Pips n={V2.sigPips} of={V2.sigPips} />
            </td>
          </tr>
          <tr>
            <td>Refill</td>
            <td>+1 every {s(V2.refillMs)}</td>
          </tr>
          <tr>
            <td>Not enough</td>
            <td className="tv-nopips">NO PIPS</td>
          </tr>
        </tbody>
      </table>
    ),
  },
  // Spell sizes
  { title: 'Light', ch: CH.sizes, cast: ['I', 'line'], lines: ['Fast and small', dmg(0)], try: { kind: 'mark', el: 'I' } },
  { title: 'Heavy', ch: CH.sizes, cast: ['E', 'h'], lines: ['Slower and bigger', dmg(1)], try: { kind: 'mark', el: 'E' } },
  {
    title: 'Signature',
    ch: CH.sizes,
    vis: () => (
      <div className="tv-row">
        {['F', 'I', 'W', 'L', 'E'].map((e) => (
          <Shape key={e} shape={SIGNATURE[e]} el={e} />
        ))}
      </div>
    ),
    lines: ["Each element's own drawing", sigDmg, `Costs ${V2.sigPips} pips`],
  },
  // Defense
  {
    title: 'Who beats who',
    ch: CH.defense,
    vis: () => (
      <div className="tv-beats">
        <BeatsRing />
        <p className="tv-pair">
          <b style={{ color: ELEMENTS.A.color }}>A</b> ⇄ <b style={{ color: ELEMENTS.U.color }}>U</b>
        </p>
      </div>
    ),
    lines: ['Arrow: beats'],
  },
  { title: 'Counterspell', ch: CH.defense, cast: ['W', 'circle'], lines: ['They charge Fire? Water beats Fire', 'It silences them'], try: { kind: 'counter' } },
  {
    title: 'Parry',
    ch: CH.defense,
    vis: () => (
      <div className="tv-eq">
        <HandImg kind="open" push />
        <HandImg kind="open" push />
      </div>
    ),
    lines: ['Push both hands just as it hits', 'It flies back at them'],
    try: { kind: 'parry' },
  },
  // Marks
  {
    title: 'Marks',
    ch: CH.marks,
    vis: () => (
      <div className="tv-row">
        {['F', 'I', 'W', 'L', 'E'].map((e) => (
          <MarkIcon key={e} el={e} />
        ))}
      </div>
    ),
    lines: ['Your spell leaves a mark on the enemy', `One at a time. It lasts ${s(V2.markMs)}`],
  },
  {
    title: 'Change a mark',
    ch: CH.marks,
    vis: () => (
      <div className="tv-eq">
        <MarkIcon el="L" />
        <span>+</span>
        <Shape shape="h" el="E" />
        <span>=</span>
        <MarkIcon el="E" />
      </div>
    ),
    lines: ['A heavy swaps it for its own'],
    try: { kind: 'replace', from: 'L', el: 'E' },
  },
  {
    title: 'What marks do',
    ch: CH.marks,
    rows: [markRow('F', 'Burns them every second'), markRow('I', 'Their pips refill at half speed'), markRow('W', 'Their next spell leaves no mark')],
  },
  {
    title: 'Static',
    ch: CH.marks,
    vis: () => (
      <div className="tv-pulse" aria-hidden>
        {[0, 1].map((k) => (
          <span key={k}>
            <i className="on">0.5 s</i>
            <i>1 s</i>
          </span>
        ))}
      </div>
    ),
    lines: ['Sparks on: they can’t throw, counter or parry', 'Sparks off: they can'],
  },
  {
    title: 'Rooted',
    ch: CH.marks,
    vis: () => (
      <div className="tv-eq">
        <MarkIcon el="E" />
      </div>
    ),
    lines: ['Their spells don’t slow down, but they’re easier to parry', `Your timing window: ${V2.parryWindow} ms becomes ${V2.rootedParryMs} ms`],
  },
  {
    title: 'Signature effects',
    ch: CH.marks,
    rows: [
      ['Meteor', 'Doubles their burn', ELEMENTS.F.color],
      ['Frozen Prison', 'Silences them 1 s', ELEMENTS.I.color],
      ['Tidal Wave', 'Heals you. Their mark becomes Soaked', ELEMENTS.W.color],
    ],
  },
  {
    title: 'Signature effects',
    ch: CH.marks,
    rows: [
      ['Thunderbolt', 'Sets off a reaction, and the mark stays', ELEMENTS.L.color],
      ['Earthquake', 'Cancels their drawing', ELEMENTS.E.color],
    ],
  },
  // Angelic and Unholy
  {
    title: 'Angelic',
    ch: CH.magic,
    lines: ['Sign A. Each costs 1 pip'],
    rows: [
      [<><Shape shape="star" el="A" /> Heal</>, `+${V2.heal} HP. Clears your mark`, ELEMENTS.A.color],
      [<><Shape shape="hourglass" el="A" /> Regenerate</>, `+${V2.regen.amount * V2.regen.ticks} HP over ${s(V2.regen.ticks * 500)}`, ELEMENTS.A.color],
      [<><Shape shape="aegis" el="A" /> Aegis</>, `${V2.aegis} armor`, ELEMENTS.A.color],
    ],
  },
  {
    title: 'Unholy',
    ch: CH.magic,
    lines: ['Sign U. Each costs 1 pip'],
    rows: [
      [<><Shape shape="scythe" el="U" /> Doom</>, `Hit within ${s(V2.doomMs)} or take ${V2.doomDmg}`, ELEMENTS.U.color],
      [<><Shape shape="veil" el="U" /> Shroud</>, 'Hides your casting', ELEMENTS.U.color],
      [<><Shape shape="blade" el="U" /> Execute</>, `${V2.execute.marked} damage on a marked enemy`, ELEMENTS.U.color],
    ],
  },
  // Reactions
  {
    title: 'Reactions',
    ch: CH.reactions,
    vis: () => (
      <div className="tv-eq">
        <MarkIcon el="W" />
        <span>+</span>
        <Shape shape="h" el="L" />
        <span>=</span>
        <b>Storm!</b>
      </div>
    ),
    lines: ['Hit a mark with a heavy of an element it reacts with', 'The mark is used up'],
  },
  ...REACTIONS.map(
    (r): Card => ({
      title: rxName(r.mark, r.el),
      ch: CH.reactions,
      vis: () => (
        <div className="tv-eq">
          <MarkIcon el={r.mark} />
          <span>+</span>
          <Sign el={r.el} />
          <Shape shape="h" el={r.el} />
        </div>
      ),
      lines: [r.does],
      try: { kind: 'react', mark: r.mark, el: r.el },
    }),
  ),
  { title: 'Sudden death', ch: CH.basics, lines: [`After ${V2.suddenDeathMs / 60000} min`, 'No healing', `Damage ×${V2.suddenDeathDamage}`] },
]
const LAST = CARDS.length // the "You're ready" card

const press = (fn: () => void) => ({
  onPointerDown: (e: React.PointerEvent) => {
    if (e.button === 0) fn()
  },
  onClick: (e: React.MouseEvent) => {
    if (e.detail === 0) fn()
  },
})

/** The cast picture shown on the bar while trying. */
function tryCast(t: Try): [string, string] | null {
  if (t.kind === 'mark') return [t.el, 'line']
  if (t.kind === 'replace' || t.kind === 'react') return [t.el, 'h']
  if (t.kind === 'counter') return ['W', 'circle']
  return null
}
function tryLine(t: Try) {
  if (t.kind === 'charge') return 'Sign F and hold it'
  if (t.kind === 'parry') return 'Push both hands as it hits'
  if (t.kind === 'counter') return 'It charges Fire. Counter before it throws'
  if (t.kind === 'chain') return 'Lightning heavy, a light, then a heavy'
  return null
}
/** Did it work? Read from the fight's own words (its floats), so this is what you see too. */
function success(t: Try, f: Snapshot, since: number, reactions: number) {
  const fresh = f.floats.filter((x) => x.t >= since)
  if (t.kind === 'charge') return f.charge?.player ? 'Charged!' : null
  if (t.kind === 'parry') return fresh.find((x) => x.side === 'player' && x.text === 'Reflected!')?.text ?? null
  if (t.kind === 'counter') return fresh.find((x) => x.side === 'enemy' && x.text === 'Countered!')?.text ?? null
  if (t.kind === 'mark' || t.kind === 'replace') return fresh.find((x) => x.side === 'enemy' && x.text === MARK_NAMES[t.el])?.text ?? null
  if (t.kind === 'chain') return reactions >= 2 ? 'Chain!' : null // counted as they happen (floats fade after 1.2 s)
  return fresh.find((x) => x.side === 'enemy' && x.text === `${rxName(t.mark, t.el)}!`)?.text ?? null
}

function FistsHint({ what }: { what: string }) {
  return (
    <p className="tut-hands">
      <HandImg kind="fist" />
      <span>
        <b>Close both fists</b>
        <small>{what}</small>
      </span>
      <HandImg kind="fist" />
    </p>
  )
}

export function Tutorial({ fight, onHome, drawHand, onTry, onMark, hands }: { fight: Snapshot; onHome: () => void; drawHand: Hand; onTry: (kind: 'parry' | 'counter' | 'two' | null) => void; onMark: (el: string, pulses?: number) => void; hands: MutableRefObject<TutHands | null> }) {
  const [i, setI] = useState(0)
  const [trying, setTrying] = useState(false)
  const [done, setDone] = useState(() => new Set<number>())
  const [boom, setBoom] = useState<string | null>(null)
  const since = useRef(0)
  const reacted = useRef(false) // the chain try: its first reaction happened (stop putting Soaked back)
  const seenRx = useRef(new Set<number>()) // reactions on the dummy since the try started
  const body = useRef<HTMLDivElement>(null)
  const card = CARDS[i]
  const c: Ctx = { signHand: drawHand === 'right' ? 'Left' : 'Right', drawHand: drawHand === 'right' ? 'Right' : 'Left' }
  const go = (d: number) => setI((x) => Math.max(0, Math.min(LAST, x + d)))
  const startTry = () => {
    if (!card?.try) return
    since.current = performance.now()
    reacted.current = false
    seenRx.current = new Set()
    setBoom(null)
    setTrying(true)
    const t = card.try
    onTry(t.kind === 'parry' || t.kind === 'counter' ? t.kind : null)
    if (t.kind === 'react') onMark(t.mark)
    if (t.kind === 'mark') onMark('') // a light only marks a target with no mark
    if (t.kind === 'replace') onMark(t.from, 3)
    if (t.kind === 'chain') onMark('W')
  }
  const stopTry = () => {
    setTrying(false)
    setBoom(null)
    onTry(null)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  // A new card: any try stops; a card with nothing to do counts as done once seen.
  useEffect(() => {
    if (trying) stopTry()
    if (card && !card.try) setDone((d) => (d.has(i) ? d : new Set(d).add(i)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i])
  // Hands-free. Both fists: on a card, try it (or next page); trying, only once it worked (then next page).
  const latest = useRef({ startTry, stopTry, go, card, trying, boom, i })
  latest.current = { startTry, stopTry, go, card, trying, boom, i }
  const next = () => {
    const l = latest.current
    if (l.trying) l.stopTry()
    setI((x) => (x === l.i ? Math.min(LAST, x + 1) : x))
  }
  useEffect(() => {
    hands.current = {
      next: () => {
        const l = latest.current
        if (l.trying) return void (l.boom && next())
        if (l.card?.try) l.startTry()
        else if (l.card) l.go(1)
      },
      scroll: (px) => body.current?.scrollBy({ top: px }),
      canCast: () => latest.current.trying,
    }
    return () => {
      hands.current = null
    }
  }, [hands])
  // While trying: the dummy keeps the mark it needs (put back if it fades) until the step is done.
  const t = trying ? card?.try : undefined
  const dummyMark = fight.mark?.enemy?.el ?? null
  for (const x of fight.floats) if (x.side === 'enemy' && x.t >= since.current && REACTION_TEXT.has(x.text)) seenRx.current.add(x.id)
  if (seenRx.current.size) reacted.current = true
  useEffect(() => {
    if (!t || boom) return
    if (t.kind === 'react' && dummyMark !== t.mark) onMark(t.mark)
    if (t.kind === 'replace' && !dummyMark) onMark(t.from, 3)
    if (t.kind === 'chain' && !reacted.current && !dummyMark) onMark('W')
  }, [t, dummyMark, boom]) // eslint-disable-line react-hooks/exhaustive-deps
  // It worked: a big callout over the arena; the card waits for you to move on.
  const hit = t ? success(t, fight, since.current, seenRx.current.size) : null
  useEffect(() => {
    if (!hit || boom) return
    setBoom(hit)
    setDone((d) => new Set(d).add(i))
  }, [hit]) // eslint-disable-line react-hooks/exhaustive-deps

  const bar = (
    <nav className="tut-bar" aria-label="Tutorial steps">
      {CARDS.map((x, k) => (
        <button key={k} className={`tut-seg ${done.has(k) ? 'done' : ''}`} style={{ color: x.ch.color }} onClick={() => setI(k)} aria-label={`${x.title}${done.has(k) ? ' (done)' : ''}`} aria-current={k === i ? 'step' : undefined} />
      ))}
    </nav>
  )

  if (!card)
    return (
      <div className="tutorial v2">
        <b className="result">You're ready!</b>
        <p className="tut-tip v2-end">Every spell is in the Spellbook. Try them on the Training dummy, then climb the Tower.</p>
        <div className="row">
          <button className="small" {...press(() => go(-1))} aria-label="Previous step">
            <Chevron dir="left" />
          </button>
          <HomeButton onClick={onHome} />
        </div>
        {bar}
      </div>
    )

  if (t) {
    const tc = tryCast(t)
    const line = tryLine(t)
    return (
      <>
        {boom && (
          <div className="tut-boom-wrap" aria-live="polite">
            <b className="tut-boom">Nice!</b>
          </div>
        )}
        <div className="tut-trybar">
          <b>{boom ? 'Nice!' : card.title}</b>
          {!boom && tc && <Cast el={tc[0]} shape={tc[1]} c={c} />}
          {!boom && line && <p>{line}</p>}
          {boom && <FistsHint what="for the next page" />}
          <div className="row">
            <button className="small" {...press(stopTry)}>
              Back
            </button>
            {boom && (
              <button className="small tut-try" {...press(next)}>
                Next
              </button>
            )}
          </div>
        </div>
      </>
    )
  }

  return (
    <div className="tutorial v2">
      <div className="tut-card book-card">
        <span className="book-chapter" style={{ background: card.ch.color }}>
          {card.ch.name}
        </span>
        <div className="tut-head">
          <b className="tut-title">{card.title}</b>
          {card.try && done.has(i) && <span className="tut-count">Done</span>}
        </div>
        <div className="tut-body tv" ref={body} key={i}>
          {card.cast && <Cast el={card.cast[0]} shape={card.cast[1]} c={c} />}
          {card.vis?.(c)}
          {card.lines && (
            <div className="tv-lines">
              {card.lines.map((l) => (
                <p key={l}>{l}</p>
              ))}
            </div>
          )}
          {card.rows && (
            <ul className="tv-rows">
              {card.rows.map(([name, does, color], k) => (
                <li key={k} style={{ borderColor: color }}>
                  <b>{name}</b>
                  <span>{does}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <FistsHint what={card.try ? 'to try it' : 'for the next page'} />
        <div className="tut-foot">
          <button className="small" {...press(() => go(-1))} disabled={i === 0} aria-label="Previous step">
            <Chevron dir="left" />
          </button>
          {card.try ? (
            <button className="tut-try" {...press(startTry)}>
              Try it
            </button>
          ) : (
            <span>
              {i + 1} / {LAST + 1}
            </span>
          )}
          <button className="small" {...press(() => go(1))} aria-label="Next step">
            <Chevron dir="right" />
          </button>
        </div>
      </div>
      {bar}
    </div>
  )
}
