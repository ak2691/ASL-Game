import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Hand } from './recognition'
import { SpellPage, type Mode } from './SpellPage'
import { getOnlineFlag } from './online'
import { Spellbook } from './Spellbook'
import { PrivacyPage } from './PrivacyPage'
import { browserProblem } from './camera'
import { SettingsPage } from './SettingsPage'
import { HomeCorner } from './HomeCorner'
import { HomeBackdrop } from './HomeBackdrop'
import { Portrait } from './Ladder'
import { AccountChip, AccountPage } from './AccountPage'
import { loadMe, useMe } from './account'
import { FriendsPage } from './FriendsPage'
import { dismissInvite, setFriendsOn, useFriends, waitingCount } from './friends'
import './App.css'

// The letter model was trained on mirrored copies, so either hand works; we normalize to right.
const HAND: Hand = 'right'
const SLIDE_OUT_MS = 180 // matches page-slide-out in App.css

export default function App() {
  // A refresh goes back home, except mid online room (the server puts you back in your seat).
  // Back from a failed sign-in (?signin=failed): the account page says so.
  const [mode, setMode] = useState<Page | null>(() => getOnlineFlag() ?? (new URLSearchParams(location.search).has('signin') ? 'account' : null))
  // Every page change: the old screen slides out first, then the new one slides in (TETR.IO-style); the
  // background stays put.
  const slideTo = (m: Page | null) => {
    if (document.body.classList.contains('page-leaving')) return
    document.body.classList.add('page-leaving')
    setTimeout(() => {
      // Swap the page first, then drop the class: the other order shows the old page again for a frame (its
      // slide-out ends and nothing covers it yet).
      flushSync(() => setMode(m))
      document.body.classList.remove('page-leaving')
    }, SLIDE_OUT_MS)
  }
  // Who's signed in. A new account (no name yet) goes straight to "Make your wizard".
  const me = useMe()
  useEffect(() => void loadMe(), [])
  const needsName = !!me?.account && !me.account.username
  // Friends (Nov 27): their socket is open whenever you're signed in with a name.
  const named = !!me?.account?.username
  useEffect(() => setFriendsOn(named), [named])
  useEffect(() => {
    if (needsName) setMode((m) => (m === null ? 'account' : m))
  }, [needsName])
  // One backdrop behind every page, kept mounted across page changes so a transition never shows the bare page
  // background. Game screens hide it (CSS), except while one is sliding out.
  return (
    <>
      <HomeBackdrop />
      {mode === 'guide' ? (
        <Spellbook onHome={() => slideTo(null)} />
      ) : mode === 'privacy' ? (
        <PrivacyPage onHome={() => slideTo(null)} />
      ) : mode === 'settings' ? (
        <SettingsPage onHome={() => slideTo(null)} />
      ) : mode === 'friends' ? (
        <FriendsPage onHome={() => slideTo(null)} onPlay={() => slideTo('online')} />
      ) : mode === 'account' ? (
        <AccountPage onHome={() => slideTo(null)} />
      ) : mode ? (
        // onMode is the Tower's Solo / Duo switch: you stay in the tower, so it swaps at once (no slide; Nov 27).
        <SpellPage key={mode} hand={HAND} mode={mode} onHome={() => slideTo(null)} onMode={(m) => setMode(m)} onAccount={() => slideTo('account')} />
      ) : (
        <Home slideTo={slideTo} />
      )}
    </>
  )
}

type Page = Mode | 'guide' | 'privacy' | 'account' | 'friends' | 'settings'

function Home({ slideTo }: { slideTo: (m: Page) => void }) {
  return (
    <main className="home">
      {/* One row beside Spellbook and Settings on desktop; a column under each other on phones. */}
      <div className="home-chips">
        <FriendsChip onOpen={() => slideTo('friends')} />
        <AccountChip onOpen={() => slideTo('account')} />
      </div>
      <InviteToast onJoin={() => slideTo('online')} />
      <HomeCorner onGuide={() => slideTo('guide')} onSettings={() => slideTo('settings')} />
      <div className="home-brand">
        <img className="hero-logo" src="/logo.svg" alt="" />
        <h1 className="logo">Abracaduel</h1>
      </div>
      {/* Modes as wide bars with a line saying what each is (reference: TETR.IO's menu), so the tower behind
          stays visible. Fighting first, learning last. */}
      <nav className="home-menu" aria-label="Game modes">
        {MODES.map((m) => (
          <button key={m.mode} className={`mode-bar mode-${m.mode}`} onClick={() => slideTo(m.mode)}>
            <span className="mode-icon" aria-hidden="true">
              {m.icon}
            </span>
            <span className="mode-text">
              <b>{m.name}</b>
              <small>{m.line}</small>
            </span>
          </button>
        ))}
      </nav>
      {browserProblem() && <p className="home-browser">{browserProblem()}</p>}
      <p className="home-privacy">
        This game needs your camera. Your video stays on your device: it's never saved or shown to anyone.{' '}
        <a href="#privacy" onClick={(e) => (e.preventDefault(), slideTo('privacy'))}>
          Privacy
        </a>
      </p>
    </main>
  )
}


const ICON = { fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
/** The home menu, in order. Practice AI is "The Tower" (its floors are the ladder); Online is "Play" (was Duel). */
const MODES: { mode: Mode; name: string; line: string; icon: React.ReactNode }[] = [
  { mode: 'practice', name: 'The Tower', line: 'Climb its floors alone or with a friend', icon: <Portrait id="ascendant" /> },
  {
    mode: 'online',
    name: 'Play',
    line: 'Casual, Ranked or a custom game',
    icon: (
      <svg viewBox="0 0 40 40">
        <path d="M8 32 L28 12 M12 32 L8 28 M32 32 L12 12 M28 32 L32 28" {...ICON} />
        <path d="M28 12 l3 -6 l3 3 Z M12 12 l-3 -6 l-3 3 Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    mode: 'dummy',
    name: 'Training dummy',
    line: 'Practice your spells, no pressure',
    icon: (
      <svg viewBox="0 0 40 40">
        <circle cx="20" cy="20" r="14" {...ICON} />
        <circle cx="20" cy="20" r="7" {...ICON} />
        <circle cx="20" cy="20" r="1.8" fill="currentColor" />
      </svg>
    ),
  },
  {
    mode: 'tutorial',
    name: 'Tutorial',
    line: 'Learn to cast',
    icon: (
      <svg viewBox="0 0 40 40">
        <path d="M6 10 Q13 7 20 11 Q27 7 34 10 L34 31 Q27 28 20 32 Q13 28 6 31 Z M20 11 V32" {...ICON} />
      </svg>
    ),
  },
]

/** Home's Friends button (signed in): friend requests as a number; a party invite pops up by it. */
function FriendsChip({ onOpen }: { onOpen: () => void }) {
  const me = useMe()
  const f = useFriends()
  if (!me?.account?.username) return null
  const n = waitingCount(f)
  return (
      <button className="friends-chip" onClick={onOpen} aria-label={n ? `Friends, ${n} waiting` : 'Friends'}>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 20c.8-3.8 3.4-6 6.5-6s5.7 2.2 6.5 6" />
          <circle cx="17" cy="9" r="2.8" />
          <path d="M17 14c2.4 0 4.1 1.7 4.6 4.5" />
        </svg>
        <span>Friends</span>
        {n > 0 && <i className="friend-unread">{n}</i>}
      </button>
  )
}

function InviteToast({ onJoin }: { onJoin: () => void }) {
  const me = useMe()
  const f = useFriends()
  if (!me?.account?.username) return null
  return (
    <>
      {f.invite && (
        <div className="invite-toast" role="alert">
          <span>
            <b>{f.invite.from}</b> invited you to their party.
          </span>
          <div className="account-row">
            <button className="friends-yes" onClick={onJoin}>
              Open Play
            </button>
            <button className="account-out" onClick={dismissInvite}>
              Not now
            </button>
          </div>
        </div>
      )}
    </>
  )
}
