// The mini Spellbook (Nov 30): a small study aid the player parks anywhere over a fight. Each element's sign and
// its drawings, nothing else. Drag by the top bar, collapse to the bar, close. Position and collapse are saved.
// It sits over a running arena, so (repo CLAUDE.md): memoized, stable props only, dragging moves the DOM directly
// (no re-render per move), the list has its own scroll layer, and onBusy lets the page throttle while it's handled.
import { memo, useEffect, useRef, useState } from 'react'
import { COUNTER, ELEMENTS, SIGNATURE, ANGELIC_SHAPES, UNHOLY_SHAPES } from './spells'
import { SHAPE_PATHS, SHAPE_STARTS } from './shapePaths'

const POS_KEY = 'minibook-pos'
const FOLD_KEY = 'minibook-folded'

const GROUPS: { el: string; shapes: string[] }[] = [
  ...['F', 'I', 'W', 'E', 'L'].map((el) => ({ el, shapes: ['line', 'h', SIGNATURE[el]] })),
  { el: 'A', shapes: ANGELIC_SHAPES },
  { el: 'U', shapes: UNHOLY_SHAPES },
]

const Mini = ({ shape, color }: { shape: string; color: string }) => (
  <svg className="mb-shape" viewBox="-2 -2 44 44" style={{ color }} aria-label={shape}>
    <path d={SHAPE_PATHS[shape]} fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx={SHAPE_STARTS[shape][0]} cy={SHAPE_STARTS[shape][1]} r="2.8" fill="#ffd24d" stroke="#1d1b2e" strokeWidth="1" />
  </svg>
)

const loadPos = (): { x: number; y: number } | null => {
  try {
    const p = JSON.parse(localStorage.getItem(POS_KEY) || 'null')
    return p && typeof p.x === 'number' && typeof p.y === 'number' ? p : null
  } catch {
    return null
  }
}

export const MiniBook = memo(function MiniBook({ onClose, onBusy }: { onClose: () => void; onBusy: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [folded, setFolded] = useState(() => localStorage.getItem(FOLD_KEY) === '1')
  const pos = useRef(loadPos())
  const drag = useRef<{ dx: number; dy: number } | null>(null)

  const place = (x: number, y: number) => {
    const el = box.current
    if (!el) return
    const w = el.offsetWidth
    const h = el.offsetHeight
    // Keep the top bar on screen so it can always be dragged back.
    const cx = Math.max(0, Math.min(window.innerWidth - w, x))
    const cy = Math.max(0, Math.min(window.innerHeight - Math.min(h, 40), y))
    pos.current = { x: cx, y: cy }
    el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`
    // Parked low, the list shortens (and scrolls) instead of running off the screen.
    el.style.maxHeight = `${Math.max(40, Math.min(window.innerHeight * 0.7, 460, window.innerHeight - cy - 8))}px`
  }
  useEffect(() => {
    const p = pos.current ?? { x: window.innerWidth - (box.current?.offsetWidth ?? 200) - 8, y: 64 }
    place(p.x, p.y)
    const onResize = () => pos.current && place(pos.current.x, pos.current.y)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const fold = () => {
    setFolded((f) => {
      try {
        localStorage.setItem(FOLD_KEY, f ? '0' : '1')
      } catch {
        /* fine */
      }
      return !f
    })
  }

  return (
    <div className={`minibook ${folded ? 'folded' : ''}`} ref={box} onPointerDown={onBusy} onWheel={onBusy}>
      <div
        className="mb-bar"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return
          const p = pos.current ?? { x: 0, y: 0 }
          drag.current = { dx: e.clientX - p.x, dy: e.clientY - p.y }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!drag.current) return
          onBusy()
          place(e.clientX - drag.current.dx, e.clientY - drag.current.dy)
        }}
        onPointerUp={() => {
          drag.current = null
          try {
            localStorage.setItem(POS_KEY, JSON.stringify(pos.current))
          } catch {
            /* fine */
          }
        }}
      >
        <b className="mb-title">Spellbook</b>
        <button className="mb-btn" onClick={fold} aria-label={folded ? 'Expand' : 'Collapse'} title={folded ? 'Expand' : 'Collapse'}>
          <svg viewBox="0 0 24 24" aria-hidden><path d={folded ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6'} /></svg>
        </button>
        <button className="mb-btn" onClick={onClose} aria-label="Close" title="Close">
          <svg viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      {!folded && (
        <div className="mb-body" onScroll={onBusy}>
          {GROUPS.map(({ el, shapes }) => (
            <div className="mb-row" key={el} style={{ borderColor: ELEMENTS[el].color }}>
              <img className="mb-sign" src={`/asl/${el}.svg`} alt={`ASL ${el}`} />
              {shapes.map((s) => (
                <Mini key={s} shape={s} color={ELEMENTS[el].color} />
              ))}
            </div>
          ))}
          <div className="mb-row mb-counter">
            <span className="mb-label">Counter</span>
            <Mini shape={COUNTER} color="#e8e6f5" />
          </div>
        </div>
      )}
    </div>
  )
})
