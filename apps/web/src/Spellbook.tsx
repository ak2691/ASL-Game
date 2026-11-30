// The spellbook: How to cast + Spell Info in one book (rules: plans/reactions.md, plans/spell-redesign.md). One spell per page: the drawing and sign on the
// left, how to cast it and what it does on the right (a two-page spread on desktop, one page on a phone).
// Ribbons jump to chapters; arrows, swipes and arrow keys turn pages. Numbers come from combat.ts.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { COUNTER_SILENCE_MS, FIZZLE_LOCK_MS, MARK_NAMES, PARRY_MISS_MS, READY_LIFE_MS, REACTION_NAMES, V2, reactionOf } from './combat'
import { COUNTER, ELEMENTS, SIGNATURE } from './spells'
import { SHAPE_PATHS, SHAPE_STARTS } from './shapePaths'
import { loadDrawHand } from './settings'
import { Chevron, HomeButton } from './HomeCorner'
import { iconPath, type RowIcon } from './statusIcons'

const s = (ms: number) => `${ms / 1000} s`
const ATTACK_ELS = ['F', 'I', 'W', 'E', 'L']

type Page = {
  ch: string // chapter id
  title: string
  color?: string
  art: ReactNode
  how: string // how to cast / use it
  does: string // what it does
  chips?: string[]
  spread?: (ch: { name: string; color: string }) => ReactNode // a page that draws both leaves itself (Statuses)
}

const Sign = ({ l, size = 64 }: { l: string; size?: number }) => <img className="book-sign" src={`/asl/${l}.svg`} alt={`ASL ${l}`} style={{ width: size, height: size }} />
const Shape = ({ shape, color, size = 150 }: { shape: string; color?: string; size?: number }) => (
  <svg className="book-shape" viewBox="-2 -2 44 44" width={size} height={size} style={{ color }} aria-hidden>
    <path d={SHAPE_PATHS[shape]} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx={SHAPE_STARTS[shape][0]} cy={SHAPE_STARTS[shape][1]} r="2.6" fill="#ffd24d" stroke="#1d1b2e" strokeWidth="1" />
  </svg>
)
const SignShape = ({ signs, shape, color }: { signs: string[]; shape: string; color?: string }) => (
  <div className="book-art">
    <Shape shape={shape} color={color} />
    <div className="book-signs">
      {signs.map((l, i) => (
        <span key={i}>
          {i > 0 && <b>+</b>}
          <Sign l={l} size={signs.length > 1 ? 48 : 64} />
        </span>
      ))}
    </div>
  </div>
)

const pc = (f: number) => `${Math.round(f * 100)}%`
const MARK_DOES: Record<string, string> = {
  F: `Burning: ${V2.burnTicks.reduce((a, b) => a + b, 0)} damage over ${s(V2.markMs)}, growing.`,
  I: 'Chilled: their pips refill at half speed.',
  W: 'Soaked: the next mark they leave washes away.',
  L: "Static: while the sparks are lit they can't throw, counter or parry.",
  E: `Rooted: their spells are easier to parry (${V2.rootedParryMs} ms instead of ${V2.parryWindow}).`,
}
const reactsWith = (el: string) => ['F', 'I', 'W', 'E', 'L'].filter((e) => reactionOf(el, e)).map((e) => ELEMENTS[e].name).join(', ')

const SIGS: Record<string, { name: string; does: string }> = {
  F: { name: 'Meteor', does: 'Leaves Burning or sets off a reaction. On Burning, the burn doubles and starts over.' },
  I: { name: 'Frozen Prison', does: `Silences them for ${s(V2.prisonSilenceMs)}, then leaves Chilled or sets off a reaction.` },
  W: { name: 'Tidal Wave', does: `Heals you ${V2.tidalHeal} and turns their mark into Soaked.` },
  E: { name: 'Earthquake', does: 'Interrupts them (their drawing is cancelled), then leaves Rooted or sets off a reaction.' },
  L: { name: 'Thunderbolt', does: "Sets off the reaction and their mark stays (a fresh 4 s): two reactions from one mark. Otherwise like a Lightning heavy." },
}

const REACTIONS: { a: string; b: string; ender: boolean; does: string }[] = [
  { a: 'F', b: 'E', ender: true, does: `Burns them for ${V2.magma} over 4 s. Heal cleanses it, so it's best when they can't heal.` },
  { a: 'F', b: 'I', ender: true, does: `${V2.thermal} damage, then steam: your charge and drawing are hidden from them for ${s(V2.steamMs)}.` },
  { a: 'I', b: 'E', ender: true, does: `${V2.shatter} damage. Breaks Aegis and Blessed.` },
  { a: 'F', b: 'L', ender: true, does: `${V2.plasma} damage, and you're overcharged: your next spell costs no pips.` },
  { a: 'W', b: 'L', ender: false, does: `A static rhythm for ${s(V2.stormMs)}: while it's lit they can't throw, counter or parry. It leaves them unmarked.` },
  { a: 'I', b: 'W', ender: false, does: `They're Chilled again, so you can set off another reaction without a light.` },
  { a: 'W', b: 'E', ender: false, does: `A mud wall: the next spell they throw at you is blocked.` },
  { a: 'I', b: 'L', ender: false, does: `A hailstone lands on them ${s(V2.hailDelayMs)} later: ${V2.hailstone} damage, and it marks or reacts like an Ice heavy. It can be parried.` },
]

const MAGIC: { el: 'A' | 'U'; shape: string; name: string; does: string; chips: string[] }[] = [
  { el: 'A', shape: 'star', name: 'Heal', does: 'Heals you at once and clears your mark, Doom and static.', chips: [`+${V2.heal} HP`] },
  { el: 'A', shape: 'hourglass', name: 'Regenerate', does: `Heals you over ${s(V2.regen.ticks * 500)}. A counterspell ends it.`, chips: [`+${V2.regen.amount * V2.regen.ticks} HP`] },
  { el: 'A', shape: 'aegis', name: 'Aegis', does: `Armor that soaks direct hits, draining ${V2.aegisDrain} a second, plus Blessed: the next reaction or Execute on you fizzles (${s(V2.blessedMs)}).`, chips: [`${V2.aegis} armor`] },
  { el: 'U', shape: 'scythe', name: 'Doom', does: `They must land a spell within ${s(V2.doomMs)} or take ${V2.doomDmg}. No healing while Doomed.`, chips: [s(V2.doomMs)] },
  { el: 'U', shape: 'veil', name: 'Shroud', does: 'Hides your charge and drawing from them.', chips: [s(V2.shroudMs)] },
  { el: 'U', shape: 'blade', name: 'Execute', does: `${V2.execute.marked} on a marked or Doomed target (it uses the mark up), ${V2.execute.base} otherwise. Backfires if countered.`, chips: [`${V2.execute.marked} marked`] },
]

/** ASL "5" (open hand) and "1" (pointing), cut from the public-domain Gallaudet sheet on Wikimedia (public/hands). */
const Hand = ({ kind, flip, size = 76 }: { kind: 'open' | 'point'; flip?: boolean; size?: number }) => (
  <img className="book-hand" src={kind === "open" ? "/hands/asl-five.svg" : "/hands/asl-one.svg"} alt="" style={{ width: size, height: size * 1.33, transform: flip ? 'scaleX(-1)' : undefined }} />
)
/** Read when a page is shown, so changing the draw hand in Settings takes effect. Pictures are as the camera
 *  shows you (mirrored): drawing right, the signing hand is on the left and unflipped. */
const isDrawRight = () => loadDrawHand() === 'right'

/** Parry: the light-blue circle the camera view flashes around each palm when you push both hands. */
const parryArt = (
  <div className="book-parry">
    <span className="book-parry-hand"><span className="book-pusher"><Hand kind="open" size={92} /></span></span>
    <span className="book-parry-hand"><span className="book-pusher"><Hand kind="open" flip size={92} /></span></span>
  </div>
)
/** Throw: the signing hand opened to a 5 and pushed at the camera; the drawing hand smaller behind. */
const ThrowArt = () => {
  const r = isDrawRight()
  return (
    <div className="book-two-hands" style={{ flexDirection: r ? 'row' : 'row-reverse' }}>
      <div className="book-push-sign" style={{ color: ELEMENTS.F.color }}>
        <span className="book-pusher">
          <Hand kind="open" flip={!r} size={110} />
        </span>
        <span className="book-push-lines" aria-hidden />
      </div>
      <span className="book-back-hand">
        <Hand kind="point" flip={r} size={80} />
      </span>
    </div>
  )
}
/** Pips: the dots a fight shows under your health bar (only elements below full appear). */
const pipsArt = (
  <div className="book-power-demo">
    <div className="power-grid pip-grid">
      {[['F', 1], ['I', 0], ['W', 2]].map(([e, v]) => (
        <span key={e as string} className={v === 0 ? 'empty' : ''} style={{ '--el': ELEMENTS[e as string].color } as React.CSSProperties}>
          <b>{e}</b>
          <i className="pips">
            {[0, 1, 2].map((k) => (
              <i key={k} className={k < (v as number) ? 'on' : ''} />
            ))}
          </i>
        </span>
      ))}
    </div>
    <small>Pips left, shown under your health bar. Full elements don't show.</small>
  </div>
)
const ReactionArt = ({ a, b }: { a: string; b: string }) => (
  <div className="book-art">
    <div className="book-signs">
      <span style={{ color: ELEMENTS[a].color }}>
        <Sign l={a} size={64} />
      </span>
      <span>
        <b>+</b>
        <Sign l={b} size={64} />
      </span>
    </div>
    <small className="book-status-note">A mark of one, then a heavy or signature of the other (either order)</small>
  </div>
)

/** Draw: the pointing hand with its fingertip on the H's yellow start dot. */
const DrawDemo = () => {
  const drawRight = isDrawRight()
  const box = 140
  const [sx, sy] = SHAPE_STARTS.h
  const dot = { x: `${((sx + 2) / 44) * 100}%`, y: `${((sy + 2) / 44) * 100}%` } // the drawing's viewBox is 44 wide
  return (
    <div className="book-draw-demo" style={{ width: box, height: box }}>
      <Shape shape="h" color={ELEMENTS.F.color} size={box} />
      <span className="book-fingertip" style={{ left: dot.x, top: dot.y, transform: drawRight ? 'scaleX(-1)' : undefined }}>
        <img src="/hands/asl-one.svg" alt="" />
      </span>
    </div>
  )
}

const cycle = (
  <div className="book-cycle-wrap">
    <div className="book-cycle">
      {['W', 'F', 'I', 'E', 'L'].map((l, k) => (
        <span key={l} className="book-cycle-item">
          {k > 0 && <b className="book-arrow">→</b>}
          <span style={{ color: ELEMENTS[l].color }}>
            <Sign l={l} size={56} />
            <small>{ELEMENTS[l].name}</small>
          </span>
        </span>
      ))}
    </div>
    <div className="book-cycle">
      <span style={{ color: ELEMENTS.A.color }}>
        <Sign l="A" size={56} />
        <small>Angelic</small>
      </span>
      <b className="book-arrow">⇄</b>
      <span style={{ color: ELEMENTS.U.color }}>
        <Sign l="U" size={56} />
        <small>Unholy</small>
      </span>
    </div>
  </div>
)

/** A status as the fight shows it: its icon (red edge bad, green good), one effect line, then labeled numbers
 *  (stat-line style, like a MOBA tooltip: plans/ and memory "text style"). */
type StatusInfo = { icon: RowIcon; name: string; effect: string; stats: string[]; good?: boolean }
const GROUPS: { name: string; rows: StatusInfo[] }[] = [
  {
    name: 'Marks',
    rows: [
      { icon: 'burn', name: 'Burning', effect: 'Takes damage every 0.5 s, growing.', stats: [s(V2.markMs), 'From: Fire'] },
      { icon: 'chill', name: 'Chilled', effect: 'Pips refill at half speed.', stats: [s(V2.markMs), 'From: Ice'] },
      { icon: 'soak', name: 'Soaked', effect: 'The next mark you leave washes away.', stats: [s(V2.markMs), 'From: Water'] },
      { icon: 'static', name: 'Static', effect: "While it's lit you can't throw, counter or parry. You can still draw.", stats: ['On 0.5 s, off 1 s', 'From: Lightning, Storm'] },
      { icon: 'root', name: 'Rooted', effect: 'Your spells are easier to parry.', stats: [`${V2.rootedParryMs} ms window`, 'From: Earth'] },
    ],
  },
  {
    name: "Can't act",
    rows: [
      { icon: 'silenced', name: 'Silenced', effect: "Can't draw or charge until their next hit. Charge lost.", stats: [`Up to ${s(COUNTER_SILENCE_MS)}`, 'From: their counterspell, Frozen Prison'] },
      { icon: 'fizzled', name: 'Fizzled', effect: "Can't throw. Charge lost.", stats: [s(FIZZLE_LOCK_MS), 'From: a bad drawing or a late throw'] },
      { icon: 'nopips', name: 'No pips', effect: "Can't act. Nothing was spent.", stats: [s(V2.noPipsMs), 'From: a spell or parry you had too few pips for'] },
      { icon: 'staggered', name: 'Staggered', effect: "Can't throw or parry.", stats: [s(PARRY_MISS_MS), 'From: a missed parry'] },
    ],
  },
  {
    name: 'Curses',
    rows: [
      { icon: 'doom', name: 'Doomed', effect: `Take ${V2.doomDmg} when it runs out. No healing.`, stats: [s(V2.markMs), 'Lift it: land a spell', 'From: Doom'] },
    ],
  },
  {
    name: 'Buffs',
    rows: [
      { icon: 'regen', name: 'Regenerating', effect: `Heals ${V2.regen.amount} every 0.5 s.`, stats: [s(V2.regen.ticks * 500), 'Ended by a counterspell', 'From: Regenerate'], good: true },
      { icon: 'aegis', name: 'Aegis', effect: `${V2.aegis} armor that soaks direct hits.`, stats: [`Drains ${V2.aegisDrain} a second`, 'From: Aegis'], good: true },
      { icon: 'blessed', name: 'Blessed', effect: 'The next reaction or Execute on you fizzles.', stats: [s(V2.blessedMs), 'Shatter breaks it', 'From: Aegis'], good: true },
      { icon: 'wall', name: 'Mud wall', effect: 'The next spell they throw at you is blocked.', stats: [s(V2.wallMs), 'From: Mudslide'], good: true },
      { icon: 'overcharge', name: 'Overcharged', effect: 'Your next spell costs no pips.', stats: [s(V2.overchargeMs), 'From: Plasma'], good: true },
      { icon: 'shroud', name: 'Shrouded', effect: "They can't see your charge or drawing.", stats: [s(V2.shroudMs), 'From: Shroud'], good: true },
    ],
  },
]
/** Every status on one page: its icons as the fight shows them (tap one to read it below). The lockouts share
 *  one symbol in a fight, so they share one icon here too, and its entry lists every cause. */
const LOCKOUTS = GROUPS.filter((g) => g.name === "Can't act").flatMap((g) => g.rows)
type Entry = { key: string; icon: RowIcon; good?: boolean; group: string; rows: StatusInfo[]; compact?: boolean }
const ENTRIES: Entry[] = GROUPS.flatMap((g): Entry[] =>
  g.name === "Can't act"
    ? [{ key: 'lockouts', icon: 'silenced', group: "Can't act", rows: LOCKOUTS, compact: true }]
    : g.rows.map((r) => ({ key: r.name, icon: r.icon, good: r.good, group: g.name, rows: [r] })),
)
function StatusSpread({ ch }: { ch: { name: string; color: string } }) {
  const [k, setK] = useState(0)
  const e = ENTRIES[Math.min(k, ENTRIES.length - 1)]
  const one = e.rows.length === 1 ? e.rows[0] : null
  return (
    <>
      <div className="book-leaf left status-left">
        <span className="book-chapter" style={{ background: ch.color }}>{ch.name}</span>
        <div className="book-status-list" onPointerDown={(ev) => ev.stopPropagation()} onPointerUp={(ev) => ev.stopPropagation()}>
          <div className="book-status-grid" role="tablist" aria-label="Statuses">
            {ENTRIES.map((x, j) => (
              <button key={x.key} role="tab" aria-selected={j === k} aria-label={x.rows.length > 1 ? x.group : x.rows[0].name} className={j === k ? 'on' : ''} onClick={() => setK(j)}>
                <span className={`st-icon ${x.good ? 'good' : 'bad'}`}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={iconPath(x.icon)} />
                  </svg>
                </span>
              </button>
            ))}
          </div>
          <small className="book-status-note">Shown under each health bar. Red edge hurts you, green helps. Tap one to read it.</small>
        </div>
      </div>
      <div className="book-leaf right status-right" role="tabpanel">
        {one && <small className="book-status-group">{e.group}</small>}
        <h2>{one ? one.name : e.group}</h2>
        {one ? (
          <>
            <p className="book-how">{one.effect}</p>
            <div className="book-chips">
              {one.stats.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </>
        ) : (
          <ul className="book-lockouts">
            {e.rows.map((r) => (
              <li key={r.name}>
                <b>
                  {r.name} <em>{r.stats[0]}</em>
                </b>
                <small>
                  {r.effect} {r.stats[1]}
                </small>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

const PAGES: Page[] = [
  { ch: 'basics', title: 'Charge', art: <div className="book-signs wrap">{[...ATTACK_ELS, 'A', 'U'].map((l) => <span key={l} className="book-sign-cap" style={{ color: ELEMENTS[l].color }}><Sign l={l} size={68} /><small>{ELEMENTS[l].name}</small></span>)}</div>, how: 'Sign a letter with one hand and hold it.', does: 'Your hand charges with that element. Open all five fingers and hold to drop it.' },
  { ch: 'basics', title: 'Draw', art: <DrawDemo />, how: "Keep holding the letter. Trace a shape with your other hand's index finger.", does: 'Open your signing hand to finish. The yellow dot is one place to start: any start or direction works.' },
  { ch: 'basics', title: 'Throw', art: <ThrowArt />, how: 'Open your signing hand to a 5, then push it at the camera.', does: `Push within ${s(READY_LIFE_MS)} of drawing, or the spell fizzles.` },
  { ch: 'basics', title: 'Pips', art: pipsArt, how: `Each element has ${V2.pips} pips, and so does parry. Lights, heavies, counterspells, Angelic and Unholy use 1, signatures ${V2.sigPips}.`, does: `One comes back every ${s(V2.refillMs)}. Not enough for a spell: it fails, nothing is spent, and you can't act for ${s(V2.noPipsMs)}.`, chips: [`${V2.pips} each`, `+1 every ${s(V2.refillMs)}`] },
  { ch: 'basics', title: 'Who beats who', art: cycle, how: 'Each element beats the next one, round the circle. Angelic and Unholy beat each other.', does: 'Counter with the element that beats theirs.' },
  ...ATTACK_ELS.flatMap((el): Page[] => [
    { ch: 'elements', title: `${ELEMENTS[el].name} light`, color: ELEMENTS[el].color, art: <SignShape signs={[el]} shape="line" color={ELEMENTS[el].color} />, how: `Sign ${el}, draw one line.`, does: `Leaves ${MARK_NAMES[el]} on a target with no mark.`, chips: [`${V2.punch[el][0]} dmg`, 'Fast'] },
    { ch: 'elements', title: `${ELEMENTS[el].name} heavy`, color: ELEMENTS[el].color, art: <SignShape signs={[el]} shape="h" color={ELEMENTS[el].color} />, how: `Sign ${el}, draw an H.`, does: `On a mark it reacts with (${reactsWith(el)}): a reaction. Otherwise it leaves ${MARK_NAMES[el]}.${el === 'W' ? ` Heals you ${V2.waterHeavyHeal}.` : ''}`, chips: [`${V2.punch[el][1]} dmg`, 'Slower'] },
  ]),
  ...ATTACK_ELS.map((el): Page => ({ ch: 'signatures', title: SIGS[el].name, color: ELEMENTS[el].color, art: <SignShape signs={[el]} shape={SIGNATURE[el]} color={ELEMENTS[el].color} />, how: `Sign ${el}, draw the ${SIGS[el].name}.`, does: SIGS[el].does, chips: [`${V2.sig[SIGNATURE[el]]} dmg`, `${V2.sigPips} pips`] })),
  ...ATTACK_ELS.map((el): Page => ({ ch: 'marks', title: MARK_NAMES[el], color: ELEMENTS[el].color, art: <SignShape signs={[el]} shape="line" color={ELEMENTS[el].color} />, how: `Left by ${ELEMENTS[el].name}. One mark at a time, ${s(V2.markMs)} each.`, does: `${MARK_DOES[el]} Reacts with ${reactsWith(el)}.` })),
  ...REACTIONS.map((r): Page => ({ ch: 'reactions', title: REACTION_NAMES[reactionOf(r.a, r.b)!], art: <ReactionArt a={r.a} b={r.b} />, how: `${ELEMENTS[r.a].name} + ${ELEMENTS[r.b].name}. ${r.ender ? 'An ender: big damage.' : 'An extender: small damage and an effect to keep going (one per chain).'}`, does: r.does, chips: [r.ender ? 'Ender' : 'Extender'] })),
  ...MAGIC.map((m): Page => ({ ch: 'magic', title: m.name, color: ELEMENTS[m.el].color, art: <SignShape signs={[m.el]} shape={m.shape} color={ELEMENTS[m.el].color} />, how: `Sign ${m.el}, draw the ${m.name}.`, does: m.does, chips: m.chips })),
  { ch: 'defense', title: 'Counterspell', art: <SignShape signs={['W']} shape={COUNTER} color={ELEMENTS.W.color} />, how: 'They charge Fire? Water beats Fire: sign W, draw a circle with a diagonal line through it, push.', does: `If they still hold the element yours beats, they're silenced until your next hit, up to ${s(COUNTER_SILENCE_MS)}, and get your mark. Any element's counterspell stops a heal.`, chips: [`Silence up to ${s(COUNTER_SILENCE_MS)}`] },
  { ch: 'defense', title: 'Parry', art: parryArt, how: `Push both hands at the camera in the last ${V2.parryWindow} ms before a spell hits you.`, does: `It goes back at full power, then ${pc(V2.reflect[1])}. Each push uses a parry pip. Parry timer in the Training dummy shows that moment.`, chips: [`Miss: stagger ${s(PARRY_MISS_MS)}`, `Rooted foe: ${V2.rootedParryMs} ms`] },
  { ch: 'status', title: 'Statuses', art: null, spread: (ch) => <StatusSpread ch={ch} />, how: 'Icons under each health bar. Red edge hurts you, green helps.', does: 'The bar under an icon is its time left. A Heal clears your mark, Doom and static.' },
]

const CHAPTERS: { id: string; name: string; color: string }[] = [
  { id: 'basics', name: 'Basics', color: '#ff9f1c' },
  { id: 'elements', name: 'Elements', color: '#ff5470' },
  { id: 'signatures', name: 'Signatures', color: '#6c63ff' },
  { id: 'marks', name: 'Marks', color: '#f783ac' },
  { id: 'reactions', name: 'Reactions', color: '#2ec4b6' },
  { id: 'magic', name: 'Angelic & Unholy', color: '#ffd23f' },
  { id: 'defense', name: 'Defense', color: '#4dabf7' },
  { id: 'status', name: 'Status', color: '#b197fc' },
]

/** `inMatch`: opened from the in-match menu, as an overlay over the fight, with Back instead of Home. */
let lastPage = 0 // the book opens where you left it (this visit)
export function Spellbook({ onHome, inMatch }: { onHome: () => void; inMatch?: boolean }) {
  const [i, setI] = useState(() => lastPage)
  const go = (to: number) => {
    const n = Math.max(0, Math.min(PAGES.length - 1, to))
    if (n === i) return
    lastPage = n
    setI(n)
  }
  const goRef = useRef(go)
  goRef.current = go
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goRef.current(iRef.current + 1)
      if (e.key === 'ArrowLeft') goRef.current(iRef.current - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const iRef = useRef(i)
  iRef.current = i
  const swipe = useRef<number | null>(null)
  const p = PAGES[i]
  const ch = CHAPTERS.find((c) => c.id === p.ch)!
  // The chapter tabs scroll sideways on a phone: the open chapter's tab slides to the middle (Nov 26: the last
  // ones were off screen with nothing saying so), so tapping the last visible tab brings the next ones in.
  const ribbons = useRef<HTMLElement>(null)
  useEffect(() => {
    const nav = ribbons.current
    const tab = nav?.querySelector<HTMLElement>('button.on')
    if (!nav || !tab) return
    nav.scrollTo({ left: tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' })
  }, [p.ch])
  return (
    <main className={`page info-page book-page ${inMatch ? 'in-match' : ''}`}>
      <div className="info-top">
        <h1 className="logo">Spellbook</h1>
        <HomeButton onClick={onHome} back={inMatch} />
      </div>
      <nav className="book-ribbons" aria-label="Chapters" ref={ribbons}>
        {CHAPTERS.map((c) => (
          <button key={c.id} className={c.id === p.ch ? 'on' : ''} style={{ background: c.color }} onClick={() => go(PAGES.findIndex((q) => q.ch === c.id))}>
            {c.name}
          </button>
        ))}
      </nav>
      <section
        className="book"
        onPointerDown={(e) => (swipe.current = e.clientX)}
        onPointerUp={(e) => {
          if (swipe.current === null) return
          const dx = e.clientX - swipe.current
          swipe.current = null
          if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1))
        }}
      >
        <div className="book-spread" key={i}>
          {p.spread ? p.spread(ch) : (
          <>
          <div className="book-leaf left">
            <span className="book-chapter" style={{ background: ch.color }}>{ch.name}</span>
            {p.art}
          </div>
          <div className="book-leaf right">
            <h2 style={{ color: p.color }}>{p.title}</h2>
            <p className="book-how">{p.how}</p>
            <p className="book-does">{p.does}</p>
            {!!p.chips?.length && (
              <div className="book-chips">
                {p.chips.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
            )}
          </div>
          </>
          )}
        </div>
      </section>
      <div className="book-nav">
        <button className="small" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous page">
          <Chevron dir="left" />
        </button>
        <span>
          {i + 1} / {PAGES.length}
        </span>
        <button className="small" onClick={() => go(i + 1)} disabled={i === PAGES.length - 1} aria-label="Next page">
          <Chevron dir="right" />
        </button>
      </div>
    </main>
  )
}


