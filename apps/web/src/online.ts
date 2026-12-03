// Online play: one WebSocket to the game server. The server runs the fight; this mirrors its
// state for the page, relays your casting steps, and builds the opponent's cast from theirs.
import { MAX_HP, POWER_DECAY_MS, POWER_FLOOR, POWER_STEP, LOB_PULL_MS, type CombatView, type Fid } from './combat'
import { spellOf, type Arena, type OppCast, type Pt01 } from './battle'
import { COUNTDOWNS, type ClientMsg, type DuoRoom, type OppEvent, type PartyInfo, type QueueInfo, type SeatInfo, type ServerMsg, type StateFields } from './protocol'
import type { BotInfo } from './duo'
import type { TeamSnapshot } from './team'
import { chargeInfo, spellName } from './spells'
import { loadMe } from './account'

export type OnlinePhase = 'connecting' | 'reconnecting' | 'menu' | 'lobby' | 'countdown' | 'fighting' | 'over' | 'offline'

export interface LobbyInfo {
  phase: OnlinePhase
  code: string | null
  seats: SeatInfo[] // everyone in the room (team, ready, HP, connected)
  you: number // your seat
  host: number // the seat that sets HP
  countdownEnds: number | null // performance.now() time
  paused: boolean // fight paused: a whole team is reconnecting
  awayUntil: number | null // performance.now() time a disconnected player's seat is held until
  note: string | null // errors, "a player left"
  forfeit: { votes: number; needed: number; mine: boolean } | null // your team's forfeit vote, if one is going
  duo: DuoRoom | null // a Duo Tower room (you two against a pair of bots)
  quick: boolean // this room was made by quick match
  ranked: boolean // ...for Ranked (rated, no rematch)
  rated: { before: number; after: number; games: number; won: boolean } | null // your rating change from the last Ranked match
  name: string | null // what others see you as (your wizard name, or "Guest48213")
  guest: boolean
  queue: Queue // quick match: off, searching, or a match found
  party: PartyInfo | null // your party (2 players), or none
  chat: ChatLine[] // recent quick chat lines in your room, oldest first (the last few)
}
/** A quick chat line someone in your room sent. at = performance.now() when it came. */
export interface ChatLine {
  n: number
  from: Fid | null
  name: string
  line: number
  you: boolean
  at: number
}
/** Quick match on this side: times are performance.now(). */
export type Queue =
  | { state: 'off'; note?: string }
  | { state: 'searching'; since: number; mode: 'casual' | 'ranked'; size: '1v1' | '2v2' }
  | { state: 'found'; endsAt: number; others: Extract<QueueInfo, { state: 'found' }>['others']; you: boolean }

function localQueue(q: QueueInfo): Queue {
  if (q.state === 'searching') return { state: 'searching', since: performance.now(), mode: q.mode, size: q.size }
  if (q.state === 'found') return { state: 'found', endsAt: performance.now() + q.ms, others: q.others, you: q.you }
  return q
}

const EMPTY_VIEW: CombatView = {
  fighters: [
    { id: 'player', team: 'player', maxHp: MAX_HP },
    { id: 'enemy', team: 'enemy', maxHp: MAX_HP },
  ],
  aim: { player: null, enemy: null },
  hp: { player: MAX_HP, enemy: MAX_HP },
  maxHp: { player: MAX_HP, enemy: MAX_HP },
  silenced: { player: 0, enemy: 0 },
  static: { player: null, enemy: null },
  chill: { player: 0, enemy: 0 },
  chillMs: { player: 0, enemy: 0 },
  burning: { player: false, enemy: false },
  regen: { player: false, enemy: false },
  knocked: { player: 0, enemy: 0 },
  charge: { player: null, enemy: null },
  mix: { player: [], enemy: [] },
  shield: { player: 0, enemy: 0 },
  aegisStored: { player: 0, enemy: 0 },
  aegisMs: { player: 0, enemy: 0 },
  mirror: { player: 0, enemy: 0 },
  doom: { player: 0, enemy: 0 },
  shroud: { player: 0, enemy: 0 },
  guard: { player: 0, enemy: 0 },
  exposed: { player: 0, enemy: 0 },
  soaked: { player: 0, enemy: 0 },
  grounded: { player: 0, enemy: 0 },
  blessed: { player: 0, enemy: 0 },
  fog: { player: 0, enemy: 0 },
  fogShots: { player: 0, enemy: 0 },
  noHeal: { player: 0, enemy: 0 },
  power: { player: {}, enemy: {} },
  glacier: { player: 0, enemy: 0 },
  storm: { player: false, enemy: false },
  ready: { player: null, enemy: null },
  fizzled: { player: 0, enemy: 0 },
  staggered: { player: 0, enemy: 0 },
  locked: { player: 0, enemy: 0 },
  recover: { player: 0, enemy: 0 },
  notes: [],
  dealt: { player: 0, enemy: 0 },
  floats: [],
  bolts: [],
  over: null,
}

const wsUrl = () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`
const RETRY_MS = 1500
const RETRY_FOR_MS = 20000 // the server holds your seat 15 s; keep trying a little longer

/** Who you are to the server. Per tab, kept across refreshes, so a refresh rejoins your room. */
function sessionToken() {
  try {
    let t = sessionStorage.getItem('spells-token')
    if (!t) sessionStorage.setItem('spells-token', (t = crypto.randomUUID()))
    return t
  } catch {
    return crypto.randomUUID()
  }
}
/** Duo Tower floors you've cleared (this browser). The room unlocks one past the best of its players. */
export function duoProgress() {
  try {
    return Math.max(0, Number(localStorage.getItem('duo-progress')) || 0)
  } catch {
    return 0
  }
}
function saveDuoProgress(floor: number) {
  try {
    if (floor > duoProgress()) localStorage.setItem('duo-progress', String(floor))
  } catch {
    /* ignore */
  }
}

/** Remember that this tab is in an online room, so a refresh reopens online mode. */
export function setOnlineFlag(on: boolean, page: 'online' | 'duo' = 'online') {
  try {
    if (on) sessionStorage.setItem('spells-online', page)
    else sessionStorage.removeItem('spells-online')
  } catch {
    /* ignore */
  }
}
/** The page this tab's online room belongs to (Duel or the Tower's Duo), or null. */
export function getOnlineFlag(): 'online' | 'duo' | null {
  try {
    const v = sessionStorage.getItem('spells-online')
    return v === 'duo' ? 'duo' : v ? 'online' : null
  } catch {
    return null
  }
}

export class OnlineArena implements Arena {
  private ws!: WebSocket
  private token = sessionToken()
  private closed = false
  private droppedAt: number | null = null
  private view: CombatView = EMPTY_VIEW // the countdowns in it are filled in from `ends` when read
  private ends: Partial<Record<(typeof COUNTDOWNS)[number], Record<Fid, number>>> = {} // performance.now() end times (0 = none)
  private powerEnds: Record<Fid, Record<string, number>> | null = null // performance.now() time each weakened element is back to full
  private frozenAt: number | null = null // paused: countdowns hold at this time
  private conn: Record<Fid, 'away' | 'left'> = {}
  private myPullAt: number | null = null // your Lob's pull, as confirmed by the server (performance.now())
  private names: Record<Fid, string> = {} // players' names by fighter id (online)
  private casts: Record<Fid, OppCast | null> = {} // everyone else's spell in progress, by their id as you see them
  private bots: Record<Fid, BotInfo> = {} // Duo Tower: the pair, as the server runs them
  private botPts = new Map<string, Pt01[]>() // each bot cast's drawing (the server sends just its shape and progress)
  private sentAim: Fid | null | undefined = undefined
  private outbox: Pt01[] = [] // your stroke points, sent in batches
  private outAspect = 16 / 9 // your visible view's width / height
  info: LobbyInfo = {
    phase: 'connecting',
    code: null,
    seats: [],
    you: 0,
    host: 0,
    countdownEnds: null,
    paused: false,
    awayUntil: null,
    note: null,
    forfeit: null,
    duo: null,
    quick: false,
    ranked: false,
    rated: null,
    queue: { state: 'off' },
    party: null,
    chat: [],
    name: null,
    guest: true,
  }

  readonly duo: boolean // opened from the Tower's Duo: it makes and joins Duo Tower rooms only
  constructor(duo = false) {
    this.duo = duo
    this.connect()
  }

  private connect() {
    const ws = (this.ws = new WebSocket(wsUrl()))
    ws.onopen = () => {
      this.droppedAt = null
      ws.send(JSON.stringify({ t: 'hello', token: this.token } satisfies ClientMsg))
    }
    ws.onmessage = (e) => this.onMessage(JSON.parse(e.data) as ServerMsg)
    ws.onclose = () => {
      if (this.closed || ws !== this.ws) return
      // Lost the connection: keep retrying with the same token; the server holds our seat.
      this.droppedAt ??= performance.now()
      if (performance.now() - this.droppedAt > RETRY_FOR_MS) {
        this.info = { ...this.info, phase: 'offline', note: 'Disconnected from the server.' }
        return
      }
      this.info = { ...this.info, phase: 'reconnecting' }
      setTimeout(() => !this.closed && this.connect(), RETRY_MS)
    }
  }

  close() {
    this.closed = true
    this.ws.close()
  }

  private send(msg: ClientMsg) {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg))
  }

  // Lobby actions
  create() {
    this.info = { ...this.info, note: null }
    this.send({ t: 'create', progress: duoProgress(), duo: this.duo })
  }
  join(code: string) {
    this.info = { ...this.info, note: null }
    this.send({ t: 'join', code, progress: duoProgress(), duo: this.duo })
  }
  ready() {
    this.send({ t: 'ready' })
  }
  unready() {
    this.send({ t: 'unready' })
  }
  forfeit() {
    this.send({ t: 'forfeit' })
  }
  switchTeam() {
    this.send({ t: 'team' })
  }
  // Quick match
  findMatch(mode: 'casual' | 'ranked' = 'casual', size: '1v1' | '2v2' = '1v1') {
    this.info = { ...this.info, note: null }
    this.send({ t: 'queue', mode, size })
  }
  // Parties (2 players; the leader queues 2v2 for both)
  makeParty() {
    this.info = { ...this.info, note: null }
    this.send({ t: 'party', op: 'create' })
  }
  joinParty(code: string) {
    this.info = { ...this.info, note: null }
    this.send({ t: 'party', op: 'join', code })
  }
  leaveParty() {
    this.send({ t: 'party', op: 'leave' })
  }
  /** Quick chat: a QUICK_CHAT line to everyone in your room. */
  say(line: number) {
    this.send({ t: 'chat', line })
  }
  private chatN = 0
  cancelMatch() {
    this.send({ t: 'unqueue' })
  }
  acceptMatch() {
    this.send({ t: 'accept' })
  }
  declineMatch() {
    this.send({ t: 'decline' })
  }
  /** Host: the Duo Tower floor to fight. */
  setFloor(floor: number) {
    this.send({ t: 'floor', floor })
  }
  /** Host: a player's max HP for the next match. */
  setHp(seat: number, hp: number) {
    this.send({ t: 'hp', seat, hp })
  }
  leave() {
    this.send({ t: 'leave' })
    setOnlineFlag(false)
    this.casts = {}
    this.resetView()
    this.info = { ...this.info, phase: 'menu', code: null, seats: [], paused: false, awayUntil: null, note: null }
  }

  private onMessage(m: ServerMsg) {
    switch (m.t) {
      case 'welcome':
        this.info = { ...this.info, name: m.name, guest: m.guest }
        // Not resumed = fresh start (or our seat expired): show the menu.
        if (!m.resumed) this.info = { ...this.info, phase: 'menu', code: null, seats: [] }
        return
      case 'lobby': {
        setOnlineFlag(true, this.duo ? 'duo' : 'online')
        const was = this.info.phase
        // Mid-fight lobby updates (someone reconnecting) don't end the fight; the result arrives in 'state'.
        // After a fight, keep showing the result until someone readies up.
        // During the setup countdown, updates only say who's Ready: the countdown keeps going.
        const counting = !!m.counting && was === 'countdown'
        const phase = counting ? 'countdown' : was === 'fighting' ? 'fighting' : was === 'over' && !m.seats.some((s) => s.ready) ? 'over' : 'lobby'
        this.info = { ...this.info, chat: m.code === this.info.code ? this.info.chat : [], phase, code: m.code, seats: m.seats, you: m.you, host: m.host, countdownEnds: counting ? this.info.countdownEnds : null, duo: m.duo ?? null, quick: !!m.quick, ranked: !!m.ranked }
        if (!m.seats.some((s) => !s.here)) this.info.awayUntil = null
        return
      }
      case 'countdown':
        this.info = { ...this.info, rated: null }
        this.resetView()
        this.casts = {}
        this.sentAim = undefined
        this.info = { ...this.info, phase: 'countdown', countdownEnds: performance.now() + m.ms, note: null, forfeit: null }
        return
      case 'start':
        this.info = { ...this.info, phase: 'fighting', countdownEnds: null }
        return
      case 'state':
        this.onState(m.at, m.d)
        // A Duo Tower floor cleared: this browser remembers it (the room then moves on to the next floor).
        if (m.d.over === 'player' && this.info.duo && this.info.phase === 'fighting') saveDuoProgress(this.info.duo.floor)
        if (m.d.over) this.info = { ...this.info, phase: 'over' }
        return
      case 'pulled':
        this.myPullAt = performance.now()
        return
      case 'opp':
        return this.onOpp(m.from, m.ev)
      case 'away':
        this.info = { ...this.info, awayUntil: performance.now() + m.ms, note: null }
        return
      case 'back':
        this.info = { ...this.info, awayUntil: null, note: null }
        return
      case 'left':
        this.info = { ...this.info, awayUntil: null, note: m.forfeited ? 'A player left the match.' : 'A player left the room.' }
        return
      case 'forfeitVote':
        this.info = { ...this.info, forfeit: m.needed ? { votes: m.votes, needed: m.needed, mine: m.mine } : null }
        return
      case 'error':
        this.info = { ...this.info, note: m.msg }
        return
      case 'rated':
        this.info = { ...this.info, rated: { before: m.before, after: m.after, games: m.games, won: m.won } }
        void loadMe() // the Play menu and profile show the new standing
        return
      case 'queue': {
        // Keep the searching clock running when the server only repeats it (so the timer doesn't restart).
        const was = this.info.queue
        const queue = m.queue.state === 'searching' && was.state === 'searching' && was.mode === m.queue.mode && was.size === m.queue.size ? was : localQueue(m.queue)
        this.info = { ...this.info, queue }
        return
      }
      case 'party':
        this.info = { ...this.info, party: m.party }
        return
      case 'chat': {
        const line: ChatLine = { n: ++this.chatN, from: m.from, name: m.name, line: m.line, you: m.you, at: performance.now() }
        this.info = { ...this.info, chat: [...this.info.chat, line].slice(-4) }
        return
      }
    }
  }

  private resetView() {
    this.view = EMPTY_VIEW
    this.ends = {}
    this.powerEnds = null
    this.frozenAt = null
    this.conn = {}
    this.bots = {}
    this.names = {}
  }

  /** The server sends only what changed. Countdowns come as end times on its clock (`at` = its now);
   *  they become end times on ours, so they run down here between updates and hold while paused. */
  private onState(at: number, d: Partial<StateFields>) {
    const now = performance.now()
    if (d.paused !== undefined) {
      if (d.paused && this.frozenAt === null) this.frozenAt = now
      else if (!d.paused && this.frozenAt !== null) {
        const held = now - this.frozenAt
        for (const r of [...Object.values(this.ends), ...Object.values(this.powerEnds ?? {})]) for (const id in r) if (r[id]) r[id] += held
        this.frozenAt = null
      }
      this.info = { ...this.info, paused: d.paused }
    }
    const base = this.frozenAt ?? now
    const { conn, bots, power, names, ...rest } = d
    delete rest.paused
    if (power) this.powerEnds = Object.fromEntries(Object.entries(power).map(([id, r]) => [id, Object.fromEntries(Object.entries(r).map(([el, end]) => [el, base + (end - at)]))]))
    for (const k of COUNTDOWNS) {
      const r = rest[k]
      if (!r) continue
      this.ends[k] = Object.fromEntries(Object.entries(r).map(([id, end]) => [id, end > 0 ? base + (end - at) : 0]))
      delete rest[k]
    }
    this.view = { ...this.view, ...rest }
    if (conn) this.conn = conn
    if (bots) this.bots = bots
    if (names) this.names = names
  }

  /** The fight now, with each countdown's ms left worked out from its end time. */
  private viewNow(): CombatView {
    const t = this.frozenAt ?? performance.now()
    const out: CombatView = { ...this.view }
    for (const [k, r] of Object.entries(this.ends)) out[k as (typeof COUNTDOWNS)[number]] = Object.fromEntries(Object.entries(r).map(([id, end]) => [id, end ? Math.max(0, Math.round(end - t)) : 0]))
    // Weakened elements' power now, in % (as Combat.view gives it): it climbs back over time.
    if (this.powerEnds) {
      // Grounded: recovery is stopped until it ends, so the power holds still until then.
      const pct = (end: number, id: Fid) => Math.floor(Math.max(POWER_FLOOR, 1 - (POWER_STEP * Math.max(0, end - Math.max(t, this.ends.grounded?.[id] ?? 0))) / POWER_DECAY_MS) * 100)
      out.power = Object.fromEntries(Object.entries(this.powerEnds).map(([id, r]) => [id, Object.fromEntries(Object.entries(r).map(([el, end]) => [el, pct(end, id)] as const).filter(([, p]) => p < 100))]))
    }
    return out
  }

  private onOpp(from: Fid, ev: OppEvent) {
    const colorOf = (el: string | null) => (el ? chargeInfo(el).color : '#cccccc')
    const base = (el: string | null): OppCast => ({ el: el ?? '?', name: null, color: colorOf(el), phase: 'charge', points: [], view: { aspect: 16 / 9, fit: 'cover' }, progress: null })
    const cur = this.casts[from] ?? null
    const set = (c: OppCast | null) => (this.casts[from] = c)
    switch (ev.kind) {
      case 'charge':
        set(ev.el ? { ...(cur ?? base(ev.el)), el: ev.el, color: colorOf(ev.el) } : cur?.points.length ? cur : null)
        return
      case 'stroke': {
        const o = cur ?? base(null)
        // Fractions of what they saw in their window; shown filling this panel the same way.
        const pts = ev.pts.map(([x, y]) => ({ x, y }))
        set({ ...o, phase: 'draw', name: null, points: [...o.points, ...pts].slice(-600), view: { aspect: ev.a, fit: 'cover' } })
        return
      }
      case 'readied':
        set({ ...(cur ?? base(ev.el)), el: ev.el, color: colorOf(ev.el), phase: 'ready', name: spellName(ev.el, ev.shape), shape: ev.shape })
        return
      case 'cleared':
        set(cur && cur.el !== '?' ? { ...cur, phase: 'charge', points: [], name: null } : null)
        return
      case 'cast':
        set(null)
        return
      case 'pull':
        if (cur) set({ ...cur, pullAt: performance.now() })
        return
    }
  }

  // What you did → the server, which decides what it means (and tells the opponent)
  sign(el: string) {
    this.send({ t: 'sign', el })
  }
  stroke(points: Pt01[], aspect: number) {
    this.outbox.push(...points)
    this.outAspect = aspect
  }
  drew(shape: string | null) {
    this.flush()
    this.send({ t: 'drew', shape })
  }
  cleared() {
    this.outbox = []
    this.send({ t: 'cleared' })
  }
  pull() {
    this.send({ t: 'pull' })
  }
  /** The hold isn't sent: the server times a Lob itself (from its 'pulled' reply). */
  push() {
    this.myPullAt = null
    this.send({ t: 'push' })
  }
  /** When your Lob's hold ring starts: once the server confirmed the pull (null = not pulling). */
  pullStart(): number | null {
    return this.myPullAt
  }
  /** Team fights: who your next throw goes to (sent only when it changes). */
  aim(target: Fid | null) {
    if (target === this.sentAim) return
    this.sentAim = target
    this.send({ t: 'aim', target })
  }
  parry() {
    this.send({ t: 'parry' })
  }
  uncharge() {
    this.send({ t: 'uncharge' })
  }

  private flush() {
    if (!this.outbox.length) return
    this.send({ t: 'stroke', a: Math.round(this.outAspect * 1000) / 1000, pts: this.outbox.map((p) => [Math.round(p.x * 1e4) / 1e4, Math.round(p.y * 1e4) / 1e4]) }) // 4 places: the server reads the drawing from these
    this.outbox = []
  }

  update(): TeamSnapshot {
    if (this.info.phase === 'fighting') this.flush() // ~20 batches a second (the page calls this every 50 ms)
    // The server's state wins: a readied spell that faded, or a charge that's gone (silenced, faded).
    for (const [id, o] of Object.entries(this.casts)) {
      if (o?.phase === 'ready' && !this.view.ready[id]) this.casts[id] = null
      else if (o?.phase === 'charge' && !this.view.charge[id]) this.casts[id] = null
    }
    if (!this.view.ready.player) this.myPullAt = null // the spell went (thrown, faded, knocked off): no hold
    // A Lob's pull back: how far along (their pull was timed from when the server relayed it).
    const now = performance.now()
    const live = Object.fromEntries(Object.entries(this.casts).map(([id, c]) => [id, c?.pullAt !== undefined ? { ...c, pull: Math.min(1, (now - c.pullAt) / LOB_PULL_MS) } : c]))
    const casts = { ...live, ...this.botCasts() }
    return { ...this.viewNow(), casts, enemyCast: casts.enemy ?? null, conn: this.conn, bots: this.bots, names: this.names, running: this.info.phase === 'fighting' }
  }

  /** The bots' spells in progress, drawn here from what the server says (shape and how far along). */
  private botCasts(): Record<Fid, OppCast | null> {
    const out: Record<Fid, OppCast | null> = {}
    for (const [id, b] of Object.entries(this.bots)) {
      const c = b.cast
      if (!c) {
        out[id] = null
        continue
      }
      const key = `${id}:${c.id}:${c.el}:${c.shape}`
      let pts = this.botPts.get(key)
      if (!pts) {
        if (this.botPts.size > 40) this.botPts.clear()
        this.botPts.set(key, (pts = spellOf(c.el, c.shape, 1).points))
      }
      out[id] = {
        el: c.el,
        name: c.name,
        color: chargeInfo(c.el).color,
        phase: c.phase,
        points: c.phase === 'charge' ? [] : pts.slice(0, Math.max(0, Math.ceil(c.drawn * pts.length))),
        view: { aspect: 1, fit: 'contain' },
        progress: c.progress,
        pull: c.pull,
      }
    }
    return out
  }
}
