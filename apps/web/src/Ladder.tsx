import { Children, memo, useEffect, useId, useRef, type ReactElement, type ReactNode } from 'react'
import { LADDER, type Bark, type Difficulty } from './battle'
import { brawlerPortrait, GLOW, GLOW_COLOR } from './portraits'

/** What each practice opponent says (text only): at the start (also its line on the tower), now and then
 *  when its habit kicks in, once when it's low, and when it wins or loses. Written as the character talking,
 *  hinting at its habit instead of explaining it (plans/ai-personalities.md). */
export const CHAT: Record<Difficulty, Record<Exclude<Bark, 'habit' | 'partnerLow'>, string> & { habit: string[] }> = {
  pebble: {
    start: "Eh? A duel? Fine. Just don't expect me to hurry.",
    habit: ['Here comes a big one. Take your time.', 'Slow and heavy. Always worked for me.'],
    low: 'Oof. My back.',
    win: 'Told you. No hurry.',
    lose: 'Ha! You saw them coming, didn\'t you.',
  },
  ember: {
    start: "Wanna see my lightning? Here's my lightning! And again! And...",
    habit: ['Zap! Zap zap!', 'More lightning! Why would I stop?'],
    low: 'Wait, why is it getting weaker?',
    win: 'Zap zap zap! Again, again!',
    lose: "Okay okay, my lightning runs out. Don't tell anyone.",
  },
  frost: {
    start: "Cold hands, sorry. You'll feel the next part more.",
    habit: ['Just a little chill.', 'There. Now the real one.'],
    low: 'How rude.',
    win: 'Do wear a scarf next time.',
    lose: 'You waited for the big one. Clever.',
  },
  cleric: {
    start: "I'll patch you up after. Probably.",
    habit: ["Hold still, this won't hurt much.", 'A little of everything today.'],
    low: 'Pardon me. I need a moment. And a heal.',
    win: "Come back anytime. I'll have bandages ready.",
    lose: 'Right between my heals. Well done.',
  },
  hexer: {
    start: "Don't mind the mark. Mind what comes after it.",
    habit: ['There. Marked.', 'Cursed already? Perfect.'],
    low: "You're quicker than you look.",
    win: "Should've shaken off that curse, dear.",
    lose: 'You never let the curse sit. Annoying.',
  },
  tide: {
    start: 'Go on. You first. I insist.',
    habit: ['Patience.', 'Hm. I expected that one.'],
    low: 'Ah. You switched late.',
    win: 'You moved first. You always move first.',
    lose: 'Quick little spells. I could not catch them.',
  },
  zealot: {
    start: "You looked right at me. Shame you couldn't see a thing.",
    habit: ['Now you see me.', 'Guess.'],
    low: "...You're watching my timing.",
    win: 'Never saw it coming. Literally.',
    lose: 'Fine. You can stop staring now.',
  },
  warden: {
    start: "A long spell? Bold. Let's see if you finish it.",
    habit: ['Pencils down.', 'That drawing? Incomplete.'],
    low: 'Short spells. Hmph. Acceptable.',
    win: 'Too slow. See me after class.',
    lose: 'You kept it short. Passing grade.',
  },
  adept: {
    start: 'Top of my class. Ask me anything.',
    habit: ['Page forty-two.', 'Read the letters, if you can.'],
    low: "This wasn't in the book.",
    win: 'Study harder.',
    lose: 'You read my letters. Nobody reads my letters.',
  },
  magus: {
    start: "Slip once. That's all I need.",
    habit: ['There it is.', 'Thank you.'],
    low: 'No mistakes? Really?',
    win: 'One slip. Like I said.',
    lose: 'Clean. Not a single opening.',
  },
  archmage: {
    start: "Who am I today? Haven't decided. Neither will you.",
    habit: ['New me!', 'Bored. Changing.'],
    low: 'You keep keeping up.',
    win: "Couldn't keep track of me, could you.",
    lose: 'You changed when I changed. Rude.',
  },
  lich: {
    start: "Show me your favorite spell. I'll remember it.",
    habit: ['Your favorite again?', 'I remember this one.'],
    low: "Oh. You've changed.",
    win: 'Same spell, same answer.',
    lose: 'You never showed me a favorite. Clever.',
  },
  ascendant: {
    start: "I've watched every duel in this tower. Yours too.",
    habit: ['I know this one.', "You've done that before."],
    low: "Hm. You've grown.",
    win: 'Come back when you can surprise me.',
    lose: "You surprised me. That doesn't happen.",
  },
}
/** The line for a bark (habit: one of its lines at random). */
export const chatLine = (d: Difficulty, key: Bark) => (key === 'habit' ? CHAT[d].habit[Math.floor(Math.random() * CHAT[d].habit.length)] : key === 'partnerLow' ? '' : CHAT[d][key])
/** The badges: read from the bot itself (battle.ts AI), so they can't drift from what it really throws.
 *  Its attack elements, plus Angelic if it heals or casts Aegis, plus Unholy if it casts any curse. */

/** Three tiers (Nov 24): Apprentice teaches one mechanic per floor, Adept adds one system per floor, Master
 *  is the full kit, sharper each floor, with one headline trait shown on its floor. */
const TRAIT: Partial<Record<Difficulty, string>> = { magus: 'Punisher', archmage: 'Shapeshifter', lich: 'Mirror', ascendant: 'Final exam' }


/** Glow look: the badge stays put, everything drawn on it glows in the rung's color. */
function GlowParts({ id }: { id: Difficulty }) {
  const parts = Children.toArray((brawlerPortrait(id) as ReactElement<{ children: ReactNode }>).props.children)
  const c = GLOW_COLOR[id]
  const f = useId()
  return (
    <>
      <defs>
        <filter id={f} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="b" />
          <feFlood floodColor={c} />
          <feComposite in2="b" operator="in" result="g" />
          <feMerge>
            <feMergeNode in="g" />
            <feMergeNode in="g" />
            <feMergeNode in="g" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {parts[0]}
      <g filter={`url(#${f})`}>{parts.slice(1)}</g>
    </>
  )
}

/** A portrait for each rung (see portraits.tsx for the style). */
export const Portrait = memo(function Portrait({ id }: { id: string }) {
  return (
    <svg className="portrait" viewBox="0 0 48 48" aria-hidden="true">
      {GLOW && id in GLOW_COLOR ? <GlowParts id={id as Difficulty} /> : brawlerPortrait(id)}
    </svg>
  )
})

/** The practice ladder as a cut-away wizard tower: each floor a room with the bot in its window, tier bands
 *  between the tiers, Pebble at the door, Ascendant in the crowned top room. */
export const Tower = memo(function Tower({ value, onPick, start, onStart }: { value: Difficulty; onPick: (d: Difficulty) => void; start?: 'go' | 'cam' | 'blocked' | 'counting'; onStart?: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  // A thumb that lands on a floor and then scrolls the tower must not pick that floor: a tap only counts if
  // the finger barely moved and the tower didn't scroll in between.
  const down = useRef<{ x: number; y: number; top: number } | null>(null)
  const pressed = (e: React.PointerEvent) => {
    down.current = { x: e.clientX, y: e.clientY, top: box.current?.scrollTop ?? 0 }
  }
  const tapped = (e: React.MouseEvent, id: Difficulty) => {
    const d = down.current
    down.current = null
    if (d && e.detail > 0 && (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10 || Math.abs((box.current?.scrollTop ?? 0) - d.top) > 4)) return
    onPick(id)
  }
  // Keep the chosen floor in view (the tower scrolls; it starts at the bottom).
  useEffect(() => {
    const show = () => box.current?.querySelector('.bot.on')?.scrollIntoView({ block: 'nearest' })
    show()
    // The tower changed size (a phone rotated, the layout reflowed): bring the chosen floor back into view.
    const ro = new ResizeObserver(() => requestAnimationFrame(show))
    if (box.current) ro.observe(box.current)
    return () => ro.disconnect()
  }, [value])
  // Bots (Dec 4, chess.com style): the picked bot up top with its line, then every bot as an icon with its name
  // under it, left to right, top to bottom, easiest first.
  const pick = LADDER.find((b) => b.id === value)!
  return (
    <div className="rd-bots">
      <div className="bot-pick">
        <span className="bot-ico big"><Portrait id={pick.id} /></span>
        <div className="bot-who">
          <h2>{pick.name}</h2>
          <span className="bot-lv">Level {LADDER.indexOf(pick) + 1}{TRAIT[pick.id] ? ` ${TRAIT[pick.id]}` : ''}</span>
          <p className="bot-quote">&ldquo;{CHAT[value].start}&rdquo;</p>
        </div>
        {start && onStart && (
          <button className="cta bot-start" disabled={start !== 'go'} onClick={onStart}>
            {start === 'blocked' ? 'Camera blocked' : start === 'cam' ? 'Starting camera' : 'Start battle'}
          </button>
        )}
      </div>
      <div className="bot-grid" ref={box}>
        {LADDER.map((b) => (
          <button key={b.id} className={`bot ${value === b.id ? 'on' : ''}`} onPointerDown={pressed} onClick={(e) => tapped(e, b.id)} aria-pressed={value === b.id}>
            <span className="bot-ico"><Portrait id={b.id} /></span>
            <b>{b.name}</b>
          </button>
        ))}
      </div>
    </div>
  )
})
