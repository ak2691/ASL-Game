// Tutorial (rules: plans/reactions.md, plans/spell-redesign.md). Cards that explain; "Try it" shrinks the card to a
// bar so you can see the dummy, sets it up (a mark to react with, or heavies to parry) and waits for you to do it.
// Numbers come from combat.ts (V2).
import { useEffect, useRef, useState } from 'react'
import { Chevron, HomeButton } from './HomeCorner'
import { SHAPE_PATHS, SHAPE_STARTS } from './shapePaths'
import { ELEMENTS, FORMS, SIGNATURE } from './spells'
import { MARK_NAMES, REACTION_NAMES, V2, reactionOf } from './combat'
import type { Snapshot } from './battle'
import type { Hand } from './recognition'

const s = (ms: number) => `${ms / 1000} s`
const pc = (f: number) => `${Math.round(f * 100)}%`
const ELS = ['F', 'I', 'W', 'L', 'E']
const CH = {
  basics: { name: 'Basics', color: '#ff9f1c' },
  marks: { name: 'Marks', color: '#f783ac' },
  reactions: { name: 'Reactions', color: '#2ec4b6' },
  defense: { name: 'Defense', color: '#4dabf7' },
  magic: { name: 'Angelic & Unholy', color: '#ffd23f' },
}

/** What "Try it" sets up and waits for. */
type Try =
  | { kind: 'mark'; el: string } // cast a light of `el`: its mark shows up on the dummy
  | { kind: 'react'; mark: string; el: string } // the dummy wears `mark`; a heavy of `el` sets off the reaction
  | { kind: 'parry' } // the dummy throws heavy Earth; parry one
interface Card {
  title: string
  ch: { name: string; color: string }
  points: string[]
  rows?: [string, string, string?][] // name, what it does, its color
  sign?: string
  shape?: string
  try?: Try
}

const reactsWith = (el: string) => ELS.filter((e) => reactionOf(el, e)).map((e) => ELEMENTS[e].name).join(', ')
const markRow = (el: string, does: string): [string, string, string] => [`${MARK_NAMES[el]} (${ELEMENTS[el].name})`, does, ELEMENTS[el].color]
const rxName = (a: string, b: string) => REACTION_NAMES[reactionOf(a, b)!]

/** One card per reaction: the mark the dummy wears, the heavy that sets it off, and what it does. */
const REACTIONS: { mark: string; el: string; ender: boolean; does: string }[] = [
  { mark: 'F', el: 'E', ender: true, does: `Burns them for ${V2.magma} over 4 s.` },
  { mark: 'F', el: 'I', ender: true, does: `${V2.thermal} damage, and the spell that sets it off can't be parried.` },
  { mark: 'I', el: 'E', ender: true, does: `${V2.shatter} damage. Breaks Aegis and Blessed.` },
  { mark: 'L', el: 'F', ender: true, does: `${V2.plasma} damage. Knocks off their charge and empties that element's pips.` },
  { mark: 'W', el: 'L', ender: false, does: `Static for ${s(V2.stormMs)}: their throws fizzle while it's lit.` },
  { mark: 'I', el: 'W', ender: false, does: `They can't sign, draw or throw for ${s(V2.freezeMs)}.` },
  { mark: 'W', el: 'E', ender: false, does: 'Their next spell flies at half speed, so it is easy to parry.' },
  { mark: 'I', el: 'L', ender: false, does: `They can't parry for ${s(V2.hailMs)}, and static.` },
]

const CARDS: Card[] = [
  {
    title: 'Cast a spell',
    ch: CH.basics,
    sign: 'F',
    shape: 'line',
    points: [
      'Sign a letter with one hand and hold it: your hand charges with that element.',
      "Draw the shape with your other hand's index finger, then open the signing hand.",
      'Push the open hand at the camera to throw.',
      'A light (one line) leaves its element\'s mark. Fire leaves Burning.',
    ],
    try: { kind: 'mark', el: 'F' },
  },
  {
    title: 'Three sizes',
    ch: CH.basics,
    points: [
      'Light: one line. Fast, small, and it leaves a mark on a target with no mark.',
      'Heavy: an H. Slower and bigger. On a mark it reacts with, it sets off a reaction.',
      `Signature: each element's own drawing. The biggest hit, and it costs ${V2.sigPips} pips.`,
    ],
  },
  {
    title: 'Pips',
    ch: CH.basics,
    points: [
      `${V2.pips} pips per element, and ${V2.pips} for parry. Lights, heavies and counterspells use 1, signatures ${V2.sigPips}.`,
      `One comes back every ${s(V2.refillMs)}. Unholy costs HP instead.`,
      `From an empty element: ${pc(V2.emptyPower)} damage and nothing else (no mark, no reaction, a counter fails).`,
      "Yours show under your bar. On a foe only the empty ones show: they can't counter with those.",
    ],
  },
  {
    title: 'Who beats who',
    ch: CH.basics,
    points: ['Water beats Fire, Fire beats Ice, Ice beats Earth, Earth beats Lightning, Lightning beats Water.', 'Angelic and Unholy beat each other.', 'You counter with the element that beats theirs.'],
  },
  {
    title: 'How marks work',
    ch: CH.marks,
    points: [
      'One mark at a time. A light only marks a target with no mark.',
      'A heavy or signature on a mark: a reaction if the two react, otherwise it replaces the mark.',
      `A mark lasts ${s(V2.markMs)}: the bar under its icon shows what's left.`,
      'The letters next to a mark are the elements that react with it.',
    ],
  },
  {
    title: 'The five marks',
    ch: CH.marks,
    points: ['Each mark does something on its own, even if it never reacts.'],
    rows: [
      markRow('F', 'Burns, a little more every second'),
      markRow('I', 'Their pips refill at half speed'),
      markRow('W', 'The next mark they leave washes away'),
      markRow('L', 'Their throws fizzle while the sparks are lit'),
      markRow('E', `Their spells are easier to parry: ${V2.parryWindow * V2.rootedParry} ms instead of ${V2.parryWindow}`),
    ],
  },
  {
    title: 'Reactions',
    ch: CH.reactions,
    points: [
      'A heavy or signature on a mark it reacts with sets off a reaction. The mark is used up.',
      'Enders hit hard. Extenders open a window: mark them again and set off another.',
      `A heavy sets off ${pc(V2.heavyReaction)} of a reaction, a signature all of it. The second in a chain is ${pc(V2.chainScale)}, and only one extender per chain opens a window.`,
      'Fire + Water and Earth + Lightning never react. Next: each one, on the dummy.',
    ],
  },
  ...REACTIONS.map(
    (r): Card => ({
      title: rxName(r.mark, r.el),
      ch: CH.reactions,
      sign: r.el,
      shape: 'h',
      points: [`${MARK_NAMES[r.mark]} (${ELEMENTS[r.mark].name}'s mark) + a ${ELEMENTS[r.el].name} heavy. Either order works.`, `${r.ender ? 'Ender' : 'Extender'}: ${r.does}`],
      try: { kind: 'react', mark: r.mark, el: r.el },
    }),
  ),
  {
    title: 'Counterspell',
    ch: CH.defense,
    sign: 'W',
    shape: 'circle',
    points: [
      'They charge Fire? Water beats Fire: sign W, draw a circle with a line through it, push.',
      `If they still hold the element yours beats, they're silenced until your next hit (up to ${s(3000)}) and get your mark.`,
      "Any element's counterspell stops a heal.",
    ],
  },
  {
    title: 'Parry',
    ch: CH.defense,
    points: [
      `Push both hands at the camera in the last ${V2.parryWindow} ms before a spell hits you. Against a Rooted foe, ${V2.parryWindow * V2.rootedParry} ms.`,
      `It goes back at full power, then ${pc(V2.reflect[1])}. Each push uses a parry pip; a miss staggers you for 1 s.`,
      'The rings on the dummy show when to push.',
    ],
    try: { kind: 'parry' },
  },
  {
    title: 'Angelic',
    ch: CH.magic,
    points: [
      `Heal: +${V2.heal}, and clears your mark, Doom and static.`,
      `Regenerate: +${V2.regen.amount * V2.regen.ticks} over ${s(V2.regen.ticks * 500)}. A counterspell ends it.`,
      `Aegis: ${V2.aegis} armor, plus Blessed: the next reaction or Execute on you fizzles. Shatter breaks it.`,
    ],
  },
  {
    title: 'Unholy',
    ch: CH.magic,
    points: [
      `Costs HP instead of pips: Doom ${V2.hpCost.scythe}, Shroud ${V2.hpCost.veil}, Execute ${V2.hpCost.blade}.`,
      `Doom: they must land a spell within ${s(V2.markMs)} or take ${V2.doomDmg}. No healing while Doomed.`,
      'Shroud: hides your charge and drawing.',
      `Execute: ${V2.execute.marked} on any mark (it uses it up), ${V2.execute.base} otherwise.`,
    ],
  },
  {
    title: 'Sudden death',
    ch: CH.basics,
    points: [`After ${V2.suddenDeathMs / 60000} minutes, healing stops and damage is ${V2.suddenDeathDamage}×. Not on the Training dummy.`],
  },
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

/** What to do, said on the bar while trying. */
function tryLine(t: Try) {
  if (t.kind === 'parry') return 'The dummy throws heavy Earth. Push both hands as it arrives.'
  if (t.kind === 'mark') return `Sign ${t.el}, draw a line, open your hand, push.`
  return `The dummy is ${MARK_NAMES[t.mark]}. Sign ${t.el}, draw an H, open your hand, push.`
}
/** The float that says it worked (floats are the fight's own words, so this is what you see too). */
function success(t: Try, f: Snapshot, since: number) {
  const fresh = f.floats.filter((x) => x.t >= since)
  if (t.kind === 'parry') return fresh.find((x) => x.side === 'player' && x.text === 'Reflected!')?.text ?? null
  if (t.kind === 'mark') return fresh.find((x) => x.side === 'enemy' && x.text === MARK_NAMES[t.el])?.text ?? null
  const name = `${rxName(t.mark, t.el)}!`
  return fresh.find((x) => x.side === 'enemy' && x.text === name)?.text ?? null
}

export function Tutorial({ fight, onHome, drawHand, onTry, onMark }: { fight: Snapshot; onHome: () => void; drawHand: Hand; onTry: (kind: 'parry' | 'two' | null) => void; onMark: (el: string) => void }) {
  const [i, setI] = useState(0)
  const [trying, setTrying] = useState(false)
  const [done, setDone] = useState(() => new Set<number>())
  const [boom, setBoom] = useState<string | null>(null)
  const since = useRef(0)
  const card = CARDS[i]
  const go = (d: number) => setI((x) => Math.max(0, Math.min(LAST, x + d)))
  const startTry = () => {
    if (!card?.try) return
    since.current = performance.now()
    setBoom(null)
    setTrying(true)
    onTry(card.try.kind === 'parry' ? 'parry' : null)
    if (card.try.kind === 'react') onMark(card.try.mark)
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
  // Trying a reaction: the dummy keeps its mark (put back if it fades or changes) until the reaction happens.
  const t = trying ? card?.try : undefined
  const dummyMark = fight.mark?.enemy?.el ?? null
  useEffect(() => {
    if (t?.kind === 'react' && !boom && dummyMark !== t.mark) onMark(t.mark)
  }, [t, dummyMark, boom]) // eslint-disable-line react-hooks/exhaustive-deps
  // It worked: a big callout over the arena, then back to the cards, on to the next one.
  const hit = t ? success(t, fight, since.current) : null
  useEffect(() => {
    if (!hit || boom) return
    setBoom(hit)
    setDone((d) => new Set(d).add(i))
  }, [hit]) // eslint-disable-line react-hooks/exhaustive-deps
  // Timed from the callout itself (the float that triggered it fades sooner).
  useEffect(() => {
    if (!boom || !trying) return
    const k = setTimeout(() => {
      stopTry()
      setI((x) => (x === i ? x + 1 : x))
    }, 2600)
    return () => clearTimeout(k)
  }, [boom]) // eslint-disable-line react-hooks/exhaustive-deps

  const bar = (
    <nav className="tut-bar" aria-label="Tutorial steps">
      {CARDS.map((c, k) => (
        <button key={k} className={`tut-seg ${done.has(k) ? 'done' : ''}`} style={{ color: c.ch.color }} onClick={() => setI(k)} aria-label={`${c.title}${done.has(k) ? ' (done)' : ''}`} aria-current={k === i ? 'step' : undefined} />
      ))}
    </nav>
  )

  if (!card)
    return (
      <div className="tutorial v2">
        <b className="result">You're ready!</b>
        <p className="tut-tip v2-end">Keep practicing on the Training dummy, then climb the Tower.</p>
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
    const r = t.kind === 'react' ? REACTIONS.find((x) => x.mark === t.mark && x.el === t.el) : null
    return (
      <>
        {boom && (
          <div className="tut-boom-wrap" aria-live="polite">
            <b className="tut-boom">{boom}</b>
            {r && <p className="tut-boom-does">{r.does}</p>}
          </div>
        )}
        <div className="tut-trybar">
          <b>{card.title}</b>
          <p>{boom ? 'Nice!' : tryLine(t)}</p>
          <button className="small" {...press(stopTry)}>
            Back to the card
          </button>
        </div>
      </>
    )
  }

  const el = card.sign ? ELEMENTS[card.sign] : null
  const shape = card.shape
  return (
    <div className="tutorial v2">
      <div className="tut-card book-card" style={el ? { color: el.color } : undefined}>
        <span className="book-chapter" style={{ background: card.ch.color }}>
          {card.ch.name}
        </span>
        <div className="tut-head">
          <b className="tut-title">{card.title}</b>
          {card.try && done.has(i) && <span className="tut-count">Done</span>}
        </div>
        <div className="tut-body">
          {card.sign && shape && (
            <div className="tut-demo" style={{ flexDirection: drawHand === 'left' ? 'row-reverse' : 'row' }}>
              <figure>
                <b className="tut-hand">{drawHand === 'right' ? 'Left hand' : 'Right hand'}</b>
                <div className="tut-signs">
                  <img src={`/asl/${card.sign}.svg`} alt={`ASL letter ${card.sign}`} />
                </div>
                <figcaption>Sign {card.sign}</figcaption>
              </figure>
              <figure>
                <b className="tut-hand">{drawHand === 'right' ? 'Right hand' : 'Left hand'}</b>
                <svg viewBox="0 0 40 40" key={i} role="img" aria-label={`Draw: ${FORMS[shape]}`}>
                  <path d={SHAPE_PATHS[shape]} className="tut-ghost" />
                  <path d={SHAPE_PATHS[shape]} pathLength={1} className="tut-draw" />
                  <circle cx={SHAPE_STARTS[shape][0]} cy={SHAPE_STARTS[shape][1]} r="2" fill="#fff" />
                </svg>
                <figcaption>{shape === SIGNATURE[card.sign] ? FORMS[shape] : shape === 'h' ? 'Heavy' : FORMS[shape]}</figcaption>
              </figure>
            </div>
          )}
          <ul className="tut-basics">
            {card.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          {card.rows && (
            <ul className="tut-basics v2-rows">
              {card.rows.map(([name, does, color]) => (
                <li key={name}>
                  <b style={{ color }}>{name}</b>
                  <br />
                  {does}
                </li>
              ))}
            </ul>
          )}
          {card.try?.kind === 'react' && <p className="tut-tip">{`${MARK_NAMES[card.try.mark]} reacts with ${reactsWith(card.try.mark)}.`}</p>}
        </div>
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
