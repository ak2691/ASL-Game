// A wizard's profile (approved mockup-profile.html, Dec 4): who and when they joined, a Ranked performance panel
// (The Finals style: six numbers, the badge and rating beside them, a win/loss bar), Spellcasting, and recent
// ranked matches in the side column. No casual stats. Opponents' names open their profiles.
import { useEffect, useState, type ReactNode } from 'react'
import { Avatar } from './Avatar'
import { RankBadge } from './PlayMenu'
import { loadProfile, type Profile } from './account'
import { PLACEMENTS, rankOf } from './ranks'

const num = (n: number) => n.toLocaleString()
const pct = (x: number | null) => (x == null ? '–' : `${Math.round(x * 100)}%`)

/** "2 h ago", "Yesterday", "3 days ago", then the date. */
function ago(at: string) {
  const ms = Date.now() - new Date(at).getTime()
  const h = Math.floor(ms / 3600000)
  if (h < 1) return 'Just now'
  if (h < 24) return `${h} h ago`
  const d = Math.floor(h / 24)
  if (d === 1) return 'Yesterday'
  if (d < 7) return `${d} days ago`
  return new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function ProfileView({ name, onOpen, actions }: { name: string; onOpen: (name: string) => void; actions?: ReactNode }) {
  const [p, setP] = useState<Profile | string | null>(null)
  useEffect(() => {
    let live = true
    setP(null)
    loadProfile(name).then((r) => live && setP(r))
    return () => {
      live = false
    }
  }, [name])
  if (!p) return <p className="pf-note">Loading</p>
  if (typeof p === 'string') return <p className="pf-note pf-err">{p}</p>

  const r = p.ranked
  const { wins, losses } = p.record.ranked
  const games = wins + losses
  const placed = r.rating !== null && r.games >= PLACEMENTS
  const rank = placed ? rankOf(r.rating!) : null
  const recent = p.recent.filter((m) => m.mode === 'ranked')
  return (
    <div className="pf">
      <div className="pf-main">
        <div className="pf-hero">
          <Avatar name={p.username} portrait={p.portrait} />
          <div className="who">
            <h2>{p.username}</h2>
            <span>Joined {new Date(p.since).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</span>
          </div>
        </div>
        <div className="perf">
          <div className="hd">Ranked</div>
          <div className="rk2">
            <div className="pgrid">
              <div><span>Matches</span><b>{num(games)}</b></div>
              <div><span>Wins</span><b className="w">{num(wins)}</b></div>
              <div><span>Losses</span><b className="l">{num(losses)}</b></div>
              <div><span>Win rate</span><b>{games ? `${Math.round((wins / games) * 100)}%` : '–'}</b></div>
              <div><span>Best streak</span><b>{num(p.record.bestStreak)}</b></div>
              <div><span>Drawing accuracy</span><b>{pct(p.casting.readRate)}</b></div>
            </div>
            <div className="rate">
              <RankBadge rating={placed ? r.rating : null} size={70} />
              <div>
                {rank ? (
                  <>
                    <b>{num(r.rating!)}</b>
                    <span style={{ color: rank.color }}>{rank.label}</span>
                  </>
                ) : (
                  <span className="plc">Placement {Math.min(r.games, PLACEMENTS)} of {PLACEMENTS}</span>
                )}
              </div>
            </div>
          </div>
          <div className="wl">{games ? <><i style={{ flex: wins }} /><u style={{ flex: losses }} /></> : <s />}</div>
        </div>
        <div className="perf">
          <div className="hd">Spellcasting</div>
          <div className="pgrid four">
            <div><span>Spells cast</span><b>{num(p.casting.casts)}</b></div>
            <div><span>Parries</span><b>{num(p.casting.parries)}</b></div>
            <div><span>Counterspells</span><b>{num(p.casting.silences)}</b></div>
            <div><span>Bots beaten</span><b>{p.towerBeaten}/{p.towerTotal}</b></div>
          </div>
        </div>
      </div>
      <div className="pf-side">
        <div className="perf grow">
          <div className="hd">Recent ranked</div>
          {recent.length === 0 && <p className="pf-note">No ranked matches yet.</p>}
          {recent.map((m) => (
            <div key={m.id} className="match" style={{ '--r': m.won ? '#6be38a' : '#e0566b' } as React.CSSProperties}>
              <em>{m.won ? 'Win' : 'Loss'}</em>
              <b className="nm">
                {m.foes.map((f, i) => (
                  <span key={i}>
                    {i > 0 && ' & '}
                    {f.guest ? f.name : <NameLink name={f.name} onOpen={onOpen} />}
                  </span>
                ))}
              </b>
              <small>{ago(m.at)}</small>
            </div>
          ))}
        </div>
        {actions && <div className="pf-btns">{actions}</div>}
      </div>
    </div>
  )
}

/** A player's name in a match line: opens their profile. */
function NameLink({ name, onOpen }: { name: string; onOpen: (name: string) => void }) {
  return (
    <a
      className="profile-link"
      href={`#${encodeURIComponent(name)}`}
      onClick={(e) => {
        e.preventDefault()
        onOpen(name)
      }}
    >
      {name}
    </a>
  )
}
