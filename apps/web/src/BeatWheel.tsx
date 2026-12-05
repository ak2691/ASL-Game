// What beats what (Dec 4): the five attack elements round a circle, each beating the next, and Angelic and
// Unholy below with arrows both ways (they beat each other). One picture, shared by the Tutorial and Spellbook.
import { chargeInfo } from './spells'

const RING = ['W', 'F', 'I', 'E', 'L']
const at = (k: number) => {
  const a = -Math.PI / 2 + (k * 2 * Math.PI) / RING.length
  return [50 + 34 * Math.cos(a), 50 + 34 * Math.sin(a)]
}

export function BeatWheel() {
  const label = 'Water beats Fire, Fire beats Ice, Ice beats Earth, Earth beats Lightning, Lightning beats Water. Angelic and Unholy beat each other.'
  return (
    <div className="beat-wheel">
      <svg viewBox="0 0 100 128" role="img" aria-label={label}>
        <defs>
          <marker id="bw-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="#a9a7b6" />
          </marker>
        </defs>
        {RING.map((e, k) => {
          const [x1, y1] = at(k)
          const [x2, y2] = at(k + 1)
          const t = (f: number) => [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f]
          const [ax, ay] = t(0.27)
          const [bx, by] = t(0.73)
          return <line key={e} x1={ax} y1={ay} x2={bx} y2={by} className="bw-arrow" markerEnd="url(#bw-arrow)" />
        })}
        {RING.map((e, k) => {
          const [x, y] = at(k)
          return (
            <g key={e}>
              <circle cx={x} cy={y} r="9" fill={chargeInfo(e).color} />
              <text x={x} y={y} className="bw-letter">{e}</text>
            </g>
          )
        })}
        <line x1="41" y1="116" x2="59" y2="116" className="bw-arrow" markerStart="url(#bw-arrow)" markerEnd="url(#bw-arrow)" />
        <circle cx="30" cy="116" r="9" fill={chargeInfo('A').color} />
        <text x="30" y="116" className="bw-letter">A</text>
        <circle cx="70" cy="116" r="9" fill={chargeInfo('U').color} />
        <text x="70" y="116" className="bw-letter">U</text>
      </svg>
    </div>
  )
}
