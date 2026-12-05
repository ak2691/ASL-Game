// The end of a fight (approved mockup-results.html, Dec 4): Victory or Defeat, then for Ranked the rank badge
// popping in, the rating counting up, the bar showing what you gained (white) or lost (red) inside your division,
// and the division ladder; then the match's numbers and three equal-height buttons (1 : 1.6 : 1).
import { memo, useEffect, useState } from 'react'
import { RankBadge } from './PlayMenu'
import { PLACEMENTS, rankOf } from './ranks'

export type ResultButton = { label: string; onClick: () => void }
export interface MatchStats {
  cast: number
  parries: number
  damage: number
}

/** A number that counts from `from` to `to` (1.2 s, after a short wait), or jumps with reduced motion. */
function CountUp({ from, to }: { from: number; to: number }) {
  const [v, setV] = useState(from)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setV(to)
    let raf = 0
    const t0 = performance.now() + 600
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1200))
      setV(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [from, to])
  return <>{v.toLocaleString()}</>
}

export const Results = memo(function Results(props: {
  won: boolean
  rated: { before: number; after: number; games: number } | null
  stats: MatchStats
  left: ResultButton
  main: ResultButton
  right: ResultButton | null
}) {
  const { won, rated, stats, left, main, right } = props
  // Dec 4: your home background behind the results (dimmed in CSS), the one this page load picked.
  const [bg] = useState(() => document.querySelector<HTMLElement>('.home-backdrop .bdp')?.style.backgroundImage ?? '')
  const c = won ? '#6be38a' : '#e0566b'
  const r = rated ? rankOf(rated.after) : null
  const placing = rated ? rated.games < PLACEMENTS : false
  // The bar is your division (100 points): what you had, then the gain (white) or the loss (red).
  let bar: { a: number; g: number; lost: boolean } | null = null
  let ladder: { label: string; rating: number; cls: string }[] = []
  if (rated && r && !placing) {
    const start = (r.next ?? rated.after + 1) - 100
    const clamp = (x: number) => Math.max(0, Math.min(100, x))
    const lost = rated.after < rated.before
    const lo = clamp(Math.min(rated.before, rated.after) - start)
    const hi = clamp(Math.max(rated.before, rated.after) - start)
    bar = { a: lo, g: hi - lo, lost }
    const base = start - (r.division - 1) * 100
    ladder = [1, 2, 3].map((d) => ({ label: `${r.tier} ${d}`, rating: base + (d - 1) * 100, cls: d < r.division ? 'past' : d === r.division ? 'now' : '' }))
  }
  const diff = rated ? rated.after - rated.before : 0
  const up = rated && !placing && rankOf(rated.before).label !== r!.label && rated.after > rated.before
  return (
    <div className={`res ${won ? 'won' : 'lost'}`} style={{ '--c': c, '--t': r?.color ?? '#ffd23f' } as React.CSSProperties} role="dialog" aria-label={won ? 'Victory' : 'Defeat'}>
      {bg && <i className="res-bg" style={{ backgroundImage: bg }} aria-hidden />}
      <div className="top">
        <h2>{won ? 'Victory' : 'Defeat'}</h2>
      </div>
      {rated && (
        <div className="rank">
          {placing ? (
            <h3>Placement {rated.games} of {PLACEMENTS}</h3>
          ) : (
            <>
              <span className="badge"><RankBadge rating={rated.after} size={132} /></span>
              {up && <span className="up">Rank up</span>}
              <h3>{r!.label}</h3>
            </>
          )}
          <div className="pts">
            <b><CountUp from={rated.before} to={rated.after} /></b>
            <span className="d">{diff >= 0 ? `+${diff}` : diff}</span>
          </div>
        </div>
      )}
      {bar && (
        <div className="bar">
          <div className="was" style={{ width: `${bar.a}%` }} />
          <div className={bar.lost ? 'lost' : 'gain'} style={{ left: `${bar.a}%`, width: `${bar.g}%` }} />
        </div>
      )}
      {ladder.length > 0 && (
        <div className="ladder">
          {ladder.map((s) => (
            <span key={s.label} className={`step ${s.cls}`}>
              <RankBadge rating={s.rating} size={26} />
              <span>{s.label}</span>
            </span>
          ))}
        </div>
      )}
      <div className="kpis">
        <div className="kpi"><span>Spells cast</span><b>{stats.cast}</b></div>
        <div className="kpi"><span>Parries</span><b>{stats.parries}</b></div>
        <div className="kpi"><span>Damage</span><b>{stats.damage}</b></div>
      </div>
      <div className="btns">
        <button className="btn home" onClick={left.onClick}>{left.label}</button>
        <button className="btn go" onClick={main.onClick}>{main.label}</button>
        {right ? <button className="btn rem" onClick={right.onClick}>{right.label}</button> : <span />}
      </div>
    </div>
  )
})
