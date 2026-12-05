import { useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Hand } from './recognition'
import { SpellPage, type Mode } from './SpellPage'
import { getOnlineFlag } from './online'
import { Spellbook } from './Spellbook'
import { PrivacyPage } from './PrivacyPage'
import { browserProblem } from './camera'
import { SettingsPage } from './SettingsPage'
import { GEAR, Icon } from './HomeCorner'
import { Avatar } from './Avatar'
import { BackdropDots } from './HomeBackdrop'
import { rankOf } from './ranks'
import { shapePoints } from './battle'
import { SIGNATURE } from './spells'
import { HomeBackdrop } from './HomeBackdrop'
import { AccountPage } from './AccountPage'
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
  const me = useMe()
  const name = me?.account?.username
  const rating = me?.ranked?.rating
  // The real bot strokes from the game behind each sign (same wobble), fresh each visit.
  const strokes = useMemo(() => Object.fromEntries(BANDS.map((b) => [b.page, shapePoints(SIGNATURE[b.el]).map((q, i) => (i ? 'L' : 'M') + (q.x * 40).toFixed(1) + ' ' + (q.y * 40).toFixed(1)).join(' ')])), [])
  return (
    <main className="home home2">
      <header className="h2-top">
        {/* Clickable like on every other page; already home, so it does nothing. */}
        <button className="rd-home h2-home" onClick={() => {}} aria-label="Home">
          <img className="h2-logo" src="/logo-mark.svg" alt="" />
          <h1>ABRACADUEL</h1>
        </button>
        <div className="h2-right">
          <FriendsChip onOpen={() => slideTo('friends')} />
          <button className="h2-icon" onClick={() => slideTo('settings')} aria-label="Settings" title="Settings">
            <Icon d={GEAR} />
          </button>
          {me?.on && (
            <button className="h2-acct" onClick={() => slideTo('account')}>
              {name && <Avatar name={name} portrait={me.account?.portrait} />}
              <span>
                <b>{name ?? (me.account ? 'Make your wizard' : 'Sign in')}</b>
                {name && <small>{rating != null ? rankOf(rating).label : 'Unranked'}</small>}
              </span>
            </button>
          )}
        </div>
      </header>
      <InviteToast onJoin={() => slideTo('online')} />
      <BackdropDots />
      <nav className="h2-bands" aria-label="Game modes">
        {BANDS.map((b) => (
          <button key={b.page} className={`band band-${b.cls}`} style={{ '--sign': `url(/asl/${b.el}.svg)` } as React.CSSProperties} onClick={() => slideTo(b.page)}>
            <span className="glyph" aria-hidden="true">
              <svg viewBox="0 0 40 40"><path d={strokes[b.page]} /></svg>
              <span className="knock"><i /></span>
            </span>
            <span className="txt">
              <b>{b.name}</b>
              <small>{b.line}</small>
            </span>
          </button>
        ))}
      </nav>
      {browserProblem() && <p className="home-browser">{browserProblem()}</p>}
      <footer className="h2-bot">
        <span className="h2-hi">{name ? `Welcome, ${name}.` : 'Welcome, wizard.'}</span>
        <span className="h2-priv">
          Your video stays on your device: it's never saved or shown to anyone.{' '}
          <a href="#privacy" onClick={(e) => (e.preventDefault(), slideTo('privacy'))}>Privacy</a>
        </span>
      </footer>
    </main>
  )
}

/** The home bands, in order (approved mockup-bands3). Each mode's glyph is a hand sign. */
const BANDS: { page: Page; cls: string; el: string; name: string; line: string }[] = [
  { page: 'online', cls: 'play', el: 'F', name: 'PLAY', line: 'Casual, Ranked or a custom game' },
  { page: 'practice', cls: 'tower', el: 'E', name: 'BOTS', line: 'Duel a wizard at your level' },
  { page: 'dummy', cls: 'dummy', el: 'W', name: 'TRAINING DUMMY', line: 'Practice your spells, no pressure' },
  { page: 'tutorial', cls: 'tut', el: 'L', name: 'TUTORIAL', line: 'Learn to cast' },
  { page: 'guide', cls: 'book', el: 'I', name: 'SPELLBOOK', line: 'Every spell and how to cast it' },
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
