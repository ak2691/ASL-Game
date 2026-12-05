/** Loading icon (Dec 4): the Water Tidal Wave curl, rocking. Fades in after a short delay, so a fast load shows
 *  nothing at all instead of a flash. */
export function WaveLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="wave-loader" role="status" aria-label={label}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <linearGradient id="wl-g" x1="0" y1="1" x2="0.4" y2="0">
            <stop offset="0" stopColor="#1f5fd0" stopOpacity="0.2" />
            <stop offset="0.6" stopColor="#3d8bff" />
            <stop offset="1" stopColor="#bfe0ff" />
          </linearGradient>
        </defs>
        <path d="M2 98 L2 70 Q10 40 34 26 Q62 8 84 20 Q98 30 90 46 Q84 34 70 36 Q56 40 60 56 Q66 72 98 74 L98 98 Z" fill="url(#wl-g)" />
        <path d="M30 28 Q60 8 84 20 Q98 30 90 46" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        {[[94, 14, 4], [86, 8, 3], [98, 26, 2.5]].map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} fill="#fff" />
        ))}
      </svg>
    </div>
  )
}
