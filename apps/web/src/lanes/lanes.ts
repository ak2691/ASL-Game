// Lanes prototype (Star Force style): 3 lanes; move by nudge, flick or hand position; hold a fist, open to throw.
// Standalone page (/lanes.html), not wired into the game. Tests: is dodging fun, does tracking hold, fatigue.
import { getTracker } from '../trackers'

const canvas = document.getElementById('field') as HTMLCanvasElement
const ctx = canvas.getContext('2d')!
const video = document.getElementById('cam') as HTMLVideoElement
const stats = document.getElementById('stats')!
const modeIn = document.getElementById('mode') as HTMLSelectElement
const sensIn = document.getElementById('sens') as HTMLInputElement
const sensVal = document.getElementById('sensVal')!
const dummyOn = document.getElementById('dummyOn') as HTMLInputElement
const startBtn = document.getElementById('start') as HTMLButtonElement

type Kind = 'light' | 'heavy' | 'wide'
const FLIGHT: Record<Kind, number> = { light: 0.3, heavy: 0.7, wide: 0.85 }
const TELL: Record<Kind, number> = { light: 0.25, heavy: 0.6, wide: 0.8 } // wind-up shown before it flies
const CAST_S = 1.2
const HOLD_S = 3

interface Shot { lanes: number[]; kind: Kind; from: 'dummy' | 'me'; t0: number; fly: number; tell: number }

const S = {
  me: 1, dummy: 1, hasHand: false, handU: 0.5,
  casting: -1, // time cast started, -1 = idle
  readied: -1, // time the spell became ready (held), -1 = none
  fist: false, handOpen: 0, // openness: fingertip reach / palm size
  anchor: -1, lastX: -1, lastT: 0, lastStep: 0, lastDir: 0, // nudge / flick state
  shots: [] as Shot[], nextAttack: 2, nextDummyMove: 1.5,
  dodged: 0, hitMe: 0, iHit: 0, iMissed: 0, moves: 0, startedAt: performance.now() / 1000,
  flashMe: 0, flashDummy: 0,
}
const now = () => performance.now() / 1000

// ---- hand → lane. x is mirrored so your right = screen right. Sensitivity 1..10 (higher = less motion) ----
const sens = () => +sensIn.value

// Position: the hand's spot picks the lane (span of camera used shrinks as sensitivity rises).
function byPosition(x: number) {
  const w = 0.9 - sens() * 0.07 // 0.83 .. 0.2 of the frame
  const u = Math.min(1, Math.max(0, (x - 0.5) / w + 0.5))
  S.handU = u
  const pad = 0.04, cur = S.me
  if (u >= cur / 3 - pad && u <= (cur + 1) / 3 + pad) return
  setLane(Math.min(2, Math.floor(u * 3)))
}
// Nudge: like a mouse. Move a set distance from where your hand rested = one lane; the rest point then
// follows you, and slowly follows drift, so you never hold your arm out.
function byNudge(x: number, t: number) {
  const dist = 0.13 - sens() * 0.011 // 0.12 .. 0.02 of the frame width
  if (S.anchor < 0) S.anchor = x
  const d = x - S.anchor
  S.handU = Math.min(1, Math.max(0, 0.5 + d / (dist * 3)))
  if (Math.abs(d) >= dist && t - S.lastStep > 0.12) {
    if (step1(Math.sign(d), t)) S.anchor = x
    else S.anchor += (x - S.anchor) * 0.5 // at the edge: let the rest point catch up
  } else S.anchor += (x - S.anchor) * 0.03 // slow drift recentres
}
// Flick: a fast sideways wrist movement = one lane. The hand coming back is ignored.
function byFlick(x: number, t: number) {
  if (S.lastX >= 0 && t > S.lastT) {
    const v = (x - S.lastX) / (t - S.lastT) // frame widths per second
    const need = 2.6 - sens() * 0.2 // 2.4 .. 0.6
    S.handU = Math.min(1, Math.max(0, 0.5 + v / (need * 2)))
    const dir = Math.sign(v)
    const isReturn = dir === -S.lastDir && t - S.lastStep < 0.45
    if (Math.abs(v) >= need && t - S.lastStep > 0.25 && !isReturn) step1(dir, t)
  }
  S.lastX = x; S.lastT = t
}
function step1(dir: number, t: number) {
  const l = Math.min(2, Math.max(0, S.me + dir))
  if (!setLane(l)) return false
  S.lastStep = t; S.lastDir = dir
  return true
}
function setLane(l: number) {
  if (S.casting >= 0 || l === S.me) return false // lane locks while casting (signing)
  S.me = l; S.moves++
  return true
}

// Openness: fingertips' average reach from the wrist, over palm size (wrist → middle knuckle).
type P = { x: number; y: number }
const dist2 = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y)
function openness(lm: P[]) {
  const palm = dist2(lm[0], lm[9]) || 1
  return [8, 12, 16, 20].reduce((s, i) => s + dist2(lm[i], lm[0]), 0) / 4 / palm
}
function release(t: number) {
  if (S.readied < 0) return
  S.shots.push({ lanes: [S.me], kind: 'heavy', from: 'me', t0: t, fly: FLIGHT.heavy, tell: 0 })
  S.readied = -1
}

async function startCamera() {
  startBtn.remove()
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
  video.srcObject = stream
  await video.play()
  const tracker = await getTracker(1)
  let last = -1
  const loop = async () => {
    if (video.currentTime !== last) {
      last = video.currentTime
      const lm = await tracker.detect(video, performance.now())
      S.hasHand = !!lm
      if (lm) {
        const t = now()
        const x = 1 - (lm[0].x + lm[5].x + lm[17].x) / 3 // base of the palm, mirrored
        const m = modeIn.value
        if (m === 'position') byPosition(x)
        else if (m === 'nudge') byNudge(x, t)
        else byFlick(x, t)
        S.handOpen = openness(lm)
        if (S.handOpen < 1.25) S.fist = true
        else if (S.handOpen > 1.7) { // open hand: throws a held spell
          if (S.fist) release(t)
          S.fist = false
        }
      } else { S.lastX = -1; S.anchor = -1 }
    }
    requestAnimationFrame(loop)
  }
  loop()
}
startBtn.onclick = () => startCamera().catch(e => { stats.textContent = 'Camera failed: ' + e })

addEventListener('keydown', e => {
  if (e.code === 'ArrowLeft') step1(-1, now())
  if (e.code === 'ArrowRight') step1(1, now())
  if (e.code === 'Space') {
    e.preventDefault()
    if (S.readied >= 0) release(now())
    else if (S.casting < 0) S.casting = now()
  }
  if (e.code === 'KeyR') Object.assign(S, { dodged: 0, hitMe: 0, iHit: 0, iMissed: 0, moves: 0, startedAt: now() })
})

// ---- game step ----
function step(t: number) {
  if (S.casting >= 0 && t - S.casting >= CAST_S) { S.casting = -1; S.readied = t } // ready: hold with a fist
  if (S.readied >= 0 && t - S.readied >= HOLD_S) release(t) // held too long: it throws itself
  if (dummyOn.checked && t >= S.nextAttack) {
    const r = Math.random()
    const kind: Kind = r < 0.25 ? 'light' : r < 0.85 ? 'heavy' : 'wide'
    const aim = Math.random() < 0.7 ? S.me : Math.floor(Math.random() * 3) // mostly aims at you
    // wide covers two neighbouring lanes, one of them yours
    const lanes = kind !== 'wide' ? [aim] : aim === 0 ? [0, 1] : aim === 2 ? [1, 2] : Math.random() < 0.5 ? [0, 1] : [1, 2]
    S.shots.push({ lanes, kind, from: 'dummy', t0: t, fly: FLIGHT[kind], tell: TELL[kind] })
    S.nextAttack = t + 1.2 + Math.random() * 1.3
  }
  if (t >= S.nextDummyMove) {
    S.dummy = Math.floor(Math.random() * 3)
    S.nextDummyMove = t + 0.8 + Math.random() * 1.5
  }
  for (const s of [...S.shots]) {
    if (t - s.t0 < s.tell + s.fly) continue
    S.shots.splice(S.shots.indexOf(s), 1)
    if (s.from === 'dummy') {
      if (s.lanes.includes(S.me)) { S.hitMe++; S.flashMe = t } else S.dodged++
    } else {
      if (s.lanes.includes(S.dummy)) { S.iHit++; S.flashDummy = t } else S.iMissed++
    }
  }
}

// ---- drawing: pseudo-3D field, you at the front row, dummy at the back ----
const ROWS = 4
function proj(col: number, row: number) {
  // col 0..3 (edges), row 0 (back) .. ROWS (front)
  const W = canvas.width, H = canvas.height
  const top = H * 0.28, bottom = H * 0.92
  const k = row / ROWS
  const y = top + (bottom - top) * k
  const halfW = W * (0.16 + 0.24 * k)
  return { x: W / 2 + (col / 3 - 0.5) * 2 * halfW, y }
}
function quad(c: number, r0: number, r1: number) {
  const a = proj(c, r0), b = proj(c + 1, r0), d = proj(c + 1, r1), e = proj(c, r1)
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(d.x, d.y); ctx.lineTo(e.x, e.y); ctx.closePath()
}
function center(c: number, r: number) { const a = proj(c, r), b = proj(c + 1, r); return { x: (a.x + b.x) / 2, y: a.y } }

function draw(t: number) {
  const W = (canvas.width = innerWidth * devicePixelRatio), H = (canvas.height = innerHeight * devicePixelRatio)
  ctx.fillStyle = '#0b0d1a'; ctx.fillRect(0, 0, W, H)
  // panels
  for (let c = 0; c < 3; c++) for (let r = 0; r < ROWS; r++) {
    quad(c, r, r + 1)
    const mine = r === ROWS - 1, theirs = r === 0
    ctx.fillStyle = mine ? '#1c3a6e' : theirs ? '#5a1d2e' : '#171a33'
    ctx.fill(); ctx.strokeStyle = '#3a4070'; ctx.lineWidth = 2 * devicePixelRatio; ctx.stroke()
  }
  // telegraphs and projectiles
  for (const s of S.shots) {
    const age = t - s.t0
    if (s.from === 'dummy' && age < s.tell) {
      for (const l of s.lanes) {
        quad(l, 0, ROWS); ctx.fillStyle = `rgba(255,80,80,${0.12 + 0.25 * (age / s.tell)})`; ctx.fill()
      }
      continue
    }
    const k = Math.min(1, (age - s.tell) / s.fly)
    for (const l of s.lanes) {
      const r = s.from === 'dummy' ? 0.5 + k * (ROWS - 1) : ROWS - 0.5 - k * (ROWS - 1)
      const p = center(l, r)
      const size = (s.kind === 'light' ? 10 : 18) * devicePixelRatio * (0.6 + 0.6 * (r / ROWS))
      ctx.beginPath(); ctx.arc(p.x, p.y, size, 0, Math.PI * 2)
      ctx.fillStyle = s.from === 'me' ? '#7fd4ff' : s.kind === 'light' ? '#ffd166' : s.kind === 'wide' ? '#c77dff' : '#ff5c5c'
      ctx.fill()
    }
  }
  // fighters
  const dp = center(S.dummy, 0.5), mp = center(S.me, ROWS - 0.5)
  ctx.fillStyle = t - S.flashDummy < 0.2 ? '#fff' : '#d0566f'
  ctx.beginPath(); ctx.arc(dp.x, dp.y, 22 * devicePixelRatio, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = t - S.flashMe < 0.2 ? '#fff' : S.casting >= 0 ? '#e2b714' : '#5aa9ff'
  ctx.beginPath(); ctx.arc(mp.x, mp.y, 34 * devicePixelRatio, 0, Math.PI * 2); ctx.fill()
  if (S.casting >= 0) {
    ctx.strokeStyle = '#e2b714'; ctx.lineWidth = 5 * devicePixelRatio
    ctx.beginPath(); ctx.arc(mp.x, mp.y, 44 * devicePixelRatio, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(1, (t - S.casting) / CAST_S)); ctx.stroke()
  }
  if (S.readied >= 0) { // held spell above you; the ring runs down to the auto-throw
    const left = 1 - (t - S.readied) / HOLD_S
    ctx.fillStyle = '#7fd4ff'
    ctx.beginPath(); ctx.arc(mp.x, mp.y - 60 * devicePixelRatio, 16 * devicePixelRatio, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#7fd4ff'; ctx.lineWidth = 4 * devicePixelRatio
    ctx.beginPath(); ctx.arc(mp.x, mp.y - 60 * devicePixelRatio, 24 * devicePixelRatio, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * left); ctx.stroke()
  }
  // hand position bar
  const bw = W * 0.4, bx = (W - bw) / 2, by = H * 0.965
  ctx.fillStyle = '#222642'; ctx.fillRect(bx, by, bw, 8 * devicePixelRatio)
  ctx.fillStyle = '#3a4070'; for (const f of [1 / 3, 2 / 3]) ctx.fillRect(bx + bw * f - 1, by, 2, 8 * devicePixelRatio)
  if (S.hasHand) { ctx.fillStyle = '#e2b714'; ctx.fillRect(bx + bw * S.handU - 4, by - 4, 8, 16 * devicePixelRatio) }
}

function frame() {
  const t = now()
  step(t); draw(t)
  sensVal.textContent = sensIn.value
  const mins = (t - S.startedAt) / 60
  const hand = !S.hasHand ? 'No hand seen' : S.fist ? 'Fist' : S.handOpen > 1.7 ? 'Open hand' : 'Hand'
  stats.innerHTML = `Time ${mins.toFixed(1)} min<br>Dodged ${S.dodged}  Hit ${S.hitMe}<br>Your hits ${S.iHit}  Misses ${S.iMissed}<br>Lane changes ${S.moves}<br>${hand}`
  requestAnimationFrame(frame)
}
frame()
