// Home page corner: the Spellbook (book) and Settings (gear), as icon buttons.
export const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)
export const BOOK = 'M4 3h12a2 2 0 0 1 2 2v12H4z M7 3v14 M18 7h2v14H6v-4 M9 21v-2 M12.5 6.5l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z'
/** Lucide's cog (Dec 4): the old gear read as a brightness icon. */
export const GEAR =
  'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z'

export function HomeCorner({ onGuide, onSettings }: { onGuide: () => void; onSettings: () => void }) {
  return (
    <div className="home-corner">
      <div className="corner-icons">
        <button className="icon-btn" onClick={onGuide} aria-label="Spellbook" title="Spellbook">
          <Icon d={BOOK} />
        </button>
        <button className="icon-btn" onClick={onSettings} aria-label="Settings" title="Settings">
          <Icon d={GEAR} />
        </button>
      </div>
    </div>
  )
}

/** The one Home button (Nov 25): red, with a house (or a back arrow for Back), on every page that leaves. */
export function HomeButton({ onClick, back, className = '' }: { onClick: () => void; back?: boolean; className?: string }) {
  return (
    <button className={`small book-home ${className}`} onClick={onClick}>
      <Icon d={back ? 'M15 5l-7 7 7 7' : 'M3 11l9-8 9 8 M5 9v12h5v-6h4v6h5V9'} />
      {back ? 'Back' : 'Home'}
    </button>
  )
}

/** A drawn arrow for page buttons (text arrows like ◀ turn into emoji on phones). */
export function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg className="chevron" viewBox="0 0 24 24" aria-hidden="true">
      <path d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** The top bar on every page (Dec 4 redesign): logo, name, where you are, and Back on the right. */
export function PageTop({ crumb, color, onBack, back = 'Back', onHome = onBack, extra }: { crumb: string; color: string; onBack: () => void; back?: string; onHome?: () => void; extra?: React.ReactNode }) {
  return (
    <header className="rd-top">
      {/* The logo and name go home, like Back on most pages. */}
      <button className="rd-home" onClick={onHome} aria-label="Home">
        <img className="rd-logo" src="/logo-mark.svg" alt="" />
        <h1>ABRACADUEL</h1>
      </button>
      <span className="rd-crumb" style={{ color }}>{crumb}</span>
      {extra}
      <button className="rd-back" onClick={onBack}>{back}</button>
    </header>
  )
}
