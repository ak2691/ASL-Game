// Play (was Duel): Casual, Ranked, Custom. Custom is the room codes as before; Casual and Ranked are the queues
// (plans/accounts.md "Matchmaking", mockup 4). Memoized: the page behind redraws every UI tick.
import { memo, useEffect, useRef, useState } from 'react'
import type { OnlineArena, Queue } from './online'
import type { PartyInfo } from './protocol'
import { dismissInvite, useFriends } from './friends'
import { loadProfile, useMe } from './account'
import { PLACEMENTS, TIERS, rankOf } from './ranks'
import { Avatar } from './Avatar'
import { PageTop } from './HomeCorner'

export type PlayTab = 'casual' | 'ranked' | 'custom'
/** Ranked is off for now (Nov 30): the rules are still changing. The server refuses Ranked queues too. */
export const RANKED_ON = false

/** Play v3 (approved mockup-play3, Dec 4): three mode tiles (Casual and Ranked show your record), then a page
 *  per mode: Casual's Queue 1v1 / Queue 2v2, Custom's Join a room / Create a room. The party lives in the top
 *  bar. Memoized: the page behind redraws every UI tick; props are stable or change only on input. */
export const PlayMenu = memo(function PlayMenu(props: {
  arena: OnlineArena | null
  joinCode: string
  setJoinCode: (c: string) => void
  onSignIn?: () => void
  queue: Queue // changes only when the server says so
  onFind: (mode: 'casual' | 'ranked', size: '1v1' | '2v2') => void
  party: PartyInfo | null // changes only when the server says so
  onHome: () => void
}) {
  const { arena, joinCode, setJoinCode, queue, onFind, party, onHome } = props
  // While searching or answering a match: its own timer (the page behind doesn't redraw this).
  const [, tick] = useState(0)
  useEffect(() => {
    if (queue.state === 'off') return
    const id = setInterval(() => tick((n) => n + 1), 250)
    return () => clearInterval(id)
  }, [queue.state])
  const [view, setView] = useState<'modes' | PlayTab>(queue.state !== 'off' ? 'casual' : 'modes')
  const rec = useRecord()
  const duo = !!party && party.members.length > 1
  const follower = duo && !party.members.find((m) => m.you)?.leader
  const crumb = view === 'casual' ? 'Casual' : view === 'ranked' ? 'Ranked' : view === 'custom' ? 'Custom' : 'Play'
  const color = view === 'custom' ? '#8fd8ff' : view === 'ranked' ? '#ffe14d' : '#ff8a4a'
  const back = () => {
    if (view === 'modes') return onHome()
    if (queue.state === 'searching') arena?.cancelMatch()
    setView('modes')
  }
  const recLine = (r: { wins: number; losses: number } | null) => (
    <div className="pm-facts">
      {r && (
        <div className="pm-fact">
          Your record <b>{r.wins} W</b> <b className="l">{r.losses} L</b>
        </div>
      )}
    </div>
  )
  return (
    <div className="play2 play3">
      <PageTop crumb={crumb} color={color} onBack={back} onHome={onHome} extra={<PartyBar party={party} arena={arena} />} />
      <div className="p3-pg">
        {view === 'modes' && (
          <div className="p3-tiles three">
            <button className="p3-tile" style={{ '--c': '#ff8a4a', '--sign': 'url(/asl/F.svg)' } as React.CSSProperties} onClick={() => setView('casual')}>
              <i className="big" />
              <h2>Casual</h2>
              <div className="what">Queue 1v1 or 2v2. No rating.</div>
              {recLine(rec?.casual ?? null)}
            </button>
            <button className={`p3-tile ${RANKED_ON ? '' : 'off'}`} disabled={!RANKED_ON} style={{ '--c': '#ffe14d', '--sign': 'url(/asl/L.svg)' } as React.CSSProperties} onClick={() => setView('ranked')}>
              <i className="big" />
              <h2>Ranked</h2>
              <div className="what">Climb the ranks.</div>
              {recLine(rec?.ranked ?? null)}
              {!RANKED_ON && <span className="pm-soon">Coming soon</span>}
            </button>
            <button className="p3-tile" style={{ '--c': '#8fd8ff', '--sign': 'url(/asl/I.svg)' } as React.CSSProperties} onClick={() => setView('custom')}>
              <i className="big" />
              <h2>Custom</h2>
              <div className="what">Play friends with a room code. Up to 4, you set the HP.</div>
            </button>
          </div>
        )}
        {(view === 'casual' || view === 'ranked') && (
          <div className="p3-tiles two">
            {(['1v1', '2v2'] as const).map((size) => {
              const mode = view === 'ranked' ? 'ranked' : 'casual'
              const mine = queue.state === 'searching' && queue.size === size
              const cant = (duo && size === '1v1') || follower
              return (
                <div key={size} className={`p3-tile ${cant ? 'off' : ''}`} style={{ '--c': view === 'ranked' ? '#ffe14d' : '#ff8a4a', '--sign': `url(/hands/asl-${size === '1v1' ? 'one' : 'two'}.svg)` } as React.CSSProperties}>
                  <i className="big" />
                  <h2>{size}</h2>
                  <div className="what">{size === '1v1' ? 'You against one wizard.' : 'You and a teammate against two. Your party plays together.'}</div>
                  <div className="pm-facts">
                    {mine ? (
                      <div className="pm-queue">
                        <b>{clockText(performance.now() - queue.since)}</b>
                        <span>In queue</span>
                        <button className="rd-btn" onClick={() => arena?.cancelMatch()}>Cancel</button>
                      </div>
                    ) : (
                      <button className="rd-btn pm-go" disabled={cant || queue.state === 'searching'} onClick={() => onFind(mode, size)}>
                        Queue {size}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
        {(view === 'casual' || view === 'ranked') && (follower || (queue.state === 'off' && queue.note)) && (
          <p className="p3-note">{follower ? 'Your party leader queues.' : queue.state === 'off' ? queue.note : ''}</p>
        )}
        {view === 'custom' && (
          <div className="p3-tiles two">
            <div className="p3-tile" style={{ '--c': '#8fd8ff', '--sign': 'url(/hands/asl-four.svg)' } as React.CSSProperties}>
              <i className="big" />
              <h2>Join a room</h2>
              <div className="what">Type the 4-letter code a friend sent you.</div>
              <form
                className="pm-facts pm-code"
                onSubmit={(e) => {
                  e.preventDefault()
                  arena?.join(joinCode)
                }}
              >
                <input value={joinCode} maxLength={4} placeholder="Room code" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" aria-label="Room code" onChange={(e) => setJoinCode(e.target.value.toUpperCase())} />
                <button className="rd-btn pm-go" type="submit" disabled={joinCode.length !== 4}>Join</button>
              </form>
            </div>
            <div className="p3-tile" style={{ '--c': '#8fd8ff', '--sign': 'url(/asl/C.svg)' } as React.CSSProperties}>
              <i className="big" />
              <h2>Create a room</h2>
              <div className="what">Get a code to share. Up to 4 players. You set the HP.</div>
              <div className="pm-facts">
                <button className="rd-btn pm-go" onClick={() => arena?.create()}>Create room</button>
              </div>
            </div>
          </div>
        )}
      </div>
      {queue.state === 'found' && <MatchFound queue={queue} arena={arena} />}
    </div>
  )
})

/** Your Casual and Ranked record (wins and losses), from your own profile; null while loading or signed out. */
function useRecord() {
  const me = useMe()
  const name = me?.account?.username ?? null
  const [rec, setRec] = useState<{ casual: { wins: number; losses: number }; ranked: { wins: number; losses: number } } | null>(null)
  useEffect(() => {
    if (!name) return setRec(null)
    let live = true
    void loadProfile(name).then((p) => {
      if (live && typeof p !== 'string') setRec({ casual: p.record.casual, ranked: p.record.ranked })
    })
    return () => void (live = false)
  }, [name])
  return rec
}

const clockText = (ms: number) => {
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Match found (approved mockup): only you and your own party are shown; everyone else is a "?" until the
 *  match starts (the server doesn't send their names either), so nobody can dodge. */
function MatchFound({ queue, arena }: { queue: Extract<Queue, { state: 'found' }>; arena: OnlineArena | null }) {
  const me = useMe()
  const left = Math.max(0, queue.endsAt - performance.now())
  const allies = queue.others.filter((o) => o.ally)
  const foes = queue.others.filter((o) => !o.ally)
  const total = queue.others.length + 1
  const done = queue.others.filter((o) => o.accepted).length + (queue.you ? 1 : 0)
  const slot = (key: string, name: string | null, ok: boolean, anon: boolean) => (
    <span key={key} className={`p2-slot ${anon ? 'anon' : ''} ${ok ? 'ok' : ''}`}>{!anon && <Avatar name={name} />}</span>
  )
  return (
    <div className="p2-found" role="alertdialog" aria-label="Match found">
      <div className="fbox">
        <h2>Match found</h2>
        <div className="vs">
          <div className="side1">
            {slot('you', me?.account?.username ?? 'you', queue.you, false)}
            {allies.map((o, i) => slot(`a${i}`, o.name, o.accepted, !o.name))}
          </div>
          <em>VS</em>
          <div className="side2">{foes.map((_, i) => slot(`f${i}`, null, foes[i].accepted, true))}</div>
        </div>
        <div className="acc">
          <button className="rd-btn main" disabled={queue.you} onClick={() => arena?.acceptMatch()}>{queue.you ? 'Accepted' : 'Accept'}</button>
          <div className="tm"><i style={{ width: `${(left / 10000) * 100}%` }} /></div>
          <div className="cnt"><span>{done} of {total} accepted</span><b>{Math.ceil(left / 1000)} s</b></div>
        </div>
      </div>
    </div>
  )
}

/** The party, in the top bar (Dec 4): your square, then your partner or a + that opens a small box: your code
 *  to share, or a friend's code to join. A party invite from a friend shows in the same box. */
export function PartyBar({ party, arena }: { party: PartyInfo | null; arena: OnlineArena | null }) {
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState('')
  const { invite } = useFriends()
  const me = useMe()
  const box = useRef<HTMLDivElement>(null)
  const invited = !!invite && invite.code !== party?.code
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    addEventListener('pointerdown', away)
    return () => removeEventListener('pointerdown', away)
  }, [open])
  const others = party?.members.filter((m) => !m.you) ?? []
  const toggle = () => {
    if (!open && !party) arena?.makeParty()
    setOpen(!open)
  }
  return (
    <div className="pbar" ref={box}>
      <small>Party</small>
      <span className="pb-sq" title="You">
        <Avatar name={me?.account?.username ?? null} portrait={me?.account?.portrait} />
      </span>
      {others.map((m, i) => (
        <span key={i} className={`pb-sq ${m.here ? '' : 'away'}`} title={m.name}>
          <Avatar name={m.name} />
        </span>
      ))}
      <button className={`pb-add ${invited ? 'ping' : ''} ${others.length ? 'more' : ''}`} aria-label="Party" aria-expanded={open} onClick={toggle}>
        {others.length ? '⋯' : '+'}
      </button>
      {open && (
        <div className="pb-pop" role="dialog" aria-label="Party">
          {invited && (
            <div className="pb-inv">
              <span>
                <b>{invite!.from}</b> invited you.
              </span>
              <button
                className="rd-btn"
                onClick={() => {
                  arena?.joinParty(invite!.code)
                  dismissInvite()
                  setOpen(false)
                }}
              >
                Join
              </button>
            </div>
          )}
          {others.length === 0 ? (
            <>
              <h3>Invite to your party</h3>
              <div className="pb-note">Share this code</div>
              <span className="pb-code">{party?.code ?? '····'}</span>
              <div className="pb-note">Or join a friend's party</div>
              <form
                className="pb-join"
                onSubmit={(e) => {
                  e.preventDefault()
                  arena?.joinParty(code)
                  setOpen(false)
                }}
              >
                <input value={code} maxLength={4} placeholder="Party code" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} aria-label="Party code" onChange={(e) => setCode(e.target.value.toUpperCase())} />
                <button className="rd-btn" type="submit" disabled={code.length !== 4}>Join</button>
              </form>
            </>
          ) : (
            <button
              className="rd-btn pb-leave"
              onClick={() => {
                arena?.leaveParty()
                setOpen(false)
              }}
            >
              Leave party
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** A tier badge (Nov 28): a rune sigil, picked over the shield ("Breaking the seal", plans/mockups/rank-sigils.html).
 *  Inside: a magic circle in the tier's color whose shape gains a side each tier (triangle, square, pentagon,
 *  hexagon, octagon), an inner ring from Apprentice, runes from Mage. Outside, the climb shows as points breaking
 *  out of the circle: 4 small (Apprentice), 4 long (Mage), 8 (High Mage), 16 in two lengths (Archmage). The
 *  division (1-3) is that many marks at the top. Before placement: a dashed grey circle. No animation. */
export function RankBadge({ rating, size = 34 }: { rating: number | null; size?: number }) {
  const r = rating === null ? null : rankOf(rating)
  const ink = '#15132e'
  const C = 50
  if (!r)
    return (
      <svg className="rank-badge" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <circle cx={C} cy={C} r="30" fill={ink} stroke="#8a87c0" strokeWidth="5" strokeDasharray="8 7" />
        {/* Unranked or in placements (Dec 4): a question mark, clearer than a dot. */}
        <text x={C} y={C} textAnchor="middle" dominantBaseline="central" fontSize="34" fontWeight="700" fill="#8a87c0" fontFamily="var(--title, inherit)">?</text>
      </svg>
    )
  const t = TIERS.findIndex((x) => x.name === r.tier)
  const pt = (a: number, rad: number) => [C + rad * Math.cos(a), C + rad * Math.sin(a)]
  const path = (ps: number[][]) => ps.map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + ' Z'
  const sides = [3, 4, 5, 6, 8][t]
  const shape = path(Array.from({ length: sides }, (_, k) => pt(-Math.PI / 2 + (k * 2 * Math.PI) / sides, 17)))
  // Points breaking out of the circle: [count, outer radius, half width (radians), turn].
  const all: [number, number, number, number][][] = [
    [],
    [[4, 37, 0.12, -Math.PI / 4]],
    [[4, 42, 0.14, -Math.PI / 2]],
    [[8, 43, 0.1, -Math.PI / 2]],
    [[8, 39, 0.12, -Math.PI / 2 + Math.PI / 8], [8, 48, 0.1, -Math.PI / 2]],
  ]
  const sets = all[t]
  const spikes = sets.flatMap(([n, out, w, turn]) =>
    Array.from({ length: n }, (_, k) => {
      const a = turn + (k * 2 * Math.PI) / n
      return path([pt(a - w, 30), pt(a, out), pt(a + w, 30)])
    }),
  )
  const runes = t >= 2 ? Array.from({ length: 8 }, (_, k) => pt(Math.PI / 8 + (k * Math.PI) / 4, 26)) : [] // off the top, where the division marks go
  const marks = Array.from({ length: r.division }, (_, k) => (k - (r.division - 1) / 2) * 0.26)
  return (
    <svg className="rank-badge" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      {spikes.map((d, k) => (
        <path key={k} d={d} fill={r.color} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
      ))}
      <circle cx={C} cy={C} r="30" fill={ink} stroke={r.color} strokeWidth="5" />
      {t >= 1 && <circle cx={C} cy={C} r="22" fill="none" stroke={r.color} strokeWidth="2.5" />}
      <path d={shape} fill="none" stroke={r.color} strokeWidth="3.2" strokeLinejoin="round" />
      {runes.map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r={t >= 4 ? 2.8 : 2} fill={r.color} />
      ))}
      <circle cx={C} cy={C} r={4 + t} fill={r.color} />
      {marks.map((a, k) => {
        const [x1, y1] = [C + 20 * Math.sin(a), C - 20 * Math.cos(a)]
        const [x2, y2] = [C + 26 * Math.sin(a), C - 26 * Math.cos(a)]
        return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fffaf0" strokeWidth="3.2" strokeLinecap="round" />
      })}
    </svg>
  )
}

/** After a Ranked match: the change, your tier, and how far to the next division (mockup 6). */
export const RatedCard = memo(function RatedCard({ rated }: { rated: { before: number; after: number; games: number; won: boolean } }) {
  const diff = rated.after - rated.before
  const placing = rated.games < PLACEMENTS
  const r = rankOf(rated.after)
  return (
    <div className="rated-card">
      {placing ? (
        <b className="rated-title">Placement {rated.games} of {PLACEMENTS}</b>
      ) : (
        <span className="rated-tier">
          <RankBadge rating={rated.after} size={40} />
          <b className="rated-title">{r.label}</b>
        </span>
      )}
      <b className={`rated-diff ${diff >= 0 ? 'up' : 'down'}`}>{diff >= 0 ? `+${diff}` : diff}</b>
      <span className="play-line dim">
        {placing
          ? `${PLACEMENTS - rated.games} more to see your rank.`
          : r.next
            ? `${rated.after.toLocaleString()} rating. ${r.next - rated.after} more to the next division.`
            : `${rated.after.toLocaleString()} rating. The top division.`}
      </span>
    </div>
  )
})
