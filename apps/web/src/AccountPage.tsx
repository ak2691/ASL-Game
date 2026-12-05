// Sign in (Google), then "Make your wizard" (a name) the first time, then your profile.
// Mockups 1 and 2 in plans/mockups/accounts.html.
import { useState } from 'react'
import { PageTop } from './HomeCorner'
import { ProfileView } from './ProfilePage'
import { deleteAccount, devSignIn, saveProfile, signOut, useMe } from './account'
import { Avatar, SIGNS, signOf } from './Avatar'

const NAME_RE = /^[A-Za-z0-9_]{3,16}$/

export function AccountPage({ onHome }: { onHome: () => void }) {
  const me = useMe()
  // Back from the provider: ?signin=failed (say so once), or ?signin=delete (signed in again to delete).
  const [back] = useState(() => {
    const v = new URLSearchParams(location.search).get('signin')
    if (v !== null) history.replaceState(null, '', location.pathname)
    return v
  })
  const failed = back !== null && back !== 'delete'
  const account = me?.account
  // Signed in with a name: your profile first (Edit opens the name form); opponents' names open theirs.
  const [editing, setEditing] = useState(back === 'delete')
  const [viewing, setViewing] = useState<string | null>(null)
  const ready = !!account?.username
  const title = !account ? 'Sign in' : !ready ? 'Make your wizard' : viewing ? 'Profile' : editing ? 'Edit wizard' : 'Your profile'
  const crumbColor = !account ? '#6be38a' : !ready || editing ? '#6be38a' : '#ff6a3d'
  const crumb = !account ? 'Sign in' : !ready ? 'Make your wizard' : editing ? 'Edit wizard' : 'Profile'
  void title
  return (
    <main className="page info-page account-page rd-page">
      <PageTop crumb={crumb} color={crumbColor} onBack={editing && ready ? () => setEditing(false) : viewing ? () => setViewing(null) : onHome} onHome={onHome} />
      {!me ? null : !me.on ? (
        <div className="pf-sign"><h2>Accounts are off</h2><p className="pf-note">Everything else works as a guest.</p></div>
      ) : !account ? (
        <SignIn failed={failed} />
      ) : !ready || editing ? (
        <WizardForm key={account.id} first={!ready} onDone={() => (ready ? setEditing(false) : onHome())} deleteOpen={back === 'delete'} onDeleted={onHome} />
      ) : (
        <ProfileView
          name={viewing ?? account.username!}
          onOpen={(n) => setViewing(n.toLowerCase() === account.username!.toLowerCase() ? null : n)}
          actions={
            viewing ? (
              <button className="rd-btn" onClick={() => setViewing(null)}>Your profile</button>
            ) : (
              <button className="rd-btn" onClick={() => setEditing(true)}>Edit wizard</button>
            )
          }
        />
      )}
    </main>
  )
}

/** Sign in (approved mockup): one button, what we keep said plainly. */
function SignIn({ failed }: { failed: boolean }) {
  const me = useMe()!
  const [devName, setDevName] = useState('Tester')
  const [err, setErr] = useState<string | null>(null)
  return (
    <div className="pf-sign">
      <h2>Sign in</h2>
      <p className="pf-note">Keep your name, rating and friends. Signing in only gives us your email; it never shows in the game.</p>
      {failed && <p className="pf-note pf-err">Sign-in didn't finish. Try again.</p>}
      {/* Full page visits: the provider's sign-in page, then back here with a session cookie. */}
      <a className={`gbtn ${me.signIn.google ? '' : 'off'}`} href={me.signIn.google ? '/auth/google' : undefined} aria-disabled={!me.signIn.google}>
        <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z" />
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
        </svg>
        Continue with Google
      </a>
      {!me.signIn.google && <p className="pf-note">Sign-in isn't set up on this server yet.</p>}
      <span className="pf-note">You can still play Casual and the Tower without an account.</span>
      {me.signIn.dev && (
        <div className="pf-dev">
          <input value={devName} onChange={(e) => setDevName(e.target.value)} aria-label="Test account name" maxLength={16} />
          <button className="rd-btn" onClick={async () => setErr(await devSignIn(devName))}>Dev sign-in</button>
          {err && <p className="pf-note pf-err">{err}</p>}
        </div>
      )}
    </div>
  )
}

/** Name and sign (first time: pick a name). Side: sign out; delete kept apart in red (approved mockup). */
function WizardForm({ first, onDone, deleteOpen, onDeleted }: { first: boolean; onDone: () => void; deleteOpen: boolean; onDeleted: () => void }) {
  const me = useMe()!
  const account = me.account!
  const [name, setName] = useState(account.username ?? me.suggested ?? '')
  const [sign, setSign] = useState(() => signOf(account.username ?? me.suggested ?? 'x', account.portrait)!)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const nameOk = NAME_RE.test(name)
  const changed = name !== account.username || `sign:${sign}` !== account.portrait
  const save = async () => {
    setBusy(true)
    const e = await saveProfile({ ...(name !== account.username ? { username: name } : {}), portrait: `sign:${sign}` })
    setBusy(false)
    setErr(e)
    if (!e) onDone()
  }
  return (
    <div className="pf ed">
      <div className="pf-main">
        <span className="sec">Wizard name</span>
        <input id="wizard-name" className="field" value={name} maxLength={16} autoComplete="off" spellCheck={false} aria-label="Wizard name" onChange={(e) => (setName(e.target.value), setErr(null))} />
        <p className="pf-note">3 to 16 letters, numbers or _. You can change it every 30 days.</p>
        <span className="sec">Your sign</span>
        <div className="signs" role="radiogroup" aria-label="Your sign">
          {SIGNS.map((s) => (
            <button key={s} role="radio" aria-checked={s === sign} className={s === sign ? 'on' : ''} onClick={() => setSign(s)} aria-label={`Sign ${s}`}>
              <Avatar name={null} sign={s} />
            </button>
          ))}
        </div>
        {err && <p className="pf-note pf-err">{err}</p>}
        <div className="pf-save">
          <button className="rd-btn main" disabled={!nameOk || busy || (!first && !changed)} onClick={save}>{first ? 'Start' : 'Save'}</button>
        </div>
      </div>
      {!first && (
        <div className="pf-side">
          <div className="box">
            <h3>Account</h3>
            <button className="rd-btn wide" onClick={() => signOut().then(onDeleted)}>Sign out</button>
          </div>
          <DeleteAccount name={account.username} open={deleteOpen} onDone={onDeleted} />
        </div>
      )}
    </div>
  )
}

/** Delete the account: type the wizard name, and (unless signed in within the last few minutes) sign in with
 *  Google again first, which comes back here (?signin=delete). */
function DeleteAccount({ name, open, onDone }: { name: string | null; open: boolean; onDone: () => void }) {
  const [shown, setShown] = useState(open)
  const [typed, setTyped] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [reauth, setReauth] = useState(false)
  const [busy, setBusy] = useState(false)
  const want = name ?? 'delete'
  const go = async () => {
    setBusy(true)
    const r = await deleteAccount(typed)
    setBusy(false)
    if (r === null) onDone()
    else if (r === 'reauth') setReauth(true)
    else setErr(r)
  }
  return (
    <div className="box danger">
      <h3>Delete account</h3>
      <p className="pf-note">Removes your name, rating, matches and friends for good.</p>
      {!shown ? (
        <button className="rd-btn wide red" onClick={() => setShown(true)}>Delete</button>
      ) : reauth ? (
        <>
          <p className="pf-note">To keep your account safe, sign in with Google again, then delete.</p>
          <button className="rd-btn wide red" onClick={() => location.assign('/auth/google?then=delete')}>Sign in again</button>
        </>
      ) : (
        <>
          <label className="pf-note" htmlFor="delete-confirm">Type {name ? 'your wizard name' : 'delete'} to confirm</label>
          <input id="delete-confirm" className="field small" value={typed} placeholder={want} autoComplete="off" spellCheck={false} onChange={(e) => (setTyped(e.target.value), setErr(null))} />
          {err && <p className="pf-note pf-err">{err}</p>}
          <div className="pf-row">
            <button className="rd-btn red" disabled={busy || typed.trim().toLowerCase() !== want.toLowerCase()} onClick={go}>Delete forever</button>
            <button className="rd-btn" onClick={() => (setShown(false), setTyped(''), setReauth(false), setErr(null))}>Cancel</button>
          </div>
        </>
      )}
    </div>
  )
}

/** Home's top-left corner: Sign in, or your name (opens your profile). Nothing when accounts are off. */
export function AccountChip({ onOpen }: { onOpen: () => void }) {
  const me = useMe()
  if (!me?.on) return null
  const a = me.account
  return (
    <button className="account-chip" onClick={onOpen} aria-label={a?.username ? `Your account: ${a.username}` : 'Sign in'}>
      {/* Your letter picture once you have a name (same as Play and Friends); the person icon before. */}
      {a?.username ? <Avatar name={a.username} /> : <svg className="chip-person" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c1-4.5 4.2-7 8-7s7 2.5 8 7" />
      </svg>}
      <span>{a?.username ?? (a ? 'Make your wizard' : 'Sign in')}</span>
    </button>
  )
}
