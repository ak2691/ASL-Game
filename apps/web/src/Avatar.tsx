// A player's picture (Dec 4 redesign): a hand sign on a dark square in that sign's element colour. Picked on
// Edit wizard (portrait 'sign:F'); until then, picked from the name, so it's the same everywhere.
export const SIGN_COLOR: Record<string, string> = { F: '#ff6a3d', I: '#8fd8ff', W: '#3d8bff', E: '#b58a4c', L: '#ffe14d', A: '#6be38a', U: '#a05cd6' }
export const SIGNS = Object.keys(SIGN_COLOR)

export function signOf(name: string | null | undefined, portrait?: string | null): string | null {
  if (portrait?.startsWith('sign:') && SIGN_COLOR[portrait[5]]) return portrait[5]
  const n = (name ?? '').trim().toLowerCase()
  if (!n) return null
  let h = 0
  for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return SIGNS[h % SIGNS.length]
}

export function Avatar({ name, portrait, sign }: { name: string | null | undefined; portrait?: string | null; sign?: string }) {
  const s = sign ?? signOf(name, portrait)
  const c = s ? SIGN_COLOR[s] : '#8d8ba0'
  return (
    <span className="portrait avatar" style={{ '--c': c } as React.CSSProperties} aria-hidden="true">
      {s ? <i style={{ '--sign': `url(/asl/${s}.svg)` } as React.CSSProperties} /> : <b>?</b>}
    </span>
  )
}
