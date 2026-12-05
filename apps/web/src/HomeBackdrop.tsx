// Page background (Dec 4 redesign): one of the five element photos, dimmed, with a few drifting motes in the
// element's colour. Picked once per load and kept mounted across page changes. The arena and Privacy hide it (CSS).
import { useEffect, useMemo, useState } from 'react'

const SETS: [name: string, mote: string, dx: number, dy: number, br: number][] = [
  ['fire', '#ff8a4a', 0, -1, 0.34],
  ['earth', '#e0b07a', 1, 0.15, 0.3],
  ['water', '#bfe2ff', -0.6, 0.6, 0.3],
  ['lightning', '#e9e2ff', 0.2, 0.9, 0.28],
  ['ice', '#dff4ff', 0.3, 1, 0.28],
]

export function HomeBackdrop() {
  // Dec 4: the five squares on Home pick it; the pick is kept in this browser (random until you pick).
  const [pick, setPick] = useState(() => {
    try {
      const saved = localStorage.getItem('spells-backdrop')
      const k = SETS.findIndex((x) => x[0] === saved)
      if (k >= 0) return k
    } catch {
      /* no storage */
    }
    return Math.floor(Math.random() * SETS.length)
  })
  useEffect(() => {
    const on = (e: Event) => setPick((e as CustomEvent<number>).detail)
    addEventListener('backdrop-pick', on)
    return () => removeEventListener('backdrop-pick', on)
  }, [])
  const [name, mote, dx, dy, br] = SETS[pick]
  const motes = useMemo(
    () =>
      Array.from({ length: 22 }, () => {
        const sz = 2 + Math.random() * 3
        return {
          left: `${Math.random() * 100}%`, top: `${8 + Math.random() * 88}%`, width: sz, height: sz,
          '--t': `${7 + Math.random() * 8}s`, '--d': `${-Math.random() * 12}s`,
          '--dx': `${dx * 160 + (Math.random() - 0.5) * 60}px`, '--dy': `${dy * 160 + (Math.random() - 0.5) * 40}px`,
        } as React.CSSProperties
      }),
    [dx, dy],
  )
  return (
    <div className="home-backdrop" style={{ '--p': mote } as React.CSSProperties}>
      <div className="bdp" aria-hidden style={{ backgroundImage: `url(/backdrops/${name}.jpg)`, '--br': br } as React.CSSProperties} />
      <div className="bdp-tint" aria-hidden />
      {motes.map((s, i) => <i key={i} className="mote" style={s} />)}
    </div>
  )
}

/** Home's five squares (mockup-bands3): pick the background; kept in this browser. */
export function BackdropDots() {
  const [pick, setPick] = useState(() => {
    try {
      return SETS.findIndex((x) => x[0] === localStorage.getItem('spells-backdrop'))
    } catch {
      return -1
    }
  })
  const choose = (k: number) => {
    setPick(k)
    try {
      localStorage.setItem('spells-backdrop', SETS[k][0])
    } catch {
      /* not saved */
    }
    dispatchEvent(new CustomEvent('backdrop-pick', { detail: k }))
  }
  return (
    <div className="bd-dots" role="group" aria-label="Background">
      {SETS.map((x, k) => (
        <button key={x[0]} className={k === pick ? 'on' : ''} style={{ backgroundImage: `url(/backdrops/${x[0]}.jpg)`, '--p': x[1] } as React.CSSProperties} aria-label={x[0]} aria-pressed={k === pick} title={x[0]} onClick={() => choose(k)} />
      ))}
    </div>
  )
}
