import { BeatWheel } from './BeatWheel'
import { SlowArt, spellDamage } from './Spellbook'
import { Chevron, HomeButton } from './HomeCorner'
// Tutorial: cast every spell once on the dummy. Each step shows the ASL letter, an animated
// drawing of the shape, and one short tip. A step passes when that spell is thrown.
import { useEffect, useRef, useState } from 'react'
import { COMBOS_ON, COMBO_SHAPE, COUNTER, FORMS, SIGNATURE, chargeInfo, signsFor, spellName } from './spells'
import { SHAPE_PATHS, SHAPE_STARTS } from './shapePaths'
import type { Snapshot } from './battle'
import { EXECUTE, AEGIS_HP, AEGIS_RETURN, COUNTER_CUTOFF, COUNTER_DRAIN, DOOM_DMG, GROUNDED_MS, MAGMA, REGEN, SHROUD_MS, SUNFIRE, THERMAL, COUNTER_SILENCE_MS, DOOM_MS, GLACIER_MS, POWER_STEP, GRAVE, PLASMA, LOB_FLY, LOB_PARRY_MS, STORM, STEAM_SOAK, TIDAL_WASH_CUTOFF, TWILIGHT_EXPOSE, TWILIGHT_GUARD, TWILIGHT_MS, BLESS, SOAK } from './combat'
import type { Hand } from './recognition'
import { IconLegend } from './effects'
import { LEGEND_HAND, type RowIcon } from './statusIcons'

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
  'steam puff': `A cloud of steam blocks their attacks until it takes ${STEAM_SOAK} damage.`,
  'thermal thermo': `Burns ${THERMAL.burn}. Their next hit taken +${pct(THERMAL.chill)}.`,
  'plasma plasma': `Their power drops as low as ${pct(PLASMA.cap)}. Knocks off their charge at ${pct(PLASMA.cutoff)}+ power.`,
  'sunfire sun': `Burns ${SUNFIRE[1]} over 6 s and heals you the same.`,
  'grave tomb': `No healing or armor for them for ${secs(GRAVE.ms)}.`,
  'W circle': `Sign the element that beats theirs, then draw this. Stuns them up to ${secs(COUNTER_SILENCE_MS)} and drains that element ${pct(COUNTER_DRAIN * POWER_STEP)}.`,
  'A circle': 'Angelic beats Unholy. An Unholy counterspell also stops a heal.',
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

// Dec 3 redesign: a short core path that's all doing (about 3 minutes), then a hub of optional chapters.
// Every page is one thing to try; the details live in the Spellbook. Both fists held = next page.

// 'spell': cast this page's spell at the dummy. 'watch': the try passed; casting is off while its last hit lands.
type TryKind = 'parry' | 'two' | 'counter' | 'lob' | 'slowcombo' | 'spell' | 'watch'
type Visual = 'setup' | 'counters' | 'power' | 'slow'
type Page =
  | { kind: 'spell'; el: string; shape: string; tip?: string }
  | { kind: 'card'; title: string; points: string[]; try?: TryKind; icons?: RowIcon[]; visual?: Visual }
interface Chapter {
  id: string
  name: string
  color: string
  pages: Page[]
}

const spell = (el: string, shape: string, tip?: string): Page => ({ kind: 'spell', el, shape, tip: tip ?? TIPS[`${el} ${shape}`] })

/** The core path: everyone does this. */
const CORE: Chapter = {
  id: 'core',
  name: 'Basics',
  color: '#ff9f1c',
  pages: [
    { kind: 'card', title: 'Get set up', visual: 'setup', points: ['Sit an arm’s length back, both hands in view.', 'Hold both fists to turn the page.'] },
    spell('F', 'line', 'Hold F, trace a line, then push your open hand at the camera.'),
    spell('E', 'h', 'Heavies hit harder. Both posts run the full height.'),
    spell('F', 'flame', 'Signatures hit hardest but are strict: exactly 4 spikes.'),
    ...(COMBOS_ON ? [spell('magma', 'volcano', `Combos: sign C, then two elements. Burns ${MAGMA[1]} over 5 s.`)] : []),
    { kind: 'card', title: 'Parry', try: 'parry', points: ['Push both hands at the camera just before a spell hits.', 'It flies back at them.'] },
    spell('W', 'circle', 'Counterspell: sign the element that beats theirs, draw this, push while they still hold it.'),
    { kind: 'card', title: 'What beats what', try: 'counter', visual: 'counters', points: ['It charges Fire. Counter it with Water.'] },
    { kind: 'card', title: 'Power', visual: 'power', points: ['Each cast drains that element. It refills over time.', `Under ${pct(COUNTER_CUTOFF)}, counterspells fail. Switch elements.`] },
  ],
}

const ELS = ['F', 'I', 'W', 'E', 'L']
/** Optional chapters, picked from the hub. */
const MORE: Chapter[] = [
  {
    id: 'elements',
    name: 'Elements',
    color: '#ff5470',
    pages: ELS.flatMap((el) => ['line', 'h'].map((shape) => ({ el, shape }))).filter((s) => !(s.el === 'F' && s.shape === 'line') && !(s.el === 'E' && s.shape === 'h')).map((s) => spell(s.el, s.shape)),
  },
  { id: 'signatures', name: 'Signatures', color: '#6c63ff', pages: ELS.filter((el) => el !== 'F').map((el) => spell(el, SIGNATURE[el])) },
  {
    id: 'magic',
    name: 'Angelic & Unholy',
    color: '#ffd23f',
    pages: [spell('A', 'star'), spell('A', 'hourglass'), spell('A', 'aegis'), spell('U', 'scythe'), spell('U', 'veil'), spell('U', 'blade')],
  },
  ...(COMBOS_ON
    ? [{ id: 'combos', name: 'Combos', color: '#2ec4b6', pages: [...Object.entries(COMBO_SHAPE).filter(([el]) => el !== 'magma').map(([el, shape]) => spell(el, shape)), spell('CIW', COUNTER)] }]
    : []),
  {
    id: 'slow',
    name: 'Slow spell',
    color: '#ff9f1c',
    pages: [
      {
        kind: 'card',
        title: 'Slow spell',
        try: 'lob',
        visual: 'slow',
        points: [`With a heavy ready, pull your hand back, hold, then push. Up to ${LOB_FLY}× slower.`, `Same damage. They see the ring, and it's easier to parry: up to +${LOB_PARRY_MS} ms.`],
      },
      {
        kind: 'card',
        title: 'Slow spell combo',
        try: 'slowcombo',
        points: [
          'A slow spell lets you choose when it lands.',
          `For example: a slow Execute, then an Earth light. The light lands first and grounds them, a curse, so Execute hits for ${EXECUTE.cursed} instead of ${EXECUTE.base}.`,
        ],
      },
    ],
  },
  {
    id: 'status',
    name: 'Status & aiming',
    color: '#b197fc',
    pages: [
      { kind: 'card', title: 'Status', icons: LEGEND_HAND, points: ["Can't act: a ring on your hand drains as the timer.", 'Other statuses sit under each health bar. Red edge hurts, green helps.'] },
      { kind: 'card', title: 'Two opponents', try: 'two', points: ['With a spell ready, the side your signing hand is on picks the enemy.'] },
    ],
  },
]
const CHAPTERS = [CORE, ...MORE]
const chapterById = (id: string) => CHAPTERS.find((c) => c.id === id)!
const pageName = (p: Page) => (p.kind === 'spell' ? spellName(p.el, p.shape) : p.title)
const key = (ch: string, i: number) => `${ch}:${i}`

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

const WATCH_MS = 1800 // after a pass, the practice view stays this long so the hit (or the parried spell flying back) is seen

export type { TryKind }
export function Tutorial({
  notes,
  onHome,
  drawHand,
  onTry,
  fistK,
  nextRef,
}: {
  notes: Snapshot['notes']
  onHome: () => void
  drawHand: Hand
  onTry: (kind: TryKind | null) => void
  fistK: number // both fists held: 0..1, at 1 it turns the page
  nextRef: React.MutableRefObject<(() => void) | null>
}) {
  const [ch, setCh] = useState('core')
  const [i, setI] = useState(0) // page in the chapter; pages.length = the hub
  const chapter = chapterById(ch)
  const atHub = i >= chapter.pages.length
  const page = atHub ? null : chapter.pages[i]
  const [trying, setTrying] = useState<TryKind | null>(null)
  const [done, setDone] = useState(() => new Set<string>())
  const [cheer, setCheer] = useState<{ text: string; n: number } | null>(null)
  const [lastLob, setLastLob] = useState<number | null>(null) // the Slow spell try: how full your last hold was
  const seen = useRef(new Set<number>())

  // Dec 4: pages you've tried once; on those, both fists on the card turn the page instead of trying again
  // (so you're never stuck). Spell pages (Dec 4) are free practice: landing the spell doesn't end the try.
  const tried = useRef(new Set<string>())
  const tryIt = (kind: TryKind | null) => {
    if (kind && kind !== 'watch') tried.current.add(key(ch, i))
    setTrying(kind)
    setLastLob(null)
    onTry(kind)
  }
  const go = (d: number) => {
    setCheer(null)
    setI((x) => Math.max(0, Math.min(chapter.pages.length, x + d)))
  }
  const openChapter = (id: string) => {
    setCheer(null)
    setCh(id)
    setI(0)
  }
  const toHub = () => {
    setCheer(null)
    setCh('core')
    setI(CORE.pages.length)
  }
  const tryOf = (p: Page | null): TryKind | null => (!p ? null : p.kind === 'spell' ? 'spell' : p.try ?? null)
  const pageDone = done.has(key(ch, i))
  const next = () => (i + 1 >= chapter.pages.length ? toHub() : go(1))
  // Both fists (SpellPage watches the hands): a page with something to try opens the try first; once it's
  // passed (or there's nothing to try), the next page. During a try: back to the card.
  const fistGo = tryOf(page) && !pageDone && !trying && !tried.current.has(key(ch, i)) ? 'try' : 'next'
  nextRef.current = () => {
    if (atHub) return
    if (trying) return trying === 'watch' ? undefined : tryIt(null)
    if (fistGo === 'try') return tryIt(tryOf(page))
    next()
  }
  useEffect(() => () => void (nextRef.current = null), [nextRef])

  // Passed: a pop, then on to the next page.
  const pass = (text: string) => {
    setDone((d) => new Set(d).add(key(ch, i)))
    tryIt('watch') // the dummy stops; the last hit stays in view
    setCheer({ text, n: Date.now() })
  }
  useEffect(() => {
    if (trying !== 'watch') return
    const t = setTimeout(() => (tryIt(null), setCheer(null)), WATCH_MS)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trying])

  useEffect(() => {
    if (!page || trying === 'watch') return
    for (const n of notes) {
      if (seen.current.has(n.id)) continue
      seen.current.add(n.id)
      if (trying === 'parry' && n.side === 'player' && (n.name === 'Parried!' || n.name === 'Destroyed!')) return pass('Parried!')
      if (trying === 'counter' && n.side === 'enemy' && n.name === 'Countered!') return pass('Countered!')
      if (trying === 'lob' && n.side === 'player' && n.lob !== undefined) {
        setLastLob(n.lob)
        if (n.lob > 0) return pass(`${(1 + (LOB_FLY - 1) * n.lob).toFixed(1)}× slower!`)
      }
      if (trying === 'slowcombo' && n.side === 'player' && n.name === 'Cursed Execute' && n.lob) return pass(`Execute hit for ${EXECUTE.cursed}!`)
      if (trying === 'two' && n.side === 'player' && n.ok) return pass('Aimed!')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notes, page, trying, cheer])

  useEffect(() => {
    tryIt(null) // every page starts locked: no signing or drawing until Try it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, ch])
  // Cards with nothing to try count as done once seen.
  useEffect(() => {
    if (page?.kind === 'card' && !page.try) setDone((d) => (d.has(key(ch, i)) ? d : new Set(d).add(key(ch, i))))
  }, [page, ch, i])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight' && !atHub) next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const pop = cheer && (
    <b key={cheer.n} className="tut-cheer" aria-live="polite">
      {cheer.text}
    </b>
  )
  const nav = (
    <div className="row book-nav tut-nav">
      <button className="small" {...press(() => go(-1))} disabled={i === 0} aria-label="Previous page">
        <Chevron dir="left" />
      </button>
      <span className="tut-fists" style={{ '--k': fistK } as React.CSSProperties}>
        <img src="/asl/A.svg" alt="" />
        <small>{fistGo === 'try' ? 'Hold to try it' : 'Hold to go next'}</small>
        <img src="/asl/A.svg" alt="" style={{ transform: 'scaleX(-1)' }} />
      </span>
      <button className="small" {...press(next)} aria-label="Next page">
        <Chevron dir="right" />
      </button>
    </div>
  )
  const head = (title: string, long = false) => (
    <div className="tut-head">
      <b className={`tut-title ${long ? 'long' : ''}`}>{title}</b>
      <button className="tut-skip" {...press(toHub)}>
        {ch === 'core' ? 'Skip' : 'Chapters'}
      </button>
    </div>
  )
  const bar = <ProgressBar chapter={chapter} at={i} done={done} onPick={(x) => (setCheer(null), setI(x))} />

  // The hub: you're ready, and every optional chapter.
  if (!page)
    return (
      // Approved mockup-tutorial (Dec 4): chapters as tiles, each with a bar that fills as you go.
      <div className="tutorial tut2 hub2">
        <div className="hub2-head">
          <h2>You're ready!</h2>
          <p>Go fight a wizard, or learn more.</p>
        </div>
        <div className="hub2-grid">
          {CHAPTERS.map((c) => {
            const n = c.pages.length
            const got = c.pages.filter((_, k) => done.has(key(c.id, k))).length
            return (
              <button key={c.id} className={`tc ${got === n ? 'done' : ''}`} style={{ '--c': c.color } as React.CSSProperties} {...press(() => openChapter(c.id))}>
                <b>{c.name}</b>
                <span className="n">{n} {n === 1 ? 'step' : 'steps'}</span>
              </button>
            )
          })}
        </div>
        <div className="hub2-foot">
          <HomeButton onClick={onHome} />
        </div>
      </div>
    )

  // Dec 4: after a pass the arena's own hit text says it ("Fire!"); no second boxed copy while the last hit lands.
  if (trying === 'watch') return null
  if (trying)
    // Card minimized: the practice runs, one button brings the card back.
    return (
      <div className="tut-mini">
        {(
          <b>
            {page.kind === 'spell'
              ? `Cast ${spellName(page.el, page.shape)} at the dummy`
              : trying === 'parry'
              ? 'Parry the heavy Earth'
              : trying === 'counter'
                ? 'It charges Fire: counter with Water'
                : trying === 'lob'
                  ? lastLob === 0
                    ? 'Plain throw: hold the pull longer'
                    : 'Ready a heavy, pull back, hold, push'
                  : trying === 'slowcombo'
                    ? 'Slow Execute, then an Earth light'
                    : 'Aim at a dummy'}
          </b>
        )}
        <small className="tut-mini-hint">Hold both fists to see the card again</small>
        <button {...press(() => tryIt(null))}>Back to the card</button>
      </div>
    )

  // Dec 4: the whole step card starts the try (text and pictures too), not only the button.
  const cardTry = tryOf(page)
    ? {
        className: 'tut-step can-try',
        role: 'button',
        tabIndex: 0,
        onClick: (e: React.MouseEvent) => {
          if ((e.target as HTMLElement).closest('button, a, input')) return
          tryIt(tryOf(page))
        },
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            tryIt(tryOf(page))
          }
        },
      }
    : { className: 'tut-step' }
  const tryBtn = tryOf(page) && (
    <button className="tut-try" {...press(() => tryIt(tryOf(page)))}>
      {pageDone ? 'Try again' : 'Try it'}
    </button>
  )
  if (page.kind === 'card') {
    return (
      <div className="tutorial tut2">
        <div className="tut-card book-card">
          <Tag ch={chapter} />
          {head(page.title)}
          <div className="tut-body">
          <div {...cardTry}>
            {page.visual === 'setup' && <SetupArt drawHand={drawHand} />}
            {page.visual === 'counters' && <BeatWheel />}
            {page.visual === 'power' && <PowerArt />}
            {page.visual === 'slow' && <SlowArt />}
            <ul className="tut-basics">
              {page.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            {page.icons && <IconLegend keys={page.icons} />}
            {tryBtn}
          </div>
            {nav}
          </div>
          {pop}
        </div>
        {bar}
      </div>
    )
  }

  const el = chargeInfo(page.el)
  const signs = signsFor(page.el)
  const name = spellName(page.el, page.shape)
  return (
    <div className="tutorial tut2">
      <div className="tut-card book-card" style={{ color: el.color, '--el': el.color } as React.CSSProperties}>
        <Tag ch={chapter} />
        {head(name, name.length > 16)}
        <div className="tut-body">
        <div {...cardTry}>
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
              <svg viewBox="0 0 40 40" key={key(ch, i)} role="img" aria-label={`Draw: ${FORMS[page.shape]}`}>
                <path d={SHAPE_PATHS[page.shape]} className="tut-ghost" />
                <path d={SHAPE_PATHS[page.shape]} pathLength={1} className="tut-draw" />
                <circle cx={SHAPE_STARTS[page.shape][0]} cy={SHAPE_STARTS[page.shape][1]} r="2" fill="#fff" />
              </svg>
              <figcaption>
                {FORMS[page.shape]}
                {HINTS[page.shape] && <small className="tut-hint">{HINTS[page.shape]}</small>}
              </figcaption>
            </figure>
          </div>
          {/* Dec 4: spell chapters say what it hits for (Basics stays about the moves). */}
          {ch !== 'core' && spellDamage(page.el, page.shape) !== null && <p className="tut-dmg">{spellDamage(page.el, page.shape)} damage</p>}
          {page.tip && <p className="tut-tip">{page.tip}</p>}
          {tryBtn}
        </div>
          {nav}
        </div>
        {pop}
      </div>
      {bar}
    </div>
  )
}

/** Setup: both hands up, one signs and one draws. */
function SetupArt({ drawHand }: { drawHand: Hand }) {
  return (
    <div className="tut-setup" style={{ flexDirection: drawHand === 'left' ? 'row-reverse' : 'row' }}>
      <figure>
        <img src="/asl/F.svg" alt="" />
        <figcaption>Signs</figcaption>
      </figure>
      <figure>
        <img src="/hands/asl-one.svg" alt="" />
        <figcaption>Draws</figcaption>
      </figure>
    </div>
  )
}

/** What beats what: Water → Fire → Ice → Earth → Lightning → Water, and Angelic ⇄ Unholy. */

/** Power: a bar that drains with each cast and refills. */
function PowerArt() {
  return (
    <div className="tut-power" aria-hidden>
      <span className="tut-power-bar">
        <i />
      </span>
      <span className="tut-power-casts">
        <b>Cast</b>
        <b>Cast</b>
        <b>Cast</b>
        <b>Refill</b>
      </span>
    </div>
  )
}

/** One bar under the card: a segment per page of this chapter, filled once done. Click to jump. */
function ProgressBar({ chapter, at, done, onPick }: { chapter: Chapter; at: number; done: Set<string>; onPick: (i: number) => void }) {
  return (
    <nav className="tut-bar" aria-label={`${chapter.name} pages`}>
      {chapter.pages.map((p, i) => (
        <button
          key={i}
          className={`tut-seg ${done.has(key(chapter.id, i)) ? 'done' : ''}`}
          style={{ color: p.kind === 'spell' ? chargeInfo(p.el).color : chapter.color }}
          onClick={() => onPick(i)}
          aria-label={`${pageName(p)}${done.has(key(chapter.id, i)) ? ' (done)' : ''}`}
          aria-current={i === at ? 'step' : undefined}
        />
      ))}
    </nav>
  )
}
