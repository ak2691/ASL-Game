// Friends (plans/accounts.md "Friends and chat"): find wizards by name, requests, the list with who's online,
// party invites, and remove or block. No text chat (Nov 28: only quick chat, in matches). Live over the
// app's friends socket (friends.ts).
import { useEffect, useState } from 'react'
import { PageTop } from './HomeCorner'
import { Avatar } from './Avatar'
import { SUGGEST, searchWizards, useMe, type Found } from './account'
import { ProfileView } from './ProfilePage'
import { RankBadge } from './PlayMenu'
import { clearNote, friendsSend, useFriends } from './friends'
import type { FriendInfo, Presence } from './protocol'

const PRESENCE: Record<Presence, string> = { online: 'Online', queue: 'Finding a match', match: 'In a match', offline: 'Offline' }
const ORDER: Record<Presence, number> = { online: 0, queue: 1, match: 2, offline: 3 }

export function FriendsPage({ onHome, onPlay }: { onHome: () => void; onPlay: () => void }) {
  const me = useMe()
  const f = useFriends()
  const [viewing, setViewing] = useState<string | null>(null) // a profile opened from the list or search
  const signedIn = !!me?.account?.username
  const friends = f.list.filter((x) => x.kind === 'friend').sort((a, b) => ORDER[a.presence] - ORDER[b.presence] || a.name.localeCompare(b.name))
  const incoming = f.list.filter((x) => x.kind === 'incoming')
  const outgoing = f.list.filter((x) => x.kind === 'outgoing')
  const blocked = f.list.filter((x) => x.kind === 'blocked')
  const invite = (name: string) => {
    friendsSend({ t: 'invite', name })
    onPlay() // your party is on the Play menu
  }

  const online = friends.filter((x) => x.presence !== 'offline').length
  return (
    <main className="page info-page friends-page rd-page">
      <PageTop crumb={viewing ? 'Profile' : 'Friends'} color={viewing ? '#ff6a3d' : '#3d8bff'} onBack={viewing ? () => setViewing(null) : onHome} onHome={onHome} />
      {f.note && (
        <p className={`p2-toast ${f.note.bad ? 'bad' : ''}`} key={f.note.n} onClick={clearNote}>
          {f.note.text}
        </p>
      )}
      {viewing ? (
        <ProfileView name={viewing} onOpen={setViewing} actions={<ProfileActions name={viewing} signedIn={signedIn} onBack={() => setViewing(null)} onInvite={invite} />} />
      ) : (
        <div className="pf fr-page">
          <div className="pf-main">
            <Search onView={setViewing} onAdd={signedIn ? (name) => friendsSend({ t: 'friends', op: 'add', name }) : undefined} known={f.list} />
            {!signedIn ? (
              <p className="pf-note">Sign in to add friends.</p>
            ) : (
              <>
                {incoming.length > 0 && (
                  <>
                    <span className="sec">Requests</span>
                    {incoming.map((x) => (
                      <Row key={x.name} f={x} onOpen={() => setViewing(x.name)}>
                        <button className="rd-btn go" onClick={() => friendsSend({ t: 'friends', op: 'accept', name: x.name })}>Accept</button>
                        <button className="rd-btn" onClick={() => friendsSend({ t: 'friends', op: 'decline', name: x.name })}>Ignore</button>
                      </Row>
                    ))}
                  </>
                )}
                <span className="sec">Online {online} of {friends.length}</span>
                {friends.length === 0 && <p className="pf-note">{f.on ? 'Find a wizard above and add them.' : 'Connecting'}</p>}
                {friends.map((x) => (
                  <Row key={x.name} f={x} onOpen={() => setViewing(x.name)}>
                    {(x.presence === 'online' || x.presence === 'queue') && <button className="rd-btn go" onClick={() => invite(x.name)}>Invite</button>}
                  </Row>
                ))}
              </>
            )}
          </div>
          {signedIn && (outgoing.length > 0 || blocked.length > 0) && (
            <div className="pf-side">
              {outgoing.length > 0 && (
                <div className="box">
                  <h3>Sent</h3>
                  {outgoing.map((x) => (
                    <Row key={x.name} f={x} line="Waiting for them" onOpen={() => setViewing(x.name)}>
                      <button className="rd-btn" onClick={() => friendsSend({ t: 'friends', op: 'remove', name: x.name })}>Cancel</button>
                    </Row>
                  ))}
                </div>
              )}
              {blocked.length > 0 && (
                <div className="box">
                  <h3>Blocked</h3>
                  {blocked.map((x) => (
                    <Row key={x.name} f={x} line="Blocked">
                      <button className="rd-btn" onClick={() => friendsSend({ t: 'friends', op: 'unblock', name: x.name })}>Unblock</button>
                    </Row>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  )
}

/** Above a profile: Back, and what you can do with this wizard (add, invite, remove, block). */
function ProfileActions({ name, signedIn, onBack, onInvite }: { name: string; signedIn: boolean; onBack: () => void; onInvite: (name: string) => void }) {
  const me = useMe()
  const f = useFriends()
  const [more, setMore] = useState(false)
  const mine = me?.account?.username?.toLowerCase() === name.toLowerCase()
  const known = f.list.find((x) => x.name.toLowerCase() === name.toLowerCase())
  const send = (op: 'add' | 'remove' | 'block') => {
    friendsSend({ t: 'friends', op, name })
    if (op !== 'add') onBack()
  }
  return (
    <>
      <div className="pf-row">
        {signedIn && !mine && !known && (
          <button className="rd-btn go" onClick={() => send('add')}>
            Add friend
          </button>
        )}
        {known?.kind === 'friend' && (
          <button className="rd-btn go" disabled={known.presence !== 'online'} onClick={() => onInvite(name)}>
            Invite to party
          </button>
        )}
        {signedIn && !mine && (
          <button className="rd-btn" onClick={() => setMore(!more)} aria-expanded={more}>
            More
          </button>
        )}
      </div>
      {more && (
        <div className="pf-row">
          {known?.kind === 'friend' && (
            <button className="rd-btn" onClick={() => send('remove')}>
              Remove friend
            </button>
          )}
          {known?.kind !== 'blocked' && (
            <button className="rd-btn" onClick={() => send('block')}>
              Block
            </button>
          )}
        </div>
      )}
    </>
  )
}

const DOT: Record<Presence, string> = { online: '#6be38a', queue: '#ffb03d', match: '#e0566b', offline: '#55546a' }
function Row({ f, line, onOpen, children }: { f: FriendInfo; line?: string; onOpen?: () => void; children?: React.ReactNode }) {
  const friend = f.kind === 'friend'
  return (
    <div className={`fr ${friend && f.presence === 'offline' ? 'off' : ''}`} style={{ '--d': friend ? DOT[f.presence] : '#77758a' } as React.CSSProperties}>
      <button className="fr-who" onClick={onOpen} disabled={!onOpen} aria-label={onOpen ? `${f.name}'s profile` : f.name}>
        <Avatar name={f.name} portrait={f.portrait} />
        {friend && <span className="dot" />}
        <span className="n">
          <b>{f.name}</b>
          <small>{line ?? (friend ? PRESENCE[f.presence] : 'Wants to be friends')}</small>
        </span>
      </button>
      {children}
    </div>
  )
}

/** Find a wizard by name: a few suggestions as you type (from 2 letters), the full list (up to 20) on Enter.
 *  Each opens their profile. */
function Search({ onView, onAdd, known = [] }: { onView: (name: string) => void; onAdd?: (name: string) => void; known?: FriendInfo[] }) {
  const me = useMe()
  const [q, setQ] = useState('')
  const [res, setRes] = useState<Found[] | null>(null)
  const [full, setFull] = useState(false) // Enter pressed for this text
  useEffect(() => {
    if (q.trim().length < 2) return setRes(null)
    // Wait for a pause in typing, and drop an answer that's no longer wanted.
    const ctl = new AbortController()
    const t = setTimeout(
      () => {
        searchWizards(q.trim(), full, ctl.signal)
          .then(setRes)
          .catch(() => {})
      },
      full ? 0 : 250,
    )
    return () => {
      clearTimeout(t)
      ctl.abort()
    }
  }, [q, full])
  const mine = me?.account?.username?.toLowerCase()
  const kindOf = (name: string) => known.find((x) => x.name.toLowerCase() === name.toLowerCase())?.kind
  return (
    <div className="fr-search">
      <input value={q} onChange={(e) => (setQ(e.target.value), setFull(false))} onKeyDown={(e) => e.key === 'Enter' && setFull(true)} placeholder="Find a wizard by name" maxLength={16} aria-label="Find a wizard by name" autoComplete="off" spellCheck={false} enterKeyHint="search" />
      {res && (
        <div className="box fr-results">
          {res.length === 0 && <p className="pf-note">No wizards start with that.</p>}
          {res.map((x) => {
            const kind = kindOf(x.name)
            return (
              <div key={x.name} className="fr">
                <button className="fr-who" onClick={() => onView(x.name)} aria-label={`${x.name}'s profile`}>
                  <Avatar name={x.name} portrait={x.portrait} />
                  <span className="n">
                    <b>{x.name}</b>
                    <small>{x.name.toLowerCase() === mine ? 'You' : kind === 'friend' ? 'Friend' : kind === 'outgoing' ? 'Request sent' : kind === 'incoming' ? 'Wants to be friends' : 'View profile'}</small>
                  </span>
                  {x.rating !== null && <RankBadge rating={x.rating} size={26} />}
                </button>
                {onAdd && !kind && x.name.toLowerCase() !== mine && (
                  <button className="rd-btn go" onClick={() => onAdd(x.name)}>Add</button>
                )}
              </div>
            )
          })}
          {!full && res.length >= SUGGEST && <p className="pf-note">Press Enter for more.</p>}
        </div>
      )}
    </div>
  )
}
