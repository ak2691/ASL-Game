import { Chevron, HomeButton } from './HomeCorner'
// Tutorial: cast every spell once on the dummy. Each step shows the ASL letter, an animated
// drawing of the shape, and one short tip. A step passes when that spell is thrown.
import { useEffect, useRef, useState } from 'react'
import { COMBOS_ON, COMBO_SHAPE, COUNTER, FORMS, SIGNATURE, chargeInfo, signsFor, spellName } from './spells'
import { SHAPE_PATHS, SHAPE_STARTS } from './shapePaths'
import type { Snapshot } from './battle'
import { EXECUTE, AEGIS_HP, AEGIS_RETURN, COUNTER_CUTOFF, COUNTER_DRAIN, DOOM_DMG, GROUNDED_MS, MAGMA, REGEN, SHROUD_MS, SUNFIRE, THERMAL, COUNTER_SILENCE_MS, DOOM_MS, GLACIER_MS, PARRY_MISS_MS, PARRY_WINDOWS, POWER_DECAY_MS, POWER_FLOOR, POWER_STEP, GRAVE, PLASMA, LOB_PULL_MS, LOB_MIN_MS, LOB_FLY, LOB_PARRY_MS, STORM, STEAM_SOAK, TIDAL_WASH_CUTOFF, TWILIGHT_EXPOSE, TWILIGHT_GUARD, TWILIGHT_MS, BLESS, SOAK } from './combat'
import type { Hand } from './recognition'
import { IconLegend } from './effects'
import { LEGEND_HAND, type RowIcon } from './statusIcons'

interface Step {
  el: string
  shape: string
  tip?: string
}

const secs = (ms: number) => `${ms / 1000} second${ms === 1000 ? "" : "s"}`
const pct = (f: number) => `${Math.round(f * 100)}%`

// Numbers come from combat.ts so the tips never go stale.
const TIPS: Record<string, string> = {
  'F line': 'Hold F, trace a line, then open your hand and push it quickly at the camera.',
  'F h': 'Both posts run the full height.',
  'F flame': 'Signatures hit harder but are stricter. Exactly 4 spikes.',
  'I line': "A wrong shape fizzles: no throws for 0.5 s.",
  'W line': `Heals you half its damage and Soaks them: their next Lightning hit +${pct(SOAK.bonus)}.`,
  'W spiral': `Start in the middle and spiral out. At ${pct(TIDAL_WASH_CUTOFF)}+ power it washes away their buffs.`,
  'E line': `Grounds them: their power stops coming back for ${secs(GROUNDED_MS.light)}.`,
  'E h': `Grounds them for ${secs(GROUNDED_MS.heavy)}.`,
  'E battlements': `Grounds them for ${secs(GROUNDED_MS.quake)}. Knocks off their charge at 100% Earth power.`,
  'L line': "Static: their throws fizzle while it's on.",
  'A star': `Heals and clears curses. Your next hit +${pct(BLESS.bonus)}.`,
  'A hourglass': `Heals ${REGEN.amount} every 0.5 s for 2.5 s.`,
  'A aegis': `Stores up to ${AEGIS_HP} of the hits you take. Push with nothing ready to send ${pct(AEGIS_RETURN)} back.`,
  'U scythe': `Throw a spell within ${secs(DOOM_MS)} or take ${DOOM_DMG}.`,
  'U veil': `Hides your casting for ${secs(SHROUD_MS)}.`,
  'U blade': 'Double damage on a cursed target.',
  'magma volcano': `Sign C, F, E, then draw. Burns ${MAGMA[1]} over 5 s.`,
  'storm cloud': `${STORM.count} pulses of ${STORM.pulse}. Throwing in one costs them ${STORM.zap}.`,
  'glacier iceberg': `Lands after ${secs(GLACIER_MS)} and can't be parried. A Fire counterspell stops it.`,
  'twilight yinyang': `For ${secs(TWILIGHT_MS)}: you take ${pct(TWILIGHT_GUARD)} less, they take +${pct(TWILIGHT_EXPOSE)}.`,
  'steam puff': `Their attacks miss until ${STEAM_SOAK} damage has missed.`,
  'thermal thermo': `Burns ${THERMAL.burn}. Their next hit taken +${pct(THERMAL.chill)}.`,
  'plasma plasma': `Their power drops as low as ${pct(PLASMA.cap)}. Knocks off their charge at ${pct(PLASMA.cutoff)}+ power.`,
  'sunfire sun': `Burns ${SUNFIRE[1]} over 6 s and heals you the same.`,
  'grave tomb': `No healing or armor for them for ${secs(GRAVE.ms)}.`,
  'W circle': `Sign the element that beats theirs, then draw this. Stuns them up to ${secs(COUNTER_SILENCE_MS)} and drains that element ${pct(COUNTER_DRAIN * POWER_STEP)}.`,
  'A circle': 'Angelic beats Unholy. Any counterspell also stops a heal.',
  'U circle': 'Unholy beats Angelic. It also shatters an Aegis onto its holder.',
  'CIW circle': 'Sign C and the two elements that beat the combo, then draw this.',
}

/** How to draw each shape: count and orientation. */
const HINTS: Record<string, string> = {
  line: 'Any direction',
  h: 'One stroke: down, back up to the middle, across, then the other side',
  flame: 'A circle, then four spikes along its top',
  cage: 'A square, then both diagonals, in one stroke',
  zigzag7: '7 lines',
  battlements: '3 towers, flat side down',
  spiral: 'From the middle out, either way round',
  star: '5 lines, point up',
  hourglass: 'Top, diagonal, bottom, diagonal back',
  circle: 'A circle, then a diagonal line through it',
  aegis: 'Shield outline, then a line up the middle',
  mirror: 'Sideways 8',
  scythe: 'Up, a big blade out and back, then cross the handle twice',
  veil: 'Three loops in a row',
  blade: 'A box, a blade under it, a post on top',
  volcano: 'Slopes, a loop on top, then the base',
  cloud: 'Exactly four bumps, then a bolt of three lines out the bottom',
  iceberg: 'Waterline, the peaks, then the big part below',
  yinyang: 'A circle, an S through it, then both dots',
  puff: 'Three humps on top, one each side, three below',
  thermo: 'A thermometer, then a zigzag crack across it',
  plasma: 'Exactly 3 loops from the middle, a line straight up, then the circle',
  sun: 'Exactly 8 points all the way round',
  tomb: 'A tombstone, then a cross inside',
}

/** Read-only cards before the first spell: how a cast works and what drops a drawing. */
/** One read-only card before the first spell. How to cast is on each spell card itself. */
const BASICS: { title: string; points: string[] }[] = [
  {
    title: 'Get set up',
    points: [
      'Sit about an arm’s length from the camera.',
      'Keep both hands inside the frame the whole time.',
      'One hand signs the spell’s letter, the other draws with its index tip (change which in Settings).',
      'Bright, even light helps. Avoid a window behind you.',
    ],
  },
]

/** Read-only cards after the spells: things you can't practise on the dummy. */
type TryKind = 'parry' | 'two' | 'counter' | 'lob'
const END: { title: string; points: string[]; try?: TryKind; icons?: RowIcon[] }[] = [
  {
    title: 'Status',
    points: [
      "Can't act: a ring on your hand drains as the timer.",
      'Other statuses sit under each health bar. Red edge hurts, green helps.',
    ],
    icons: LEGEND_HAND,
  },
  {
    title: 'Power',
    points: [
      `Each cast lowers that element's power ${pct(POWER_STEP)}. Lights, Angelic and counterspells ${pct(POWER_STEP / 2)}.`,
      `It comes back ${pct(POWER_STEP)} every ${secs(POWER_DECAY_MS)}, never below ${pct(POWER_FLOOR)}.`,
      'Low power means smaller numbers: damage, heals, chill, durations.',
      `On-or-off effects need ${pct(COUNTER_CUTOFF)}+ power: counterspells, static, Plasma's knockdown.`,
      'Rotate elements to stay strong. Earth stops your power coming back.',
    ],
  },
  {
    title: 'Slow spell',
    try: 'lob',
    points: [
      'With a heavy or bigger attack ready, pull your hand back, hold, then push.',
      `Hold ${secs(LOB_MIN_MS)} to ${secs(LOB_PULL_MS)}. The longer you hold, the slower it flies: up to ${LOB_FLY}× slower. A ring fills on your hand.`,
      'Same damage. It lets you choose when it lands: after your next spell, or off the timing they parry on.',
      `For example: throw a slow Execute, then an Earth light. The light lands first and grounds them, which counts as a curse, so Execute hits for ${EXECUTE.cursed} instead of ${EXECUTE.base}.`,
      `Your opponent sees the same ring on your drawing. Easier to parry: up to +${LOB_PARRY_MS} ms.`,
      "Can't slow: lights, counterspells, Angelic spells, Shroud, Twilight or Glacier.",
    ],
  },
  {
    title: 'Parry',
    try: 'parry',
    points: [
      `Push both hands quickly at the camera just before a hit: ${PARRY_WINDOWS.light} ms for lights, ${PARRY_WINDOWS.heavy} for heavies, ${PARRY_WINDOWS.signature} for signatures, ${PARRY_WINDOWS.combo} for combos. The ring shows when.`,
      'Parried: it flies back at them.',
      'Spells landing together are all caught by one push: a Double parry.',
      `Miss: no throws or parries for ${secs(PARRY_MISS_MS)}.`,
    ],
  },
  {
    title: 'Counterspell',
    try: 'counter',
    points: [
      'Water beats Fire, Fire beats Ice, Ice beats Earth, Earth beats Lightning, Lightning beats Water.',
      `Sign the one that beats theirs, draw a circle with a line, push. Lands while they still hold it: stunned up to ${secs(COUNTER_SILENCE_MS)}.`,
      `It also drains their element ${pct(COUNTER_DRAIN * POWER_STEP)}. Needs ${pct(COUNTER_CUTOFF)}+ power.`,
    ],
  },
  {
    title: 'Two opponents',
    try: 'two',
    points: [
      'With a spell ready, the side your signing hand is on picks the enemy.',
      'Not aiming: it goes to whoever last hit you.',
    ],
  },
]

const STEPS: Step[] = [
  ...['F', 'I', 'W', 'E', 'L'].flatMap((el) => ['line', 'h', SIGNATURE[el]].map((shape) => ({ el, shape }))),
  { el: 'A', shape: 'star' },
  { el: 'A', shape: 'hourglass' },
  { el: 'A', shape: 'aegis' },
  { el: 'U', shape: 'scythe' },
  { el: 'U', shape: 'veil' },
  { el: 'U', shape: 'blade' },
  ...(COMBOS_ON ? Object.entries(COMBO_SHAPE).map(([el, shape]) => ({ el, shape })) : []),
  { el: 'W', shape: COUNTER },
  { el: 'A', shape: COUNTER },
  { el: 'U', shape: COUNTER },
  ...(COMBOS_ON ? [{ el: 'CIW', shape: COUNTER }] : []),
].map((s) => ({ ...s, tip: TIPS[`${s.el} ${s.shape}`] }))

/** The Spellbook chapter a step belongs to (tag and color on the page). */
const CHAPTER = {
  basics: { name: 'Basics', color: '#ff9f1c' },
  elements: { name: 'Elements', color: '#ff5470' },
  signatures: { name: 'Signatures', color: '#6c63ff' },
  magic: { name: 'Angelic & Unholy', color: '#ffd23f' },
  combos: { name: 'Combos', color: '#2ec4b6' },
  defense: { name: 'Defense', color: '#4dabf7' },
  status: { name: 'Status', color: '#b197fc' },
}
const chapterOf = (st: Step) =>
  st.shape === COUNTER ? CHAPTER.defense
  : st.el === 'A' || st.el === 'U' ? CHAPTER.magic
  : st.el in COMBO_SHAPE ? CHAPTER.combos
  : st.shape === 'line' || st.shape === 'h' ? CHAPTER.elements
  : CHAPTER.signatures
const Tag = ({ ch }: { ch: { name: string; color: string } }) => (
  <span className="book-chapter" style={{ background: ch.color }}>
    {ch.name}
  </span>
)

/** Acts on press (pointer down), so fast clicks never get lost; Enter/Space still work. */
const press = (fn: () => void) => ({
  onPointerDown: (e: React.PointerEvent) => {
    if (e.button === 0) fn()
  },
  onClick: (e: React.MouseEvent) => {
    if (e.detail === 0) fn()
  },
})
const LAST = STEPS.length + END.length // the "You're ready" card

export type { TryKind }
export function Tutorial({ notes, onHome, drawHand, onTry }: { notes: Snapshot['notes']; onHome: () => void; drawHand: Hand; onTry: (kind: TryKind | null) => void }) {
  const [i, setI] = useState(-BASICS.length)
  const [trying, setTrying] = useState<TryKind | null>(null)
  const tryIt = (kind: TryKind | null) => {
    setTrying(kind)
    setLastLob(null)
    onTry(kind)
  }
  const [done, setDone] = useState(() => new Set<number>())
  const [lastLob, setLastLob] = useState<number | null>(null) // the Lob try: how full your last hold was
  const seen = useRef(new Set<number>())
  const step = STEPS[i]
  // Page arrows, the same as the Spellbook's: back, page number, forward.
  const total = LAST + BASICS.length
  const nav = (
    <div className="row book-nav tut-nav">
      <button className="small" {...press(() => go(-1))} disabled={i === -BASICS.length} aria-label="Previous step">
        <Chevron dir="left" />
      </button>
      <span>
        {i + BASICS.length + 1} / {total}
      </span>
      <button className="small" {...press(() => go(1))} aria-label="Next step">
        <Chevron dir="right" />
      </button>
    </div>
  )
  const go = (d: number) => setI((x) => Math.max(-BASICS.length, Math.min(LAST, x + d)))
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    if (!step && trying !== 'lob') return
    const want = step ? spellName(step.el, step.shape) : null
    for (const n of notes) {
      if (seen.current.has(n.id)) continue
      seen.current.add(n.id)
      // The Lob try: how full each throw's hold was (only spells that can be lobbed count).
      if (trying === 'lob' && n.side === 'player' && n.lob !== undefined) setLastLob(n.lob)
      if (want && n.side === 'player' && n.ok && n.name === want) {
        setDone((d) => new Set(d).add(i))
        setI((x) => x + 1)
      }
    }
  }, [notes, step, i, trying])

  useEffect(() => {
    if (trying) tryIt(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i])
  useEffect(() => {
    if (i >= STEPS.length && i < LAST) setDone((d) => (d.has(i) ? d : new Set(d).add(i)))
  }, [i])

  if (i < 0) {
    const b = BASICS[i + BASICS.length]
    return (
      <div className="tutorial">
        <div className="tut-card book-card">
          <Tag ch={CHAPTER.basics} />
          <div className="tut-head">
            <b className="tut-title">{b.title}</b>
          </div>
          <div className="tut-body">
            <ul className="tut-basics">
              {b.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            {i === -BASICS.length && <p className="tut-hint">Your camera video stays on your device. It's never saved or shown to anyone.</p>}
            {nav}
          </div>
        </div>
      </div>
    )
  }

  if (i >= STEPS.length && i < LAST) {
    const b = END[i - STEPS.length]
    if (trying)
      // Card minimized: the practice runs, one button brings the card back.
      return (
        <div className="tut-mini">
          <b>
            {trying === 'parry'
              ? 'Parry the heavy Earth'
              : trying === 'counter'
                ? 'It charges Fire: counter with Water'
                : trying === 'lob'
                  ? lastLob === null
                    ? 'Ready a heavy, pull back, hold, push'
                    : lastLob
                      ? `${(1 + (LOB_FLY - 1) * lastLob).toFixed(1)}× slower`
                      : 'Plain throw: hold the pull longer'
                  : 'Aim at a dummy'}
          </b>
          <button {...press(() => tryIt(null))}>Back to the card</button>
        </div>
      )
    return (
      <div className="tutorial">
        <div className="tut-card book-card">
          <Tag ch={b.try === 'parry' || b.try === 'counter' ? CHAPTER.defense : b.try === 'lob' ? CHAPTER.basics : CHAPTER.status} />
          <div className="tut-head">
            <b className="tut-title">{b.title}</b>
            <span className="tut-count">
              {i + 1} / {LAST}
            </span>
          </div>
          <div className="tut-body">
            <ul className="tut-basics">
              {(b.icons ? b.points.slice(0, 1) : b.points).map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            {b.icons && <IconLegend keys={b.icons} />}
            {b.icons && (
              <ul className="tut-basics">
                {b.points.slice(1).map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
            {b.try && (
              <button className="tut-try" {...press(() => tryIt(b.try!))}>
                Try it
              </button>
            )}
            {nav}
          </div>
        </div>
        <ProgressBar at={i} done={done} onPick={setI} />
      </div>
    )
  }

  if (!step)
    return (
      <div className="tutorial">
        <b className="result">You're ready!</b>
        <div className="row">
          <button className="small" {...press(() => go(-1))} aria-label="Previous step">
            <Chevron dir="left" />
          </button>
          <HomeButton onClick={onHome} />
        </div>
        <ProgressBar at={i} done={done} onPick={setI} />
      </div>
    )

  const el = chargeInfo(step.el)
  const signs = signsFor(step.el)
  return (
    <div className="tutorial">
      <div className="tut-card book-card" style={{ color: el.color }}>
        <Tag ch={chapterOf(step)} />
        <div className="tut-head">
          <b className={`tut-title ${spellName(step.el, step.shape).length > 16 ? 'long' : ''}`}>{spellName(step.el, step.shape)}</b>
          <span className="tut-count">
            {i + 1} / {LAST}
          </span>
        </div>
        <div className="tut-body">
          <div className="tut-demo" style={{ flexDirection: drawHand === 'left' ? 'row-reverse' : 'row' }}>
            <figure>
              <b className="tut-hand">{drawHand === 'right' ? 'Left hand' : 'Right hand'}</b>
              <div className={`tut-signs ${signs.length > 1 ? 'multi' : ''}`}>
                {signs.map((l) => (
                  <img key={l} src={`/asl/${l}.svg`} alt={`ASL letter ${l}`} />
                ))}
              </div>
              <figcaption>Sign {signs.join(', then ')}</figcaption>
            </figure>
            <figure>
              <b className="tut-hand">{drawHand === 'right' ? 'Right hand' : 'Left hand'}</b>
              <svg viewBox="0 0 40 40" key={i} role="img" aria-label={`Draw: ${FORMS[step.shape]}`}>
                <path d={SHAPE_PATHS[step.shape]} className="tut-ghost" />
                <path d={SHAPE_PATHS[step.shape]} pathLength={1} className="tut-draw" />
                <circle cx={SHAPE_STARTS[step.shape][0]} cy={SHAPE_STARTS[step.shape][1]} r="2" fill="#fff" />
              </svg>
              <figcaption>
                {FORMS[step.shape]}
                {HINTS[step.shape] && <small className="tut-hint">{HINTS[step.shape]}</small>}
              </figcaption>
            </figure>
          </div>
          {step.tip && <p className="tut-tip">{step.tip}</p>}
          {nav}
        </div>
      </div>
      <ProgressBar at={i} done={done} onPick={setI} />
    </div>
  )
}

/** One bar under the card: a segment per spell in its element's color, filled once cast. Click to jump;
 *  it scrolls sideways when there are too many to fit. */
function ProgressBar({ at, done, onPick }: { at: number; done: Set<number>; onPick: (i: number) => void }) {
  const bar = useRef<HTMLElement>(null)
  useEffect(() => {
    bar.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [at])
  return (
    <nav className="tut-bar" ref={bar} aria-label="Tutorial steps">
      {[...STEPS.map((s) => ({ name: spellName(s.el, s.shape), color: chargeInfo(s.el).color })), ...END.map((e) => ({ name: e.title, color: 'var(--main)' }))].map((s, i) => (
        <button
          key={i}
          className={`tut-seg ${done.has(i) ? 'done' : ''}`}
          style={{ color: s.color }}
          onClick={() => onPick(i)} // a click, not a press: swiping the bar sideways never jumps
          aria-label={`${s.name}${done.has(i) ? ' (done)' : ''}`}
          aria-current={i === at ? 'step' : undefined}
        />
      ))}
    </nav>
  )
}
