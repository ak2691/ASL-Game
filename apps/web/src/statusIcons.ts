// Status icons: one small line drawing each (24×24, stroked, round caps), used everywhere a status shows:
// on your hand (canvas, Path2D) and in the status row under every health bar (SVG). Pictures first; the only
// words are the short cause under a "can't act" ring. The Spellbook and the tutorial list them.

/** "Can't act": one symbol for every cause (a circle with a slash), a ring that drains as the timer, and a
 *  word under it saying why. Recovering after a missed parry shows a shield, no word. */
const BLOCKED = 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M5.6 5.6l12.8 12.8'
export const HAND_ICONS = {
  fizzled: BLOCKED,
  staggered: BLOCKED,
  frozen: BLOCKED,
  nopips: BLOCKED,
  silenced: BLOCKED,
  recover: 'M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z M9 12l2 2 4-4',
} as const
/** The word under the ring (none for a parry's recovery). */
export const HAND_WORDS: Record<keyof typeof HAND_ICONS, string> = {
  fizzled: 'FIZZLED',
  staggered: 'STAGGERED',
  frozen: 'FROZEN',
  nopips: 'NO PIPS',
  silenced: 'SILENCED',
  recover: '',
}
export type HandState = keyof typeof HAND_ICONS

/** Marks, passive effects and buffs in the status row. */
export const ROW_ICONS = {
  chill: 'M12 3v18 M4.2 7.5l15.6 9 M4.2 16.5l15.6-9 M9.5 4.5L12 7l2.5-2.5 M9.5 19.5L12 17l2.5 2.5',
  static: 'M13 2L6 13h5l-2 9 8-12h-5z',
  burn: 'M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-6 1 2 2 3 3 3 0-3 0-5 1-8z',
  soak: 'M12 3c3 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-6.5 6-11z M9 14a3 3 0 0 0 3 3',
  root: 'M12 3v8 M12 11c-3 0-5 2-6 6 M12 11c3 0 5 2 6 6 M12 11v10 M4 21h16',
  regen: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z M12 9v6 M9 12h6',
  aegis: 'M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z',
  blessed: 'M12 7a5 2 0 1 0 0.01 0 M12 10l6 3v3c0 3-2.5 5-6 6-3.5-1-6-3-6-6v-3z',
  shroud: 'M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z M12 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4 M4 4l16 16',
  doom: 'M12 3a7 7 0 0 0-7 7c0 2.5 1.2 4 2.5 5v3.5h9V15c1.3-1 2.5-2.5 2.5-5a7 7 0 0 0-7-7z M8.7 10.5a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0 M12.7 10.5a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0 M10.5 18.5v2 M13.5 18.5v2',
  wall: 'M3 20h18 M4 20v-6h16v6 M6 14v-4h12v4 M9 10V7h6v3',
  overcharge: 'M13 2L6 13h5l-2 9 8-12h-5z M19 4v4 M17 6h4',
} as const
export type RowIcon = keyof typeof ROW_ICONS | HandState

export const iconPath = (k: RowIcon): string => (k in HAND_ICONS ? HAND_ICONS[k as HandState] : ROW_ICONS[k as keyof typeof ROW_ICONS])

/** The one "can't act" symbol, for the legends (every cause shares it). */
export const CANT_ACT_NAME = "Can't act: the word under it says why (fizzled, staggered, frozen, no pips, silenced)"
export const LEGEND_HAND: RowIcon[] = ['fizzled']

/** What each one means, for the Spellbook legend and the tutorial. */
export const ICON_NAMES: Record<RowIcon, string> = {
  fizzled: 'Fizzled: your spell fell apart',
  staggered: 'Staggered: a missed parry',
  frozen: 'Frozen: a Freeze reaction',
  nopips: 'No pips: not enough for that spell',
  silenced: 'Silenced: no casting',
  recover: 'Recovering from a missed parry',
  chill: 'Chilled: your pips refill at half speed',
  static: 'Static: while it’s lit, throws fizzle and you can’t parry',
  burn: 'Burning',
  soak: 'Soaked: your next mark washes away',
  root: 'Rooted: your spells are easier to parry',
  regen: 'Regenerating',
  aegis: 'Aegis: armor (the number)',
  blessed: 'Blessed: the next reaction or Execute on you fizzles',
  shroud: 'Shroud: your spell is hidden',
  doom: 'Doom: land a spell before it ends; no healing',
  wall: 'Mud wall: their next spell at you is blocked',
  overcharge: 'Overcharged: your next spell costs no pips',
}
